// Complaints, dues, dashboard stats. (Owner: Member 3)
import { Router } from 'express';
import { supabase } from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { fail, validId, paginate, cleanSearch } from '../lib/helpers.js';

const router = Router();
// Only guard this router's own paths so unknown /api routes still return 404.
router.use(['/complaints', '/dues', '/stats'], authenticate);

/* ---------- COMPLAINTS ---------- */
// Residents see only their own complaints; wardens see all.
router.get('/complaints', async (req, res) => {
  try {
    const { page, limit, from, to } = paginate(req.query);
    let query = supabase.from('complaints').select('*,users(full_name,email)', { count: 'exact' })
      .order('created_at', { ascending: false });
    if (req.user.role === 'resident') query = query.eq('user_id', req.user.user_id);
    if (['Open', 'In Progress', 'Resolved'].includes(req.query.status)) query = query.eq('status', req.query.status);
    const search = cleanSearch(req.query.search);
    if (search) query = query.ilike('title', `%${search}%`);
    const { data, count, error } = await query.range(from, to);
    if (error) return fail(res, error);
    res.json({ data, page, limit, total: count || 0 });
  } catch (e) { fail(res, e, 500); }
});

router.post('/complaints', allowRoles('resident'), async (req, res) => {
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  if (title.length < 3 || title.length > 150 || description.length < 5) {
    return res.status(400).json({ message: 'Enter a title (3-150 characters) and a description of at least 5 characters.' });
  }
  const { data, error } = await supabase.from('complaints')
    .insert({ user_id: req.user.user_id, title, description }).select().single();
  if (error) return fail(res, error);
  res.status(201).json(data);
});

router.put('/complaints/:id/status', allowRoles('warden'), async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid complaint ID.' });
  const { status } = req.body;
  if (!['Open', 'In Progress', 'Resolved'].includes(status)) return res.status(400).json({ message: 'Status must be Open, In Progress or Resolved.' });
  const warden_remark = String(req.body.warden_remark || '').trim().slice(0, 500) || null;
  const { data, error } = await supabase.from('complaints')
    .update({ status, warden_remark, updated_at: new Date().toISOString() })
    .eq('complaint_id', req.params.id).select().single();
  if (error) return fail(res, error);
  res.json(data);
});

/* ---------- DUES ---------- */
router.get('/dues', async (req, res) => {
  try {
    const { page, limit, from, to } = paginate(req.query);
    let query = supabase.from('dues').select('*,users(full_name,email)', { count: 'exact' })
      .order('due_month', { ascending: false }).order('due_id', { ascending: false });
    if (req.user.role === 'resident') query = query.eq('user_id', req.user.user_id);
    if (['Paid', 'Unpaid'].includes(req.query.status)) query = query.eq('status', req.query.status);
    if (req.user.role === 'warden') {
      const search = cleanSearch(req.query.search);
      if (search) {
        const { data: matches } = await supabase.from('users').select('user_id').ilike('full_name', `%${search}%`).limit(100);
        const ids = (matches || []).map(u => u.user_id);
        if (!ids.length) return res.json({ data: [], page, limit, total: 0 });
        query = query.in('user_id', ids);
      }
    }
    if (/^\d{4}-\d{2}$/.test(req.query.month || '')) query = query.eq('due_month', `${req.query.month}-01`);
    const { data, count, error } = await query.range(from, to);
    if (error) return fail(res, error);
    res.json({ data, page, limit, total: count || 0 });
  } catch (e) { fail(res, e, 500); }
});

// Generate one due per resident for a month. Duplicates are skipped thanks to
// UNIQUE(user_id, due_month).
router.post('/dues/generate', allowRoles('warden'), async (req, res) => {
  const { month } = req.body;
  const amount = Number(req.body.amount);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '') || !Number.isFinite(amount) || amount < 0 || amount > 10000000) {
    return res.status(400).json({ message: 'Provide a month (YYYY-MM) and an amount of 0 or more.' });
  }
  const due_month = `${month}-01`;
  const { data: residents, error: residentError } = await supabase.from('users').select('user_id').eq('role', 'resident');
  if (residentError) return fail(res, residentError);
  if (!residents?.length) return res.json({ message: 'No residents found.', created: 0, skipped: 0 });
  const rows = residents.map(r => ({ user_id: r.user_id, due_month, amount, status: 'Unpaid' }));
  const { data, error } = await supabase.from('dues')
    .upsert(rows, { onConflict: 'user_id,due_month', ignoreDuplicates: true }).select();
  if (error) return fail(res, error);
  const created = data?.length || 0;
  res.status(201).json({ message: `Created ${created} dues, skipped ${rows.length - created} that already existed.`, created, skipped: rows.length - created });
});

router.put('/dues/:id/pay', allowRoles('warden'), async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid due ID.' });
  const { data, error } = await supabase.from('dues')
    .update({ status: 'Paid', paid_date: new Date().toISOString().slice(0, 10) })
    .eq('due_id', req.params.id).eq('status', 'Unpaid').select().maybeSingle();
  if (error) return fail(res, error);
  if (!data) return res.status(409).json({ message: 'This due is already paid or does not exist.' });
  res.json(data);
});

/* ---------- DASHBOARD ---------- */
const count = async (q) => (await q).count || 0;

router.get('/stats', async (req, res) => {
  try {
    if (req.user.role === 'warden') {
      const [residents, rooms, occupied, openComplaints, unpaidDues, cap] = await Promise.all([
        count(supabase.from('users').select('user_id', { count: 'exact', head: true }).eq('role', 'resident')),
        count(supabase.from('rooms').select('room_id', { count: 'exact', head: true })),
        count(supabase.from('allotments').select('allotment_id', { count: 'exact', head: true }).is('vacate_date', null)),
        count(supabase.from('complaints').select('complaint_id', { count: 'exact', head: true }).neq('status', 'Resolved')),
        count(supabase.from('dues').select('due_id', { count: 'exact', head: true }).eq('status', 'Unpaid')),
        supabase.from('rooms').select('capacity')
      ]);
      const beds = (cap.data || []).reduce((s, r) => s + r.capacity, 0);
      return res.json({ role: 'warden', residents, rooms, beds, occupied, free_beds: beds - occupied, open_complaints: openComplaints, unpaid_dues: unpaidDues });
    }
    const [open, unpaid] = await Promise.all([
      count(supabase.from('complaints').select('complaint_id', { count: 'exact', head: true }).eq('user_id', req.user.user_id).neq('status', 'Resolved')),
      supabase.from('dues').select('amount').eq('user_id', req.user.user_id).eq('status', 'Unpaid')
    ]);
    const { data: room } = await supabase.from('allotments')
      .select('rooms(room_number,blocks(block_name))').eq('user_id', req.user.user_id).is('vacate_date', null).maybeSingle();
    res.json({
      role: 'resident',
      room: room ? `${room.rooms.blocks.block_name} - ${room.rooms.room_number}` : null,
      open_complaints: open,
      unpaid_count: unpaid.data?.length || 0,
      unpaid_total: (unpaid.data || []).reduce((s, d) => s + Number(d.amount), 0)
    });
  } catch (e) { fail(res, e, 500); }
});

export default router;
