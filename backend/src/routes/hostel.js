// Residents, blocks, rooms, allotments, my-room. (Owner: Member 1)
import { Router } from 'express';
import { supabase } from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { fail, validId, paginate, cleanSearch } from '../lib/helpers.js';

const router = Router();
// Only guard this router's own paths so unknown /api routes still return 404.
router.use(['/residents', '/blocks', '/rooms', '/allotments', '/my-room'], authenticate);

/* ---------- RESIDENTS (warden) ---------- */
router.get('/residents', allowRoles('warden'), async (req, res) => {
  try {
    const { page, limit, from, to } = paginate(req.query);
    const search = cleanSearch(req.query.search);

    let excludeIds = [];
    if (req.query.unallotted === 'true') {
      const { data: active, error: e1 } = await supabase.from('allotments').select('user_id').is('vacate_date', null);
      if (e1) return fail(res, e1);
      excludeIds = (active || []).map(a => a.user_id);
    }

    let query = supabase.from('users')
      .select('user_id,full_name,email,created_at,allotments(allotment_id,vacate_date,rooms(room_number,blocks(block_name)))', { count: 'exact' })
      .eq('role', 'resident')
      .is('allotments.vacate_date', null)
      .order('full_name', { ascending: true });
    if (search) query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    if (excludeIds.length) query = query.not('user_id', 'in', `(${excludeIds.join(',')})`);

    const { data, count, error } = await query.range(from, to);
    if (error) return fail(res, error);
    const rows = (data || []).map(u => {
      const a = (u.allotments || [])[0];
      return {
        user_id: u.user_id, full_name: u.full_name, email: u.email, created_at: u.created_at,
        room: a ? `${a.rooms?.blocks?.block_name} - ${a.rooms?.room_number}` : null
      };
    });
    res.json({ data: rows, page, limit, total: count || 0 });
  } catch (e) { fail(res, e, 500); }
});

/* ---------- BLOCKS ---------- */
router.get('/blocks', async (req, res) => {
  const { data, error } = await supabase.from('blocks').select('*').order('block_name');
  if (error) return fail(res, error);
  res.json(data);
});

router.post('/blocks', allowRoles('warden'), async (req, res) => {
  const block_name = String(req.body.block_name || '').trim();
  if (!block_name || block_name.length > 80) return res.status(400).json({ message: 'Block name is required (max 80 characters).' });
  const { data, error } = await supabase.from('blocks').insert({ block_name }).select().single();
  if (error) return fail(res, error);
  res.status(201).json(data);
});

/* ---------- ROOMS ---------- */
function withOccupancy(r) {
  const active = (r.allotments || []).filter(a => !a.vacate_date);
  return {
    room_id: r.room_id, room_number: r.room_number, capacity: r.capacity,
    block_id: r.block_id, block_name: r.blocks?.block_name,
    occupied: active.length, available: r.capacity - active.length,
    occupants: active.map(a => ({ allotment_id: a.allotment_id, user_id: a.user_id, full_name: a.users?.full_name, email: a.users?.email }))
  };
}
const ROOM_SELECT = 'room_id,room_number,capacity,block_id,blocks(block_id,block_name),allotments(allotment_id,user_id,vacate_date,users(user_id,full_name,email))';

// Paged list with search + block filter.
router.get('/rooms', async (req, res) => {
  try {
    const { page, limit, from, to } = paginate(req.query);
    const search = cleanSearch(req.query.search);
    let query = supabase.from('rooms').select(ROOM_SELECT, { count: 'exact' })
      .is('allotments.vacate_date', null)
      .order('block_id').order('room_number');
    if (search) query = query.ilike('room_number', `%${search}%`);
    if (validId(req.query.block_id)) query = query.eq('block_id', Number(req.query.block_id));
    const { data, count, error } = await query.range(from, to);
    if (error) return fail(res, error);
    res.json({ data: (data || []).map(withOccupancy), page, limit, total: count || 0 });
  } catch (e) { fail(res, e, 500); }
});

// Unpaged list used by the "allot" dropdown. Must be declared before /rooms/:id.
router.get('/rooms/options', allowRoles('warden'), async (req, res) => {
  const { data, error } = await supabase.from('rooms').select(ROOM_SELECT)
    .is('allotments.vacate_date', null).order('block_id').order('room_number');
  if (error) return fail(res, error);
  res.json((data || []).map(withOccupancy));
});

