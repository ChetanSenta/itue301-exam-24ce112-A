const { Schema, model } = require('mongoose');
const schema = new Schema({
  trackingId: { type: String, required: true, unique: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  originHubId: { type: Schema.Types.ObjectId, ref: 'Hub', required: true },
  destinationCity: { type: String, required: true, trim: true },
  weightKg: { type: Number, required: true, min: 0.1, max: 30 },
  serviceType: { type: String, enum: ['standard', 'express'], default: 'standard' },
  charge: { type: Number, min: 0 },
  status: {
    type: String,
    enum: ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'],
    default: 'booked'
  }
}, { timestamps: true });
schema.index({ customerId: 1, createdAt: -1 });
module.exports = model('Parcel', schema);
