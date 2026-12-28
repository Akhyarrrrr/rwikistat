import { fileURLToPath } from 'node:url';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env.`);
  return value;
}

const authSecret = required('BETTER_AUTH_SECRET');
if (authSecret.length < 32) throw new Error('BETTER_AUTH_SECRET must be at least 32 characters.');

export const env = Object.freeze({
  port: Number(process.env.PORT ?? 8080),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://rwikistat:rwikistat@localhost:5432/rwikistat',
  authSecret,
  // Public origin of the web app. It proxies /api to this server, so auth links point there.
  authUrl: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  trustedOrigins: (process.env.TRUSTED_ORIGINS ?? 'http://localhost:3000,rwikistat://')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  // Without SMTP_URL, emails (with their sign-in links) are kept in memory and printed to the console,
  // which is only acceptable outside production.
  smtpUrl: process.env.NODE_ENV === 'production' ? required('SMTP_URL') : process.env.SMTP_URL?.trim() || undefined,
  mailFrom: process.env.MAIL_FROM ?? 'RWikiStat <no-reply@rwikistat.local>',
  geminiKey: process.env.GEMINI_API_KEY?.trim() || undefined,
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
  geminiTimeoutMs: Number(process.env.GEMINI_TIMEOUT_MS ?? 30_000),
  chatDailyLimit: Number(process.env.CHAT_DAILY_LIMIT ?? 20),
  uploadDir: process.env.UPLOAD_DIR ?? fileURLToPath(new URL('../uploads', import.meta.url)),
  contentDir: fileURLToPath(new URL('../content', import.meta.url)),
});
