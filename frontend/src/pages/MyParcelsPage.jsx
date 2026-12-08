import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { request } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ParcelCard, { ParcelActionContext } from '../components/ParcelCard.jsx';

import { shipmentStatuses } from '../shipmentStatuses.js';

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const notify = useToast();
  const [parcels, setParcels] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [confirmId, setConfirmId] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const data = await request('/parcels/my', { token, signal: controller.signal });
        // Keep the old, explicitly labeled demo fixtures out of the customer view.
        setParcels(data.parcels.filter(parcel => !parcel.destinationCity.endsWith(' (SwiftParcel demo)')));
      } catch (failure) {
        if (controller.signal.aborted) return;
        if (failure.status === 401) {
          logout();
          navigate('/');
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [token, logout, navigate, attempt]);

  function retry() {
    setError('');
    setLoading(true);
    setAttempt(previous => previous + 1);
  }

  function askToCancel(trackingId) {
    if (cancelling) return;
    setCancelError('');
    setConfirmId(trackingId);
  }

  async function cancel(parcelId) {
    setCancelling(true);
    setCancelError('');
    try {
      const data = await request(`/parcels/${parcelId}/cancel`, { method: 'PATCH', token });
      setParcels(items => items.map(item => item._id === data.parcel._id ? data.parcel : item));
      setConfirmId(null);
      notify('Parcel cancelled');
    } catch (failure) {
      if (failure.status === 401) {
        logout();
        navigate('/');
      }
      setCancelError(failure.message);
      notify('Cancellation failed');
    } finally {
      setCancelling(false);
    }
  }

  const visible = parcels.filter(parcel => !filter || parcel.status === filter);

  return (
    <section aria-busy={loading}>
      <div className="split page-heading">
        <div>
          <h1>My parcels</h1>
          {!loading && !error && <p className="muted">{parcels.length} {parcels.length === 1 ? 'parcel' : 'parcels'}</p>}
        </div>
        <label htmlFor="parcel-status">Status
          <select id="parcel-status" value={filter} onChange={event => setFilter(event.target.value)} disabled={loading || !!error}>
            <option value="">All</option>
            {Object.entries(shipmentStatuses).map(([status, { label }]) => <option key={status} value={status}>{label}</option>)}
          </select>
        </label>
      </div>
      {loading && <>
        <p role="status">Loading your parcels…</p>
        <div className="parcel-grid" aria-hidden="true">
          {[1, 2, 3].map(key => <div key={key} className="panel skeleton" />)}
        </div>
      </>}
      {error && <div className="panel center">
        <p role="alert">{error}</p>
        <button type="button" onClick={retry}>Retry</button>
      </div>}
      {!loading && !error && parcels.length === 0 && <div className="panel center">
        <span className="empty-icon" aria-hidden="true" />
        <p>You have no parcels yet.</p>
        <Link className="button" to="/book">Book your first parcel</Link>
      </div>}
      {!loading && !error && parcels.length > 0 && <>
        {visible.length === 0 ? (
          <div className="panel center filtered-empty">
            <p>No shipments with this status</p>
            <button type="button" className="secondary" onClick={() => setFilter('')}>Show all</button>
          </div>
        ) : (
          <div className="parcel-grid parcel-grid-enter" key={filter}>
            {visible.map(parcel => (
              <ParcelActionContext.Provider key={parcel._id} value={confirmId === parcel.trackingId ? (
                <div className="parcel-confirm" role="group" aria-label={`Confirm cancellation for ${parcel.trackingId}`}>
                  <p>Cancel this parcel?</p>
                  <div className="actions">
                    <button type="button" className="danger-outline" disabled={cancelling}
                      onClick={() => cancel(parcel._id)}>{cancelling ? 'Cancelling…' : 'Yes'}</button>
                    <button type="button" className="secondary" disabled={cancelling} onClick={() => setConfirmId(null)}>No</button>
                  </div>
                  {cancelError && <p className="parcel-cancel-error" role="alert">{cancelError}</p>}
                </div>
              ) : null}>
                <ParcelCard
                  trackingId={parcel.trackingId}
                  destinationCity={parcel.destinationCity}
                  weightKg={parcel.weightKg}
                  serviceType={parcel.serviceType}
                  status={parcel.status}
                  charge={parcel.charge}
                  onCancel={askToCancel}
                />
              </ParcelActionContext.Provider>
            ))}
          </div>
        )}
      </>}
    </section>
  );
}
