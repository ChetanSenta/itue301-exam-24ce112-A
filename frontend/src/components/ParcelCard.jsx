const colors = {
  booked: ['#dbeafe', '#1e40af'],
  'in-transit': ['#ffedd5', '#9a3412'],
  'out-for-delivery': ['#f3e8ff', '#6b21a8'],
  delivered: ['#dcfce7', '#166534'],
  cancelled: ['#e5e7eb', '#374151']
};

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel, cancelling }) {
  const [backgroundColor, color] = colors[status] || colors.cancelled;
  return (
    <article className="panel parcel">
      <div className="split"><h2>{destinationCity}</h2><span className="badge" style={{ backgroundColor, color }}>{status}</span></div>
      <p className="tracking">{trackingId}</p>
      <div className="split">
        <span>{weightKg} kg · {serviceType === 'express' ? <strong>EXPRESS</strong> : 'Standard'}</span>
        <strong>₹{charge}</strong>
      </div>
      {status === 'booked' && <button className="secondary" disabled={cancelling} onClick={() => onCancel(trackingId)}>
        {cancelling ? 'Cancelling…' : 'Cancel'}
      </button>}
    </article>
  );
}
