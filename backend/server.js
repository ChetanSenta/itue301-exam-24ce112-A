require('dotenv').config();
const app = require('./app');
const connect = require('./config/db');
require('./listeners/notificationListener');

async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error('Set MONGO_URI and JWT_SECRET before starting the server.');
  }
  await connect();
  const port = Number(process.env.PORT || 5000);
  app.listen(port, () => console.log(`MongoDB connected. SwiftParcel API on port ${port}.`))
    .on('error', error => {
      console.error(error.message);
      process.exit(1);
    });
}
start().catch(error => {
  console.error(error.message);
  process.exit(1);
});
