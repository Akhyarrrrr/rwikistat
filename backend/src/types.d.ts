import type { SessionUser } from './auth.ts';

declare global {
  namespace Express {
    interface Request {
      /** Set by `requireUser`. */
      user: SessionUser;
    }
  }
}
