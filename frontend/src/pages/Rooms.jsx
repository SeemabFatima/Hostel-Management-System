import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounced, usePaged } from '../hooks.js';
import { Empty, ErrorNote, PageHeader, Pager } from '../components/ui.jsx';

function RoomRow({ room, onChanged }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [num, setNum] = useState(room.room_number);
  const [cap, setCap] = useState(room.capacity);

  async function save() {
    try { await api.put(`/rooms/${room.room_id}`, { room_number: num, capacity: Number(cap) }); toast('Room updated.'); setEditing(false); onChanged(); }
    catch (e) { toast(e.message, 'bad'); }
  }
  async function remove() {
    if (!window.confirm(`Delete room ${room.room_number} in ${room.block_name}?`)) return;
    try { await api.del(`/rooms/${room.room_id}`); toast('Room deleted.'); onChanged(); }
    catch (e) { toast(e.message, 'bad'); }
  }
  async function vacate(o) {
    if (!window.confirm(`Vacate ${o.full_name} from this room?`)) return;
    try { await api.put(`/allotments/${o.allotment_id}/vacate`); toast(`${o.full_name} vacated.`); onChanged(); }
    catch (e) { toast(e.message, 'bad'); }
  }

  return (
    <tr>
      <td>{room.block_name}</td>
      <td>{editing ? <input className="tiny" value={num} onChange={e => setNum(e.target.value)} aria-label="Room number" /> : room.room_number}</td>
      <td>{editing ? <input className="tiny" type="number" min="1" max="20" value={cap} onChange={e => setCap(e.target.value)} aria-label="Capacity" /> : room.capacity}</td>
      <td><span className={`badge ${room.available === 0 ? 'bad' : 'ok'}`}>{room.occupied}/{room.capacity} occupied</span></td>
      <td>
        {room.occupants.length === 0 && <span className="muted">Empty</span>}
        {room.occupants.map(o => (
          <div key={o.allotment_id} className="occupant">{o.full_name}
            <button className="link-btn" onClick={() => vacate(o)}>Vacate</button></div>
        ))}
      </td>
      <td className="row-actions">
        {editing ? <><button className="small" onClick={save}>Save</button><button className="ghost small" onClick={() => setEditing(false)}>Cancel</button></>
          : <><button className="ghost small" onClick={() => setEditing(true)}>Edit</button><button className="danger small" onClick={remove}>Delete</button></>}
      </td>
    </tr>
  );
}

