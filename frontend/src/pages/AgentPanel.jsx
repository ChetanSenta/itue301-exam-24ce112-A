const stages = [
  ['booked', 'Booked', 'The customer has created a booking.'],
  ['in-transit', 'In transit', 'The parcel is on its way to the destination city.'],
  ['out-for-delivery', 'Out for delivery', 'The parcel is on its final delivery route.'],
  ['delivered', 'Delivered', 'The parcel has reached the recipient.']
];

export default function AgentPanel() {
  return (
    <section className="agent-panel" aria-labelledby="agent-heading">
      <h1 id="agent-heading">Agent Panel</h1>
      <div className="panel agent-workflow">
        <div>
          <h2>Parcel status workflow</h2>
          <p className="muted">Parcels move through these stages in order.</p>
        </div>
        <ol className="agent-stages">
          {stages.map(([status, label, description], index) => (
            <li key={status}>
              <span className={`agent-stage-number badge-${status}`} aria-hidden="true">{index + 1}</span>
              <div><strong>{label}</strong><p className="muted">{description}</p></div>
            </li>
          ))}
        </ol>
        <p className="agent-note">Status editing is available through the API.</p>
      </div>
    </section>
  );
}
