module.exports = (req, res, next) => {
  const { destinationCity, weightKg, serviceType = 'standard', originHubId } = req.body ?? {};
  if (typeof destinationCity !== 'string' || !destinationCity.trim() ||
      !Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 30 ||
      !['standard', 'express'].includes(serviceType) ||
      typeof originHubId !== 'string' || !originHubId.trim()) {
    return res.status(400).json({ success: false, message: 'Enter a hub, destination, service type and weight from 0.1 to 30 kg.' });
  }
  next();
};
