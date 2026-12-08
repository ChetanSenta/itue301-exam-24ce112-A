const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const emailPattern = /^[^\s@]+@[^\s@]+$/;

function validEmail(email) {
  return typeof email === 'string' && emailPattern.test(email.trim());
}

function validPassword(password) {
  return typeof password === 'string' && password.length > 0 && Buffer.byteLength(password) <= 72;
}

function profile(customer) {
  const { id, name, email, role } = customer;
  return { id, name, email, role };
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Enter your name.' });
    }
    if (!validEmail(email)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    if (!validPassword(password)) {
      return res.status(400).json({ success: false, message: 'Password must be 1 to 72 bytes.' });
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) ||
        !/[0-9]/.test(password) || !/[^A-Za-z0-9\s]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Use at least 8 characters, including an uppercase letter, a lowercase letter, a number, and a symbol.' });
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
    if (!validEmail(email) || !validPassword(password)) {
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
