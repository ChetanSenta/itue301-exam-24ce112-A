require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connect = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

async function seed() {
  await connect();
  await Customer.init();
  const hubs = [
    { name: 'Ahmedabad Hub', city: 'Ahmedabad', pincode: '380001' },
    { name: 'Surat Hub', city: 'Surat', pincode: '395003' },
    { name: 'Vadodara Hub', city: 'Vadodara', pincode: '390001', isOperational: false }
  ];
  // Keep the sample hub IDs stable across seed runs for existing parcel references.
  for (const hub of hubs) {
    await Hub.updateOne({ name: hub.name }, { $set: { isOperational: true, ...hub } }, { upsert: true });
  }
  for (const [name, email, password, role] of [
    ['Sample Agent', 'agent@swiftparcel.com', 'Agent@123', 'agent'],
    ['Sample Customer', 'cust@swiftparcel.com', 'Cust@123', 'customer']
  ]) {
    const result = await Customer.updateOne(
      { email }, { $setOnInsert: { name, email, password: await bcrypt.hash(password, 10), role } },
      { upsert: true }
    );
    console.log(result.upsertedCount ? `Created ${role} ${email}` : `Kept existing ${email}`);
  }
  console.log('Seeded Ahmedabad, Surat and Vadodara hubs.');
}
seed().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
