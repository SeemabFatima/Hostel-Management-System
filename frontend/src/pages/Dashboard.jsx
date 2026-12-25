import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorNote, PageHeader } from '../components/ui.jsx';
import { money } from '../lib/dates.js';

const Stat = ({ label, value, to }) => (
  <Link to={to} className="stat"><strong>{value}</strong><span>{label}</span></Link>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/stats').then(setS).catch(e => setError(e.message)); }, []);

  return (
    <>
      <PageHeader title={`Welcome, ${user.full_name.split(' ')[0]}`} />
      <ErrorNote>{error}</ErrorNote>
      {s?.role === 'warden' && (
        <div className="stats">
          <Stat to="/residents" label="Residents" value={s.residents} />
          <Stat to="/rooms" label={`Beds occupied of ${s.beds}`} value={s.occupied} />
          <Stat to="/rooms" label="Free beds" value={s.free_beds} />
          <Stat to="/complaints" label="Complaints not resolved" value={s.open_complaints} />
          <Stat to="/dues" label="Unpaid dues" value={s.unpaid_dues} />
        </div>
      )}
      {s?.role === 'resident' && (
        <div className="stats">
          <Stat to="/my-room" label="Your room" value={s.room || 'Not allotted'} />
          <Stat to="/complaints" label="Open complaints" value={s.open_complaints} />
          <Stat to="/dues" label={`Unpaid dues (${s.unpaid_count})`} value={money(s.unpaid_total)} />
          <Stat to="/menu" label="This week’s menu" value="View" />
        </div>
      )}
    </>
  );
}
