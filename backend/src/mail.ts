import nodemailer from 'nodemailer';
import { env } from './env.ts';

export type Mail = { to: string; subject: string; text: string };

/** Emails sent while SMTP_URL is unset (tests and quick local runs). */
export const outbox: Mail[] = [];

const transport = env.smtpUrl ? nodemailer.createTransport(env.smtpUrl) : null;

export async function sendMail(mail: Mail): Promise<void> {
  if (transport) {
    await transport.sendMail({ from: env.mailFrom, ...mail });
    return;
  }
  outbox.push(mail);
  if (outbox.length > 50) outbox.shift();
  if (process.env.NODE_ENV !== 'test') console.info(`[mail] ${mail.to} | ${mail.subject}\n${mail.text}`);
}
