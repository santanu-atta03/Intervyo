import { Resend } from "resend";
import { getWelcomeEmailTemplate } from "./emailTemplates.js";

export async function sendWelcomeEmail({ email, name }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const senderEmail = process.env.SENDER_EMAIL?.trim();

  if (!apiKey || !senderEmail) {
    throw new Error("RESEND_API_KEY and SENDER_EMAIL must be configured.");
  }

  const template = getWelcomeEmailTemplate({
    name,
    appUrl:
      process.env.APP_URL ||
      process.env.FRONTEND_URL ||
      process.env.CLIENT_URL ||
      "https://intervyo.com",
  });
  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from: senderEmail,
    to: [email],
    subject: template.subject,
    text: template.text,
    html: template.html,
  });

  if (error) {
    throw new Error(`Resend could not deliver the welcome email: ${error.message}`);
  }

  return data?.id || null;
}
