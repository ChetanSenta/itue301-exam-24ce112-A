export const shipmentStatuses = {
  booked: { label: 'Booked', color: 'blue', step: 1 },
  'in-transit': { label: 'In transit', color: 'amber', step: 2 },
  'out-for-delivery': { label: 'Out for delivery', color: 'purple', step: 3 },
  delivered: { label: 'Delivered', color: 'green', step: 4 },
  cancelled: { label: 'Cancelled', color: 'red', step: null }
};

export const shipmentSteps = Object.values(shipmentStatuses).filter(({ step }) => step !== null);
