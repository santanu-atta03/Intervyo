import 'dotenv/config';
import { Resend } from 'resend';
import { getWelcomeEmailTemplate } from '../utils/emailTemplates.js';

const resend = new Resend(process.env.RESEND_API_KEY);

async function runSingleTest() {
  const template = getWelcomeEmailTemplate({
    name: 'xxx',
    appUrl: process.env.APP_URL,
  });

  const { data, error } = await resend.emails.send({
    from: process.env.SENDER_EMAIL,
    to: [''], // replace with your own email
    subject: template.subject,
    text: template.text,
    html: template.html,
  });

  if (error) {
    console.error('Test failed:', error);
  } else {
    console.log('Test email sent. Message ID:', data.id);
  }
}

runSingleTest();