-- Minimal seed: blocks and rooms. Run AFTER 01-05 SQL files.
-- Residents, warden, menus, complaints and dues are created by the backend:
--   cd backend && npm run seed-demo
insert into public.blocks (block_name) values ('Block A'), ('Block B')
on conflict (block_name) do nothing;

insert into public.rooms (block_id, room_number, capacity)
select b.block_id, v.room_number, v.capacity
from public.blocks b
join (values ('Block A','101',3),('Block A','102',3),('Block A','103',2),
             ('Block B','201',3),('Block B','202',2)) as v(block_name, room_number, capacity)
  on v.block_name = b.block_name
on conflict (block_id, room_number) do nothing;
