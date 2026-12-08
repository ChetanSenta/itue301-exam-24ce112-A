import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { request } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const initial = { originHubId: '', destinationCity: '', weightKg: '', serviceType: 'standard' };

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState(initial);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [parcel, setParcel] = useState(null);
  const [copyStatus, setCopyStatus] = useState('');
  const weight = Number(form.weightKg);
  // Derive validation and the estimate from the current input.
  const validWeight = weight >= 0.1 && weight <= 30;
  const invalidWeight = form.weightKg !== '' && !validWeight;
  const estimate = validWeight
    ? Math.round((50 + 20 * weight) * (form.serviceType === 'express' ? 1.5 : 1))
    : null;

  useEffect(() => {
    const controller = new AbortController();
    request('/hubs', { signal: controller.signal })
      .then(data => setHubs(data.hubs))
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  function change(event) {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setParcel(null);
    setBusy(true);
    try {
      const data = await request('/parcels', { method: 'POST', token, body: { ...form, weightKg: weight } });
      setParcel(data.parcel);
      setForm(initial);
    } catch (failure) {
      if (failure.status === 401) logout();
      setError(failure.message);
      notify('Booking failed');
    } finally {
      setBusy(false);
    }
  }

  async function copyTrackingId() {
    try {
      await navigator.clipboard.writeText(parcel.trackingId);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Copy unavailable. Select the tracking ID to copy it.');
    }
  }

  function bookAnother() {
    setForm(initial);
    setParcel(null);
    setCopyStatus('');
  }

  const selectedHub = hubs.find(hub => hub._id === form.originHubId);

  return (
    <section className="booking-page">
      {!parcel && <h1>Book a parcel</h1>}
      {parcel ? (
        <section className="panel booking-success" aria-labelledby="booking-success-title">
          <div className="booking-success-heading">
            <svg className="success-icon" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
              <circle cx="22" cy="22" r="21" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m13 22 6 6 12-13" fill="none" stroke="currentColor" strokeWidth="2.5" />
            </svg>
            <h1 id="booking-success-title">Parcel booked</h1>
          </div>
          <div className="booking-receipt">
            <div className="booking-tracking">
              <div>
                <p className="receipt-label">Tracking ID</p>
                <strong className="tracking">{parcel.trackingId}</strong>
              </div>
              <button type="button" className="secondary" onClick={copyTrackingId}>
                {copyStatus === 'Copied' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="booking-total">
              <p className="receipt-label">Total charged</p>
              <strong>₹{parcel.charge}</strong>
            </div>
          </div>
          <p className="booking-copy-status" role="status">{copyStatus}</p>
          <div className="actions booking-next">
            <Link className="button" to="/my-parcels">View my parcels</Link>
            <button type="button" className="secondary" onClick={bookAnother}>Book another</button>
          </div>
        </section>
      ) : <div className="booking-layout">
        <form className="panel" onSubmit={submit}>
          <label htmlFor="origin-hub">Origin hub
            <select id="origin-hub" name="originHubId" value={form.originHubId} onChange={change} required>
              <option value="">{loading ? 'Loading hubs…' : 'Select a hub'}</option>
              {hubs.map(hub => <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>{hub.name}{!hub.isOperational && ' (not operational)'}</option>)}
            </select>
          </label>
          <label htmlFor="destination-city">Destination city<input id="destination-city" name="destinationCity" value={form.destinationCity} onChange={change} required /></label>
          <div className="weight-field">
          <label htmlFor="parcel-weight">Weight (kg)
            <input id="parcel-weight" name="weightKg" type="number" min="0.1" max="30" step="any"
              value={form.weightKg} onChange={change} required aria-invalid={invalidWeight}
              aria-describedby={invalidWeight ? 'weight-help weight-error' : 'weight-help'} />
          </label>
          <p id="weight-help" className={invalidWeight ? 'weight-invalid' : 'muted'}>0.1–30 kg</p>
          {invalidWeight && <p id="weight-error" role="alert">Weight must be between 0.1 and 30 kg</p>}
          </div>
          <fieldset className="service-field">
            <legend>Service</legend>
            <div className="segments">
              <button type="button" className="secondary" aria-pressed={form.serviceType === 'standard'}
                onClick={() => setForm(previous => ({ ...previous, serviceType: 'standard' }))}>
                Standard <small>2–4 days</small>
              </button>
              <button type="button" className="secondary" aria-pressed={form.serviceType === 'express'}
                onClick={() => setForm(previous => ({ ...previous, serviceType: 'express' }))}>
                Express <small>1–2 days</small>
              </button>
            </div>
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy || loading || invalidWeight}>
            {busy && <span className="spinner booking-spinner" aria-hidden="true" />}
            {busy ? 'Booking…' : 'Book parcel'}
          </button>
        </form>
        <aside className="panel booking-summary">
          <h2>Summary</h2>
          <dl>
            <div><dt>Origin hub</dt><dd>{selectedHub?.name || '—'}</dd></div>
            <div><dt>Destination</dt><dd>{form.destinationCity.trim() || '—'}</dd></div>
            <div><dt>Weight</dt><dd>{validWeight ? `${form.weightKg} kg` : '—'}</dd></div>
            <div><dt>Service</dt><dd>{form.serviceType === 'express' ? 'Express' : 'Standard'}</dd></div>
          </dl>
          <p className="summary">Estimated charge: <strong>{estimate === null ? '—' : `₹${estimate}`}</strong></p>
        </aside>
      </div>}
    </section>
  );
}
