const Hub = require('../models/Hub');
const cache = require('../config/cache');
const key = 'hubs:all';
let revision = 0;

exports.list = async (req, res, next) => {
  try {
    const cached = cache.get(key);
    if (cached) return res.set('X-Cache', 'HIT').json({ success: true, hubs: cached });
    const currentRevision = revision;
    const hubs = await Hub.find().sort({ name: 1 }).lean();
    if (revision === currentRevision) cache.set(key, hubs);
    res.set('X-Cache', 'MISS').json({ success: true, hubs });
  } catch (error) {
    next(error);
  }
};

exports.toggle = async (req, res, next) => {
  try {
    const hub = await Hub.findOneAndUpdate(
      { _id: req.params.id },
      [{ $set: { isOperational: { $not: ['$isOperational'] } } }],
      { new: true }
    );
    if (!hub) return res.status(404).json({ success: false, message: 'Hub not found.' });
    revision += 1;
    cache.del(key);
    res.json({ success: true, hub });
  } catch (error) {
    next(error);
  }
};
