import { createContext, useContext, useState } from 'react';
import { shipmentStatuses, shipmentSteps } from '../shipmentStatuses.js';

// Confirmation stays in the page, which owns the cancellation request.
export const ParcelActionContext = createContext(null);

const amount = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) {
  const confirmation = useContext(ParcelActionContext);
  const [copyResult, setCopyResult] = useState('');
  const { label, color, step } = shipmentStatuses[status] ?? { label: status, step: 0 };
  const destination = destinationCity.trim().replace(/(^|\s)\p{L}/gu, letter => letter.toLocaleUpperCase('en-IN'));
  const express = serviceType === 'express';

  async function copyTrackingId() {
    try {
      await navigator.clipboard.writeText(trackingId);
      setCopyResult('Copied');
    } catch {
      setCopyResult('Copy unavailable');
    }
  }

  return (
    <article className="panel parcel" aria-label={`Parcel ${trackingId} to ${destination}`}>
      <div className="parcel-heading">
        <h2 title={destination}><span className="parcel-to">To </span>{destination}</h2>
        <span className={`badge status-${color}`}>{label}</span>
      </div>
      <div className="parcel-tracking">
        <span className="tracking" title={trackingId}>Tracking ID <code>{trackingId}</code></span>
        <button type="button" className="parcel-copy" aria-label={copyResult || 'Copy tracking ID'}
          onClick={copyTrackingId}>{copyResult === 'Copied' ? 'Copied' : 'Copy'}</button>
        <span className="visually-hidden" role="status">{copyResult}</span>
      </div>
      {step === null ? (
        <p className="parcel-cancelled">Shipment cancelled</p>
      ) : (
        <ol className={`parcel-progress status-${color}`} aria-label="Shipment progress">
          {shipmentSteps.map(({ label: name, step: number }) => (
            <li key={number} data-reached={number <= step} aria-current={number === step ? 'step' : undefined}>
              <span className="parcel-progress-dot" aria-hidden="true" />
              {name}
            </li>
          ))}
        </ol>
      )}
      <div className="parcel-meta">
        <div className="parcel-details">
          <span>{weightKg} kg</span>
          <span className={`service-badge${express ? ' service-express' : ''}`}>{express ? 'Express' : 'Standard'}</span>
        </div>
        <div className="parcel-price-actions">
          <strong className="charge">{amount.format(charge)}</strong>
          {status === 'booked' && !confirmation && (
            <button type="button" className="parcel-cancel" onClick={() => onCancel(trackingId)}>Cancel shipment</button>
          )}
        </div>
      </div>
      {status === 'booked' && confirmation}
    </article>
  );
}
