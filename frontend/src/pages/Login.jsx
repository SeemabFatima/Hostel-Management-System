import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorNote } from '../components/ui.jsx';

export default function Login({ mode }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ full_name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!isLogin && form.full_name.trim().length < 2) return setError('Enter your full name.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.full_name, form.email, form.password);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <div className="auth">
      <div className="auth-art">
        <h1>Hostel Room & Mess Management</h1>
        <p>Rooms, meals, complaints and monthly dues in one place for residents and the warden.</p>
      </div>
      <form className="panel auth-form" onSubmit={submit} noValidate>
        <h2>{isLogin ? 'Log in' : 'Create a resident account'}</h2>
        {!isLogin && <label>Full name<input value={form.full_name} onChange={set('full_name')} autoComplete="name" required /></label>}
        <label>Email<input type="email" value={form.email} onChange={set('email')} autoComplete="email" required /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} autoComplete={isLogin ? 'current-password' : 'new-password'} minLength={8} required /></label>
        <ErrorNote>{error}</ErrorNote>
        <button disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Register'}</button>
        <p className="switch">
          {isLogin ? <>New resident? <Link to="/register">Create an account</Link></> : <>Already registered? <Link to="/login">Log in</Link></>}
        </p>
      </form>
    </div>
  );
}
