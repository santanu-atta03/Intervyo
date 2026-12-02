import 'dotenv/config';
import mongoose from 'mongoose';
import { Resend } from 'resend';
import User from '../models/User.model.js'; // adjust path if needed
import { getWelcomeEmailTemplate } from '../utils/emailTemplates.js';

const resend = new Resend(process.env.RESEND_API_KEY);

async function sendBulkWelcome() {
  await mongoose.connect(process.env.MONGODB_URL);

  const users = await User.find({ welcomeEmailSent: { $ne: true } })
    .select('email name')
    .limit(100);

  if (users.length === 0) {
    console.log('No unsent users found.');
    await mongoose.disconnect();
    return;
  }

  const batchPayload = users.map((user) => {
    const template = getWelcomeEmailTemplate({
      name: user.name,
      appUrl: process.env.APP_URL,
    });

    return {
      from: process.env.SENDER_EMAIL,
      to: [user.email],
      subject: template.subject,
      text: template.text,
      html: template.html,
    };
  });

  const { data, error } = await resend.batch.send(batchPayload);

  if (error) {
    console.error('Resend batch error:', error);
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

sendBulkWelcome();