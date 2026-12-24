import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { supabase } from '../db.js';
import { authenticate, makeToken } from '../middleware/auth.js';
import { fail } from '../lib/helpers.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Try again in a few minutes.' }
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Public registration ALWAYS creates a resident. Wardens are created with
// `npm run create-warden` (see README).
router.post('/register', authLimiter, async (req, res) => {
  try {
    const full_name = String(req.body.full_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (full_name.length < 2 || !EMAIL.test(email) || password.length < 8) {
      return res.status(400).json({ message: 'Enter your name, a valid email and a password of at least 8 characters.' });
    }
    const password_hash = await bcrypt.hash(password, 12);
    const { data, error } = await supabase.from('users')
      .insert({ full_name, email, password_hash, role: 'resident' })
      .select('user_id,full_name,email,role').single();
    if (error) {
      if (error.code === '23505') return res.status(409).json({ message: 'An account with this email already exists.' });
      return fail(res, error);
    }
    res.status(201).json({ user: data, token: makeToken(data) });
  } catch (e) { fail(res, e, 500); }
});

router.post('/login', authLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const { data: user, error } = await supabase.from('users').select('*').eq('email', email).maybeSingle();
    if (error) return fail(res, error, 500);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }
    const safeUser = { user_id: user.user_id, full_name: user.full_name, email: user.email, role: user.role };
    res.json({ user: safeUser, token: makeToken(safeUser) });
  } catch (e) { fail(res, e, 500); }
});

router.get('/me', authenticate, async (req, res) => {
  const { data, error } = await supabase.from('users')
    .select('user_id,full_name,email,role').eq('user_id', req.user.user_id).single();
  if (error) return fail(res, error, 404);
  res.json({ user: data });
});

export default router;
