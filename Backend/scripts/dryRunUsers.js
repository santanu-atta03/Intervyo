import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.model.js'

async function dryRun() {
  await mongoose.connect(process.env.MONGODB_URL);

  const users = await User.find({ welcomeEmailSent: { $ne: true } }).select('email name');
  console.log(`Total users ready to email: ${users.length}`);
  console.log(users.map((u) => `${u.name || 'No Name'} <${u.email}>`));

  await mongoose.disconnect();
}

dryRun();