export default function Rooms() {
  const toast = useToast();
  const [blocks, setBlocks] = useState([]);
  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState('');
  const q = useDebounced(search);
  const list = usePaged('/rooms', { search: q, block_id: blockFilter }, 8);

  const [newBlock, setNewBlock] = useState('');
  const [room, setRoom] = useState({ block_id: '', room_number: '', capacity: 2 });
  const [roomError, setRoomError] = useState('');
  const [allot, setAllot] = useState({ user_id: '', room_id: '' });
  const [residents, setResidents] = useState([]);
  const [roomOptions, setRoomOptions] = useState([]);

  const loadBlocks = () => api.get('/blocks').then(setBlocks).catch(e => toast(e.message, 'bad'));
  const loadAllotOptions = () => Promise.all([
    api.get('/residents', { unallotted: 'true', limit: 50 }), api.get('/rooms/options')
  ]).then(([r, o]) => { setResidents(r.data); setRoomOptions(o.filter(x => x.available > 0)); })
    .catch(e => toast(e.message, 'bad'));
  const refresh = () => { list.reload(); loadAllotOptions(); };

  useEffect(() => { loadBlocks(); loadAllotOptions(); /* eslint-disable-next-line */ }, []);

  async function addBlock(e) {
    e.preventDefault();
    if (!newBlock.trim()) return toast('Enter a block name.', 'bad');
    try { await api.post('/blocks', { block_name: newBlock }); setNewBlock(''); toast('Block added.'); loadBlocks(); }
    catch (err) { toast(err.message, 'bad'); }
  }
  async function addRoom(e) {
    e.preventDefault(); setRoomError('');
    if (!room.block_id) return setRoomError('Choose a block.');
    if (!room.room_number.trim()) return setRoomError('Enter a room number.');
    if (Number(room.capacity) < 1) return setRoomError('Capacity must be at least 1.');
    try { await api.post('/rooms', room); setRoom(r => ({ ...r, room_number: '' })); toast('Room added.'); refresh(); }
    catch (err) { setRoomError(err.message); }
  }
  async function doAllot(e) {
    e.preventDefault();
    if (!allot.user_id || !allot.room_id) return toast('Choose a resident and a room.', 'bad');
    try { await api.post('/allotments', allot); setAllot({ user_id: '', room_id: '' }); toast('Room allotted.'); refresh(); }
    catch (err) { toast(err.message, 'bad'); refresh(); }
  }

  return (
    <>
      <PageHeader title="Rooms & allotment" />

      <div className="grid-2">
        <form className="panel" onSubmit={doAllot}>
          <h2>Allot a room</h2>
          <label>Resident without a room
            <select value={allot.user_id} onChange={e => setAllot(a => ({ ...a, user_id: e.target.value }))}>
              <option value="">Choose resident</option>
              {residents.map(r => <option key={r.user_id} value={r.user_id}>{r.full_name} ({r.email})</option>)}
            </select>
          </label>
          <label>Room with a free bed
            <select value={allot.room_id} onChange={e => setAllot(a => ({ ...a, room_id: e.target.value }))}>
              <option value="">Choose room</option>
              {roomOptions.map(r => <option key={r.room_id} value={r.room_id}>{r.block_name} – {r.room_number} ({r.available} free)</option>)}
            </select>
          </label>
          <button>Allot room</button>
          {residents.length === 0 && <p className="hint">Every registered resident already has a room.</p>}
        </form>

        <div className="panel">
          <h2>Blocks</h2>
          <div className="chips">{blocks.map(b => <span className="chip" key={b.block_id}>{b.block_name}</span>)}</div>
          <form className="inline-form" onSubmit={addBlock}>
            <input placeholder="New block name" value={newBlock} onChange={e => setNewBlock(e.target.value)} maxLength={80} aria-label="New block name" />
            <button className="small">Add block</button>
          </form>
          <h2 className="spaced">Add a room</h2>
          <form className="inline-form wrap" onSubmit={addRoom}>
            <select value={room.block_id} onChange={e => setRoom(r => ({ ...r, block_id: e.target.value }))} aria-label="Block">
              <option value="">Block</option>{blocks.map(b => <option key={b.block_id} value={b.block_id}>{b.block_name}</option>)}
            </select>
            <input className="tiny" placeholder="Room no." value={room.room_number} onChange={e => setRoom(r => ({ ...r, room_number: e.target.value }))} aria-label="Room number" />
            <input className="tiny" type="number" min="1" max="20" value={room.capacity} onChange={e => setRoom(r => ({ ...r, capacity: e.target.value }))} aria-label="Capacity" />
            <button className="small">Add room</button>
          </form>
          <ErrorNote>{roomError}</ErrorNote>
        </div>
      </div>

      <div className="filters">
        <input placeholder="Search by room number" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search rooms" />
        <select value={blockFilter} onChange={e => setBlockFilter(e.target.value)} aria-label="Filter by block">
          <option value="">All blocks</option>{blocks.map(b => <option key={b.block_id} value={b.block_id}>{b.block_name}</option>)}
        </select>
      </div>
      <ErrorNote>{list.error}</ErrorNote>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Block</th><th>Room</th><th>Capacity</th><th>Occupancy</th><th>Residents</th><th></th></tr></thead>
          <tbody>{list.data.map(r => <RoomRow key={`${r.room_id}-${r.occupied}`} room={r} onChanged={refresh} />)}</tbody>
        </table>
      </div>
      {!list.loading && !list.data.length && <Empty>No rooms found. Add a block, then add rooms to it.</Empty>}
      <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
    </>
  );
}
