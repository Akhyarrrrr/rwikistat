// Usage: npm run make-admin -- someone@example.com
import { eq } from 'drizzle-orm';
import { db, pool } from './db.ts';
import { users } from './schema.ts';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run make-admin -- <email>');
  process.exit(1);
}

const updated = await db.update(users).set({ role: 'admin' }).where(eq(users.email, email)).returning({ id: users.id });
console.info(updated.length ? `${email} is now an admin.` : `No user with email ${email}.`);
process.exitCode = updated.length ? 0 : 1;
await pool.end();
