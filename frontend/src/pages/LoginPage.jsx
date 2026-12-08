import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { request } from '../api.js';

export default function LoginPage() {
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
        {registering && <label htmlFor="login-name">Name<input id="login-name" name="name" autoComplete="name" required /></label>}
        <label htmlFor="login-email">Email<input id="login-email" name="email" type="email" autoComplete="email" required /></label>
        <div className="field">
          <label htmlFor="login-password">Password</label>
          <div className="password-field">
            <input id="login-password" name="password" type={showPassword ? 'text' : 'password'}
              autoComplete={registering ? 'new-password' : 'current-password'} required />
            <button className="secondary" type="button" aria-controls="login-password"
              onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide password' : 'Show password'}</button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>{registering ? (busy ? 'Creating account…' : 'Create account') : (busy ? 'Signing in…' : 'Sign in')}</button>
      </form>
      <button type="button" className="secondary" disabled={busy} onClick={() => { setRegistering(!registering); setShowPassword(false); setError(''); }}>
        {registering ? 'Return to sign in' : 'Create an account'}
      </button>
    </section>
  );
}
