import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { request } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const initial = { originHubId: '', destinationCity: '', weightKg: '', serviceType: 'standard' };

export default function BookParcelPage() {
  const { token, logout } = useAuth();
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

  return (
    <section className="panel narrow">
      <h1>Book a parcel</h1>
      {parcel ? (
        <div className="success">
          <h2>Parcel booked</h2>
          <p>Tracking ID <strong className="tracking">{parcel.trackingId}</strong></p>
          <p>Charged <strong>₹{parcel.charge}</strong></p>
          <div className="actions">
            <button type="button" className="secondary" onClick={copyTrackingId}>Copy</button>
            <Link className="button" to="/my-parcels">My parcels</Link>
            <button type="button" className="secondary" onClick={bookAnother}>Book another</button>
          </div>
          {copyStatus && <p role="status">{copyStatus}</p>}
        </div>
      ) : <form onSubmit={submit}>
        <label htmlFor="origin-hub">Origin hub
          <select id="origin-hub" name="originHubId" value={form.originHubId} onChange={change} required>
            <option value="">{loading ? 'Loading hubs…' : 'Select a hub'}</option>
            {hubs.map(hub => <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>{hub.name}{!hub.isOperational && ' (not operational)'}</option>)}
          </select>
        </label>
        <label htmlFor="destination-city">Destination city<input id="destination-city" name="destinationCity" value={form.destinationCity} onChange={change} required /></label>
        <label htmlFor="parcel-weight">Weight (kg)
          <input id="parcel-weight" name="weightKg" type="number" min="0.1" max="30" step="any"
            value={form.weightKg} onChange={change} required aria-invalid={invalidWeight}
            aria-describedby={invalidWeight ? 'weight-help weight-error' : 'weight-help'} />
        </label>
        <p id="weight-help" className="muted">0.1–30 kg</p>
        {invalidWeight && <p id="weight-error" role="alert">Weight must be between 0.1 and 30 kg</p>}
        <label htmlFor="parcel-service">Service<select id="parcel-service" name="serviceType" value={form.serviceType} onChange={change}>
          <option value="standard">Standard</option><option value="express">Express</option>
        </select></label>
        <p className="summary">Estimated charge: {estimate === null ? '—' : `₹${estimate}`}</p>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy || loading || invalidWeight}>{busy ? 'Booking…' : 'Book parcel'}</button>
      </form>}
    </section>
  );
}
