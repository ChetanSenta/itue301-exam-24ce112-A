import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { request } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import ParcelCard from '../components/ParcelCard.jsx';

const statuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const data = await request('/parcels/my', { token, signal: controller.signal });
        setParcels(data.parcels);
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
  }, [token, logout, navigate]);

  async function cancel(trackingId) {
    const parcel = parcels.find(item => item.trackingId === trackingId);
    setCancelling(trackingId);
    setError('');
    try {
      const data = await request(`/parcels/${parcel._id}/cancel`, { method: 'PATCH', token });
      setParcels(items => items.map(item => item._id === data.parcel._id ? data.parcel : item));
    } catch (failure) {
      if (failure.status === 401) {
        logout();
        navigate('/');
      }
      setError(failure.message);
    } finally {
      setCancelling(null);
    }
  }

  // Filter the fetched list locally whenever the selected status changes.
  const visible = parcels.filter(parcel => !filter || parcel.status === filter);
  return (
    <section>
      <div className="split page-heading">
        <h1>My parcels</h1>
        <label>Status<select value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="">All</option>
          {statuses.map(status => <option key={status}>{status}</option>)}
        </select></label>
      </div>
      {loading && <p role="status">Loading parcels…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && parcels.length === 0 && (
        <div>
          <p>You have no parcels yet.</p>
          <Link to="/book">Book your first parcel.</Link>
        </div>
      )}
      {!loading && !error && parcels.length > 0 && visible.length === 0 && (
        <p>No parcels match this status.</p>
      )}
      <div className="parcel-grid">
        {visible.map(parcel => <ParcelCard key={parcel._id} {...parcel} onCancel={cancel} cancelling={cancelling === parcel.trackingId} />)}
      </div>
    </section>
  );
}
