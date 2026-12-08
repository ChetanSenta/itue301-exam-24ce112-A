const { randomInt } = require('node:crypto');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

exports.book = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;
    const hub = await Hub.findById(originHubId);
    if (!hub?.isOperational) {
      return res.status(400).json({ success: false, message: 'Select an operational origin hub.' });
    }
    const customer = await Customer.findById(req.user.id).select('email');
    if (!customer) return res.status(401).json({ success: false, message: 'Customer no longer exists.' });
    const charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1));
    const trackingId = 'SP' + Date.now() + String(randomInt(1000)).padStart(3, '0');
    const parcel = await Parcel.create({
      trackingId, customerId: customer.id, originHubId, destinationCity, weightKg, serviceType, charge
    });
    parcelEvents.emit('parcel-booked', { trackingId, destinationCity: parcel.destinationCity, email: customer.email });
    res.status(201).json({ success: true, parcel });
  } catch (error) {
    next(error);
  }
};

exports.mine = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 }).populate('originHubId', 'name city');
    res.json({ success: true, parcels });
  } catch (error) {
    next(error);
  }
};

exports.cancel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' });
    if (String(parcel.customerId) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the owner can cancel this parcel.' });
    }
    const updated = await Parcel.findOneAndUpdate(
      { _id: parcel.id, status: 'booked' }, { status: 'cancelled' }, { new: true }
    );
    if (!updated) return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled.' });
    res.json({ success: true, parcel: updated });
  } catch (error) {
    next(error);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' });
    const { status } = req.body ?? {};
    const current = FLOW.indexOf(parcel.status);
    if (current < 0 || FLOW.indexOf(status) !== current + 1) {
      return res.status(400).json({ success: false, message: 'Choose the next delivery status.' });
    }
    const updated = await Parcel.findOneAndUpdate(
      { _id: parcel.id, status: parcel.status }, { status }, { new: true }
    );
    if (!updated) return res.status(400).json({ success: false, message: 'Parcel status changed. Try again.' });
    res.json({ success: true, parcel: updated });
  } catch (error) {
    next(error);
  }
};
