// Controlled Warden creation (public registration can never create a warden).
// Usage: npm run create-warden -- "Warden Name" warden@example.com "StrongPassword123"
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { supabase } from '../src/db.js';

const [full_name, emailArg, password] = process.argv.slice(2);
if (!full_name || !emailArg || !password || password.length < 8) {
  console.error('Usage: npm run create-warden -- "Full Name" email@example.com "Password(8+ chars)"');
  process.exit(1);
}
const email = emailArg.trim().toLowerCase();
const password_hash = await bcrypt.hash(password, 12);
const { data, error } = await supabase.from('users')
  .upsert({ full_name, email, password_hash, role: 'warden' }, { onConflict: 'email' })
  .select('user_id,full_name,email,role').single();
if (error) { console.error('Failed:', error.message); process.exit(1); }
console.log('Warden ready:', data);
