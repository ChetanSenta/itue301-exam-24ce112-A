import { useEffect, useState } from 'react';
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

  return (
    <section className="panel narrow">
      <h1>Book a parcel</h1>
      <form onSubmit={submit}>
        <label>Origin hub
          <select name="originHubId" value={form.originHubId} onChange={change} required>
            <option value="">{loading ? 'Loading hubs…' : 'Select a hub'}</option>
            {hubs.map(hub => <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>{hub.name}</option>)}
          </select>
        </label>
        <label>Destination city<input name="destinationCity" value={form.destinationCity} onChange={change} required /></label>
        <label htmlFor="parcel-weight">Weight (kg)
          <input id="parcel-weight" name="weightKg" type="number" min="0.1" max="30" step="any"
            value={form.weightKg} onChange={change} required aria-invalid={invalidWeight}
            aria-describedby={invalidWeight ? 'weight-error' : undefined} />
        </label>
        {invalidWeight && <p id="weight-error" role="alert">Weight must be between 0.1 and 30 kg</p>}
        <label>Service<select name="serviceType" value={form.serviceType} onChange={change}>
          <option value="standard">Standard</option><option value="express">Express</option>
        </select></label>
        <p className="estimate">Estimated charge: {estimate === null ? '—' : `₹${estimate}`}</p>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy || loading || invalidWeight}>{busy ? 'Booking…' : 'Book parcel'}</button>
        {parcel && <p role="status">Booked <strong>{parcel.trackingId}</strong> for ₹{parcel.charge}.</p>}
      </form>
    </section>
  );
}
