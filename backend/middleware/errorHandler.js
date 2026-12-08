module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(error => error.message);
    return res.status(400).json({ success: false, message: 'Validation failed.', messages });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier.' });
  }
  if (err.code === 11000) {
    const message = err.keyPattern?.email ? 'Email already registered.' : 'A unique value already exists.';
    return res.status(409).json({ success: false, message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON.' });
  }
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error.' });
};
