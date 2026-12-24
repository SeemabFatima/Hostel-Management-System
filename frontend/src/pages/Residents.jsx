import { useState } from 'react';
import { useDebounced, usePaged } from '../hooks.js';
import { Empty, ErrorNote, PageHeader, Pager } from '../components/ui.jsx';
import { fmtDate } from '../lib/dates.js';

export default function Residents() {
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const list = usePaged('/residents', { search: q }, 10);
  return (
    <>
      <PageHeader title="Residents" />
      <div className="filters"><input placeholder="Search by name or email" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search residents" /></div>
      <ErrorNote>{list.error}</ErrorNote>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Room</th><th>Registered</th></tr></thead>
          <tbody>
            {list.data.map(r => (
              <tr key={r.user_id}><td>{r.full_name}</td><td>{r.email}</td><td>{r.room || <span className="muted">Not allotted</span>}</td><td>{fmtDate(r.created_at)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.loading && !list.data.length && <Empty>No residents found.</Empty>}
      <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
    </>
  );
}
