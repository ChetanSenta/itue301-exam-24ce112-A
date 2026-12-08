export default function AgentPanel() {
  return (
    <section className="panel narrow">
      <h1>Agent Panel</h1>
      <p>Status updates will appear here.</p>
      <p className="muted">Parcels are advanced through <code>PATCH /api/v1/parcels/:id/status</code>.</p>
    </section>
  );
}
