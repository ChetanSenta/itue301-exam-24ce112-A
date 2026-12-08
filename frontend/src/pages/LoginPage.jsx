import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { request } from '../api.js';

export default function LoginPage() {
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  if (token) return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      if (registering) await request('/auth/register', { method: 'POST', body: data });
      const session = await request('/auth/login', {
        method: 'POST', body: { email: data.email, password: data.password }
      });
      login(session);
      navigate(session.role === 'agent' ? '/agent' : '/my-parcels');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel narrow">
      <h1>{registering ? 'Create an account' : 'Sign in'}</h1>
      <form onSubmit={submit}>
        {registering && <label>Name<input name="name" autoComplete="name" required /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} required /></label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}</button>
      </form>
      <button className="secondary" disabled={busy} onClick={() => { setRegistering(!registering); setError(''); }}>
        {registering ? 'Return to sign in' : 'Create an account'}
      </button>
    </section>
  );
}
