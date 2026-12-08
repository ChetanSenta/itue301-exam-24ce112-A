const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

function profile(customer) {
  const { id, name, email, role } = customer;
  return { id, name, email, role };
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body ?? {};
    if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ success: false, message: 'Password must be 1 to 72 bytes.' });
    }
    const customer = await Customer.create({
      name, email, phone, password: await bcrypt.hash(password, 10), role: 'customer'
    });
    res.status(201).json({ success: true, customer: profile(customer) });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ success: false, message: 'Enter a valid email and password.' });
    }
    const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!customer || !(await bcrypt.compare(password, customer.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    const { id, role } = customer;
    const token = jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ success: true, token, customer: profile(customer), role });
  } catch (error) {
    next(error);
  }
};
