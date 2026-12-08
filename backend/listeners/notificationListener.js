const { setTimeout } = require('node:timers/promises');
const parcelEvents = require('../events/parcelEvents');
parcelEvents.on('parcel-booked', async ({ trackingId }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} tracking=${trackingId}`);
    await setTimeout(2000);
    console.log(`[NOTIFY] done ${new Date().toISOString()} tracking=${trackingId}`);
  } catch (error) {
    console.error('Notification failed:', error);
  }
});
