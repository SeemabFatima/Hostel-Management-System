import { useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounced, usePaged } from '../hooks.js';
import { Badge, Empty, ErrorNote, PageHeader, Pager } from '../components/ui.jsx';
import { fmtDate } from '../lib/dates.js';

function WardenRow({ c, onSaved }) {
  const toast = useToast();
  const [status, setStatus] = useState(c.status);
  const [remark, setRemark] = useState(c.warden_remark || '');
  async function save() {
    try { await api.put(`/complaints/${c.complaint_id}/status`, { status, warden_remark: remark }); toast('Complaint updated.'); onSaved(); }
    catch (e) { toast(e.message, 'bad'); }
  }
  return (
    <article className="card">
      <header><h3>{c.title}</h3><Badge value={c.status} /></header>
      <p className="meta">{c.users?.full_name} · {c.users?.email} · {fmtDate(c.created_at)}</p>
      <p>{c.description}</p>
      <div className="inline-form">
        <select aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}>
          {['Open', 'In Progress', 'Resolved'].map(s => <option key={s}>{s}</option>)}
        </select>
        <input aria-label="Remark" placeholder="Remark for the resident" value={remark} maxLength={500} onChange={e => setRemark(e.target.value)} />
        <button className="small" onClick={save}>Save</button>
      </div>
    </article>
  );
}

export default function Complaints() {
  const { user } = useAuth();
  const toast = useToast();
  const isWarden = user.role === 'warden';
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const list = usePaged('/complaints', { status, search: q });
  const [form, setForm] = useState({ title: '', description: '' });
  const [formError, setFormError] = useState('');

  async function submit(e) {
    e.preventDefault(); setFormError('');
    if (form.title.trim().length < 3) return setFormError('Give the complaint a title of at least 3 characters.');
    if (form.description.trim().length < 5) return setFormError('Describe the problem in a few words.');
    try { await api.post('/complaints', form); setForm({ title: '', description: '' }); toast('Complaint submitted.'); list.reload(); }
    catch (err) { setFormError(err.message); }
  }

  return (
    <>
      <PageHeader title={isWarden ? 'Complaints' : 'My complaints'} />
      {!isWarden && (
        <form className="panel" onSubmit={submit}>
          <h2>Report a problem</h2>
          <label>Title<input value={form.title} maxLength={150} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></label>
          <label>Details<textarea rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></label>
          <ErrorNote>{formError}</ErrorNote>
          <button>Submit complaint</button>
        </form>
      )}
      <div className="filters">
        <input placeholder="Search by title" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search complaints" />
        <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {['Open', 'In Progress', 'Resolved'].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <ErrorNote>{list.error}</ErrorNote>
      <div className="cards">
        {list.data.map(c => isWarden ? <WardenRow key={`${c.complaint_id}-${c.updated_at}`} c={c} onSaved={list.reload} /> : (
          <article className="card" key={c.complaint_id}>
            <header><h3>{c.title}</h3><Badge value={c.status} /></header>
            <p className="meta">Submitted {fmtDate(c.created_at)}</p>
            <p>{c.description}</p>
            {c.warden_remark && <p className="remark"><strong>Warden:</strong> {c.warden_remark}</p>}
          </article>
        ))}
      </div>
      {!list.loading && !list.data.length && <Empty>{isWarden ? 'No complaints match these filters.' : 'You have not submitted any complaints yet.'}</Empty>}
      <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
    </>
  );
}
