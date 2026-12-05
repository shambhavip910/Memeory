import "server-only";
import nodemailer from "nodemailer";

// Sends emails with Nodemailer over SMTP.
// Locally, SMTP points at Mailpit (docker-compose.yml), a fake inbox at
// http://localhost:8025, so nothing reaches a real person.
// In production, point the SMTP_* variables at a real email provider.

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? "localhost",
  port: Number(process.env.SMTP_PORT ?? 1025),
  // Only log in when a username is set (Mailpit needs none).
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
    : undefined,
});

type Email = {
  to: string;
  subject: string;
  heading: string;
  text: string;
  buttonLabel: string;
  url: string;
};

export async function sendEmail({ to, subject, heading, text, buttonLabel, url }: Email) {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM ?? "Memeory <hello@memeory.local>",
    to,
    subject,
    // Plain-text version for email apps that don't show HTML.
    text: `${heading}\n\n${text}\n\n${buttonLabel}: ${url}`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h1 style="font-size: 24px; margin: 0 0 12px;">${heading}</h1>
        <p style="font-size: 16px; line-height: 1.5; color: #444;">${text}</p>
        <p style="margin: 28px 0;">
          <a href="${url}" style="background: #d6246e; color: #fff; padding: 12px 20px; border-radius: 12px; text-decoration: none; font-weight: 600;">${buttonLabel}</a>
        </p>
        <p style="font-size: 13px; color: #888;">If the button doesn't work, paste this link into your browser:<br>${url}</p>
        <p style="font-size: 13px; color: #888;">Didn't ask for this? You can ignore this email.</p>
      </div>`,
  });
}
