const colors = {
  booked: ['var(--booked-bg)', 'var(--booked-text)'],
  'in-transit': ['var(--in-transit-bg)', 'var(--in-transit-text)'],
  'out-for-delivery': ['var(--out-for-delivery-bg)', 'var(--out-for-delivery-text)'],
  delivered: ['var(--delivered-bg)', 'var(--delivered-text)'],
  cancelled: ['var(--cancelled-bg)', 'var(--cancelled-text)']
};

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) {
  const [backgroundColor, color] = colors[status] || colors.cancelled;
  const express = serviceType === 'express';

  return (
    <article className="panel parcel" aria-label={`Parcel ${trackingId} to ${destinationCity}`}>
      <div className="split">
        <h2>{destinationCity}</h2>
        <span className="badge" style={{ backgroundColor, color }} aria-label={`Status: ${status}`}>{status}</span>
      </div>
      <p className="tracking">{trackingId}</p>
      <div className="split">
        <span>{weightKg} kg · {express ? 'Express' : 'Standard'}</span>
        {express && <strong className="express">EXPRESS</strong>}
      </div>
      <strong className="charge" aria-label={`Charge: ${charge} rupees`}>₹{charge}</strong>
      {status === 'booked' && (
        <button type="button" className="danger-outline" aria-label={`Cancel parcel ${trackingId}`}
          onClick={() => onCancel(trackingId)}>Cancel</button>
      )}
    </article>
  );
}