router.post('/rooms', allowRoles('warden'), async (req, res) => {
  const { block_id, room_number, capacity } = req.body;
  if (!validId(block_id) || !String(room_number || '').trim() || !Number.isInteger(Number(capacity)) || Number(capacity) < 1 || Number(capacity) > 20) {
    return res.status(400).json({ message: 'Choose a block, enter a room number and a capacity between 1 and 20.' });
  }
  const { data, error } = await supabase.from('rooms')
    .insert({ block_id: Number(block_id), room_number: String(room_number).trim(), capacity: Number(capacity) })
    .select().single();
  if (error) return fail(res, error);
  res.status(201).json(data);
});

router.put('/rooms/:id', allowRoles('warden'), async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid room ID.' });
  const { room_number, capacity } = req.body;
  const cap = Number(capacity);
  if (!String(room_number || '').trim() || !Number.isInteger(cap) || cap < 1 || cap > 20) {
    return res.status(400).json({ message: 'Enter a room number and a capacity between 1 and 20.' });
  }
  // Do not allow capacity below current occupancy.
  const { count } = await supabase.from('allotments').select('allotment_id', { count: 'exact', head: true })
    .eq('room_id', req.params.id).is('vacate_date', null);
  if ((count || 0) > cap) return res.status(409).json({ message: `Room already has ${count} residents. Vacate some before lowering capacity.` });
  const { data, error } = await supabase.from('rooms')
    .update({ room_number: String(room_number).trim(), capacity: cap }).eq('room_id', req.params.id).select().single();
  if (error) return fail(res, error);
  res.json(data);
});

router.delete('/rooms/:id', allowRoles('warden'), async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid room ID.' });
  const { error } = await supabase.from('rooms').delete().eq('room_id', req.params.id);
  if (error) {
    if (error.code === '23503') return res.status(409).json({ message: 'This room has allotment history and cannot be deleted.' });
    return fail(res, error);
  }
  res.json({ message: 'Room deleted.' });
});

/* ---------- ALLOTMENTS ---------- */
// The capacity check runs inside PostgreSQL (function allot_resident, see
// database/02_hostel.sql) with a row lock, so two simultaneous requests cannot
// exceed the room capacity.
const ALLOT_ERRORS = {
  RESIDENT_NOT_FOUND: [404, 'Resident not found.'],
  NOT_A_RESIDENT: [400, 'Only residents can be allotted a room.'],
  ROOM_NOT_FOUND: [404, 'Room not found.'],
  ALREADY_ALLOTTED: [409, 'Resident already has an active room.'],
  ROOM_FULL: [409, 'Room is full.']
};

router.post('/allotments', allowRoles('warden'), async (req, res) => {
  try {
    const { user_id, room_id } = req.body;
    if (!validId(user_id) || !validId(room_id)) return res.status(400).json({ message: 'Choose a resident and a room.' });
    const { data, error } = await supabase.rpc('allot_resident', { p_user_id: Number(user_id), p_room_id: Number(room_id) });
    if (error) {
      const known = ALLOT_ERRORS[error.message?.trim()];
      if (known) return res.status(known[0]).json({ message: known[1] });
      if (error.code === '23505') return res.status(409).json({ message: ALLOT_ERRORS.ALREADY_ALLOTTED[1] });
      return fail(res, error);
    }
    res.status(201).json(data);
  } catch (e) { fail(res, e, 500); }
});

router.put('/allotments/:id/vacate', allowRoles('warden'), async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid allotment ID.' });
  const { data, error } = await supabase.from('allotments')
    .update({ vacate_date: new Date().toISOString().slice(0, 10) })
    .eq('allotment_id', req.params.id).is('vacate_date', null).select().maybeSingle();
  if (error) return fail(res, error);
  if (!data) return res.status(404).json({ message: 'No active allotment with that ID.' });
  res.json(data);
});

router.get('/my-room', allowRoles('resident'), async (req, res) => {
  const { data, error } = await supabase.from('allotments')
    .select('allotment_date,rooms(room_number,capacity,blocks(block_name))')
    .eq('user_id', req.user.user_id).is('vacate_date', null).maybeSingle();
  if (error) return fail(res, error);
  res.json(data || { message: 'No room allotted yet.' });
});

export default router;
