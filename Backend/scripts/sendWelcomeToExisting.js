import 'dotenv/config';
import mongoose from 'mongoose';
import { Resend } from 'resend';
import User from '../models/User.js'; // update path to match your User model

const resend = new Resend(process.env.RESEND_API_KEY);

async function sendExistingUsersWelcomeEmail() {
  await mongoose.connect(process.env.MONGO_URI);

  const users = await User.find({ welcomeEmailSent: { $ne: true } })
    .select('email name')
    .limit(100);

  if (users.length === 0) {
    console.log('No unsent users found.');
    await mongoose.disconnect();
    return;
  }

  const batchPayload = users.map((user) => ({
    from: `Your App Name <${process.env.SENDER_EMAIL}>`,
    to: [user.email],
    subject: 'Thanks for registering!',
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Thanks for registering, ${user.name || 'there'}!</h2>
        <p>We appreciate you signing up. Feel free to reply if you need any help.</p>
      </div>
    `,
  }));

  const { data, error } = await resend.batch.send(batchPayload);

  if (error) {
    console.error('Batch send failed:', error);
  } else {
    const sentIds = users.map((u) => u._id);
    await User.updateMany(
      { _id: { $in: sentIds } },
      { $set: { welcomeEmailSent: true } }
    );
    console.log(`Sent welcome emails to ${users.length} users.`, data);
  }

  await mongoose.disconnect();
}

sendExistingUsersWelcomeEmail();