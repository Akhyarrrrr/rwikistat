import { expo } from '@better-auth/expo';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { fromNodeHeaders } from 'better-auth/node';
import { admin } from 'better-auth/plugins';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';
import { env } from './env.ts';
import { HttpError } from './http.ts';
import { sendMail } from './mail.ts';
import * as schema from './schema.ts';

function mailInBackground(to: string, subject: string, text: string) {
  // Not awaited, so response time does not reveal whether an email exists.
  sendMail({ to, subject, text }).catch((error) => console.error('Failed to send email:', error));
}

export const auth = betterAuth({
  appName: 'RWikiStat',
  secret: env.authSecret,
  baseURL: env.authUrl,
  trustedOrigins: env.trustedOrigins,
  database: drizzleAdapter(db, { provider: 'pg', usePlural: true, schema }),
  // Profiles change only through PATCH /api/me and POST /api/me/avatar. Left open, update-user
  // would let anyone point `image` at another user's upload, which the avatar route then deletes.
  disabledPaths: ['/update-user'],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      mailInBackground(user.email, 'Atur ulang password RWikiStat',
        `Halo ${user.name},\n\nBuka tautan ini untuk membuat password baru:\n${url}\n\nAbaikan email ini jika kamu tidak memintanya.`);
    },
    customSyntheticUser: ({ coreFields, additionalFields, id }) => ({
      ...coreFields,
      role: 'user',
      banned: false,
      banReason: null,
      banExpires: null,
      ...additionalFields,
      id,
    }),
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      mailInBackground(user.email, 'Verifikasi email RWikiStat',
        `Halo ${user.name},\n\nSelamat datang di RWikiStat! Buka tautan ini untuk mengaktifkan akunmu:\n${url}`);
    },
  },
  plugins: [admin(), expo()],
});

export type SessionUser = typeof auth.$Infer.Session.user;

export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!session) throw new HttpError(401, 'Silakan masuk terlebih dahulu.');
  req.user = session.user;
  next();
}

export function isAdmin(user: SessionUser): boolean {
  return user.role === 'admin';
}
