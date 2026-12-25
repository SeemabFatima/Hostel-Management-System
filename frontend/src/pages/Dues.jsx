import { useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounced, usePaged } from '../hooks.js';
import { Badge, Empty, ErrorNote, PageHeader, Pager } from '../components/ui.jsx';
import { fmtDate, fmtMonth, money, pad } from '../lib/dates.js';

export default function Dues() {
  const { user } = useAuth();
  const toast = useToast();
  const isWarden = user.role === 'warden';
  const now = new Date();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const list = usePaged('/dues', { status, search: isWarden ? q : '' }, 10);
  const [gen, setGen] = useState({ month: `${now.getFullYear()}-${pad(now.getMonth() + 1)}`, amount: '' });
  const [genError, setGenError] = useState('');

  async function generate(e) {
    e.preventDefault(); setGenError('');
    if (!gen.month) return setGenError('Choose a month.');
    if (gen.amount === '' || Number(gen.amount) < 0) return setGenError('Enter an amount of 0 or more.');
    try { const r = await api.post('/dues/generate', { month: gen.month, amount: Number(gen.amount) }); toast(r.message); list.reload(); }
    catch (err) { setGenError(err.message); }
  }
  async function pay(d) {
    try { await api.put(`/dues/${d.due_id}/pay`); toast('Marked as paid.'); list.reload(); }
    catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <>
      <PageHeader title={isWarden ? 'Dues' : 'My dues'} />
      {isWarden && (
        <form className="panel inline-form" onSubmit={generate}>
          <h2>Generate monthly dues</h2>
          <label>Month<input type="month" value={gen.month} onChange={e => setGen(g => ({ ...g, month: e.target.value }))} /></label>
          <label>Amount per resident (Rs)<input type="number" min="0" step="0.01" value={gen.amount} onChange={e => setGen(g => ({ ...g, amount: e.target.value }))} /></label>
          <button>Generate for all residents</button>
          <ErrorNote>{genError}</ErrorNote>
          <p className="hint">Residents who already have a due for that month are skipped.</p>
        </form>
      )}
      <div className="filters">
        {isWarden && <input placeholder="Search by resident name" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search dues" />}
        <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All</option><option>Unpaid</option><option>Paid</option>
        </select>
      </div>
      <ErrorNote>{list.error}</ErrorNote>
      <div className="table-wrap">
        <table>
          <thead><tr>{isWarden && <th>Resident</th>}<th>Month</th><th>Amount</th><th>Status</th><th>Paid on</th>{isWarden && <th></th>}</tr></thead>
          <tbody>
            {list.data.map(d => (
              <tr key={d.due_id}>
                {isWarden && <td>{d.users?.full_name}<small className="block">{d.users?.email}</small></td>}
                <td>{fmtMonth(d.due_month)}</td>
                <td>{money(d.amount)}</td>
                <td><Badge value={d.status} /></td>
                <td>{d.paid_date ? fmtDate(d.paid_date) : '–'}</td>
                {isWarden && <td className="row-actions">{d.status === 'Unpaid' && <button className="small" onClick={() => pay(d)}>Mark paid</button>}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.loading && !list.data.length && <Empty>No dues found.</Empty>}
      <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
    </>
  );
}
