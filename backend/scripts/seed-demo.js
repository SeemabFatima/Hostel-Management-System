// Fills the database with demo data: 1 warden, 12 residents, room allotments,
// a week of menus, complaints, ratings and dues. Safe to run more than once.
// Usage: npm run seed-demo
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { supabase } from '../src/db.js';

const WARDEN = { full_name: 'Demo Warden', email: 'warden@hrmms.test', password: 'Warden@12345' };
const RESIDENT_PASSWORD = 'Resident@12345';
const names = ['Ayesha Khan', 'Fatima Noor', 'Hira Malik', 'Zainab Ali', 'Sana Riaz', 'Maryam Aslam',
  'Iqra Shah', 'Noor Fatima', 'Areeba Tariq', 'Laiba Hassan', 'Rabia Anwar', 'Khadija Butt'];

const must = (label, { error }) => { if (error) { console.error(`${label}:`, error.message); process.exit(1); } };
const iso = (d) => d.toISOString().slice(0, 10);

// Blocks + rooms (also in database/seed.sql).
must('blocks', await supabase.from('blocks').upsert([{ block_name: 'Block A' }, { block_name: 'Block B' }], { onConflict: 'block_name' }));
const { data: blocks } = await supabase.from('blocks').select('*');
const blockId = Object.fromEntries(blocks.map(b => [b.block_name, b.block_id]));
must('rooms', await supabase.from('rooms').upsert([
  ['Block A', '101', 3], ['Block A', '102', 3], ['Block A', '103', 2], ['Block B', '201', 3], ['Block B', '202', 2]
].map(([b, n, c]) => ({ block_id: blockId[b], room_number: n, capacity: c })), { onConflict: 'block_id,room_number' }));

// Users.
const wardenHash = await bcrypt.hash(WARDEN.password, 12);
const residentHash = await bcrypt.hash(RESIDENT_PASSWORD, 12);
must('warden', await supabase.from('users').upsert(
  { full_name: WARDEN.full_name, email: WARDEN.email, password_hash: wardenHash, role: 'warden' }, { onConflict: 'email' }));
must('residents', await supabase.from('users').upsert(
  names.map((n, i) => ({ full_name: n, email: `resident${i + 1}@hrmms.test`, password_hash: residentHash, role: 'resident' })),
  { onConflict: 'email' }));
const { data: residents } = await supabase.from('users').select('user_id,email').eq('role', 'resident').like('email', 'resident%@hrmms.test').order('email');

// Allot 10 of the residents through the same DB function the API uses.
const { data: rooms } = await supabase.from('rooms').select('room_id,capacity,room_number').order('room_id');
let r = 0;
for (const room of rooms) {
  for (let s = 0; s < room.capacity && r < 10; s++, r++) {
    const { error } = await supabase.rpc('allot_resident', { p_user_id: residents[r].user_id, p_room_id: room.room_id });
    if (error && !['ALREADY_ALLOTTED', 'ROOM_FULL'].includes(error.message?.trim())) must('allot', { error });
  }
}

// One week of menus starting this Monday.
const today = new Date();
const monday = new Date(today); monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
const meals = {
  breakfast: ['Paratha and omelette', 'Halwa puri', 'Bread, jam and tea', 'Aloo paratha and lassi', 'Porridge and fruit', 'Chana and naan', 'Pancakes and tea'],
  lunch: ['Chicken karahi and roti', 'Daal chawal', 'Aloo gosht and roti', 'Chicken biryani and raita', 'Mix sabzi and roti', 'Daal mash and roti', 'Pulao and kabab'],
  dinner: ['Qeema and roti', 'Chicken korma and naan', 'Vegetable curry and rice', 'Daal and roti', 'Fish fry and rice', 'Haleem and naan', 'Macaroni and salad']
};
const menu = [];
for (let d = 0; d < 7; d++) {
  const day = new Date(monday); day.setDate(monday.getDate() + d);
  for (const m of Object.keys(meals)) menu.push({ menu_date: iso(day), meal_type: m, meal_description: meals[m][d], is_closed: false });
}
must('menu', await supabase.from('mess_menu').upsert(menu, { onConflict: 'menu_date,meal_type' }));

// Ratings for past meals, complaints and dues.
const { data: menuRows } = await supabase.from('mess_menu').select('menu_id,menu_date').lte('menu_date', iso(today));
const ratings = [];
for (const m of menuRows.slice(0, 6)) residents.slice(0, 4).forEach((u, i) => ratings.push({ user_id: u.user_id, menu_id: m.menu_id, rating: 3 + ((i + m.menu_id) % 3) }));
if (ratings.length) must('ratings', await supabase.from('meal_ratings').upsert(ratings, { onConflict: 'user_id,menu_id', ignoreDuplicates: true }));

const { count: complaintCount } = await supabase.from('complaints').select('complaint_id', { count: 'exact', head: true });
if (!complaintCount) {
  must('complaints', await supabase.from('complaints').insert([
    { user_id: residents[0].user_id, title: 'Water cooler not working', description: 'The cooler on the first floor has no cold water since Monday.', status: 'Open' },
    { user_id: residents[1].user_id, title: 'Broken window latch', description: 'The latch on the window in my room does not lock.', status: 'In Progress', warden_remark: 'Maintenance scheduled.' },
    { user_id: residents[2].user_id, title: 'Wi-Fi is very slow', description: 'Internet becomes unusable in the evening.', status: 'Resolved', warden_remark: 'Router replaced.' },
    { user_id: residents[3].user_id, title: 'Light flickering', description: 'The tube light in the corridor flickers all night.', status: 'Open' }
  ]));
}

const months = [0, 1].map(k => { const d = new Date(today.getFullYear(), today.getMonth() - k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; });
const dues = residents.flatMap(u => months.map((m, k) => ({
  user_id: u.user_id, due_month: m, amount: 15000, status: k === 1 ? 'Paid' : 'Unpaid', paid_date: k === 1 ? iso(today) : null
})));
must('dues', await supabase.from('dues').upsert(dues, { onConflict: 'user_id,due_month', ignoreDuplicates: true }));

console.log('Demo data ready.');
console.log(`  Warden:   ${WARDEN.email} / ${WARDEN.password}`);
console.log(`  Residents: resident1@hrmms.test ... resident12@hrmms.test / ${RESIDENT_PASSWORD}`);
console.log('Change or delete these accounts before any real deployment.');