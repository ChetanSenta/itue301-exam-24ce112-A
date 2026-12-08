import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { request } from '../api.js';

const passwordHelp = 'Use at least 8 characters, including an uppercase letter, a lowercase letter, a number, and a symbol.';

export default function LoginPage() {
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  if (token) return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { name, email, password, confirmation } = Object.fromEntries(new FormData(form));
    const data = { email: email.trim(), password };
    const errors = {};

    if (registering && !name.trim()) errors.name = 'Enter your name.';
    if (!data.email) errors.email = 'Enter your email address.';
    else if (form.elements.email.validity.typeMismatch) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Enter your password.';
    else if (new TextEncoder().encode(password).length > 72) errors.password = 'Password must be at most 72 bytes.';
    else if (registering && (password.length < 8 || !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9\s]/.test(password))) {
      errors.password = passwordHelp;
    }
    if (registering && !confirmation) errors.confirmation = 'Confirm your password.';
    else if (registering && password !== confirmation) errors.confirmation = 'Passwords do not match.';

    setError('');
    setFieldErrors(errors);
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      form.elements[firstError].focus();
      return;
    }
    setBusy(true);
    try {
      if (registering) await request('/auth/register', { method: 'POST', body: { ...data, name: name.trim() } });
      const session = await request('/auth/login', {
        method: 'POST', body: { email: data.email, password: data.password }
      });
      login(session);
      navigate(session.role === 'agent' ? '/agent' : '/my-parcels');
    } catch (failure) {
      if (registering && failure.status === 409) {
        setFieldErrors({ email: failure.message });
        form.elements.email.focus();
      } else {
        setError(failure.message);
      }
    } finally {
      setBusy(false);
    }
  }

  function fieldState(name) {
    return {
      'aria-invalid': !!fieldErrors[name],
      'aria-describedby': [
        registering && name === 'password' && fieldErrors.password !== passwordHelp && 'login-password-help',
        fieldErrors[name] && `login-${name}-error`
      ].filter(Boolean).join(' ') || undefined,
      onChange: () => {
        if (fieldErrors[name]) setFieldErrors(previous => ({ ...previous, [name]: undefined }));
      }
    };
  }

  function fieldError(name) {
    return fieldErrors[name] && <p id={`login-${name}-error`} role="alert">{fieldErrors[name]}</p>;
  }

  return (
    <div className="login-layout">
      <aside className="login-brand">
        <span>SwiftParcel</span>
        <p>Track every parcel, end to end</p>
      </aside>
      <section className="panel login-form">
        <h1>{registering ? 'Create an account' : 'Sign in'}</h1>
        <form noValidate onSubmit={submit}>
          {registering && <div className="field">
            <label htmlFor="login-name">Name</label>
            <input id="login-name" name="name" autoComplete="name" required {...fieldState('name')} />
            {fieldError('name')}
          </div>}
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input id="login-email" name="email" type="email" autoComplete="email" required {...fieldState('email')} />
            {fieldError('email')}
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="password-field">
              <input id="login-password" name="password" type={showPassword ? 'text' : 'password'}
                autoComplete={registering ? 'new-password' : 'current-password'} required {...fieldState('password')} />
              <button className="secondary" type="button" aria-controls="login-password"
                onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide password' : 'Show password'}</button>
            </div>
            {registering && fieldErrors.password !== passwordHelp && (
              <p id="login-password-help" className="muted">{passwordHelp}</p>
            )}
            {fieldError('password')}
          </div>
          {registering && <div className="field">
            <label htmlFor="login-confirmation">Confirm password</label>
            <input id="login-confirmation" name="confirmation" type={showPassword ? 'text' : 'password'}
              autoComplete="new-password" required {...fieldState('confirmation')} />
            {fieldError('confirmation')}
          </div>}
          {error && <p role="alert">{error}</p>}
          <button disabled={busy}>{registering ? (busy ? 'Creating account…' : 'Create account') : (busy ? 'Signing in…' : 'Sign in')}</button>
        </form>
        <button type="button" className="secondary" disabled={busy} onClick={() => { setRegistering(!registering); setShowPassword(false); setFieldErrors({}); setError(''); }}>
          {registering ? 'Return to sign in' : 'Create an account'}
        </button>
      </section>
    </div>
  );
}
