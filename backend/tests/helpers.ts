import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { sql } from 'drizzle-orm';
import pg from 'pg';
import { createApp } from '../src/app.ts';
import { db, migrateDb, pool } from '../src/db.ts';
import { env } from '../src/env.ts';
import { outbox } from '../src/mail.ts';

export const PASSWORD = 'password-rahasia';

async function ensureDatabase() {
  const url = new URL(env.databaseUrl);
  const name = url.pathname.slice(1);
  url.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  const found = await admin.query('select 1 from pg_database where datname = $1', [name]);
  if (!found.rowCount) await admin.query(`create database "${name}"`);
  await admin.end();
}

/** Starts the API on a free port against a clean test database. */
export async function startApp() {
  await ensureDatabase();
  await migrateDb();
  await db.execute(sql`truncate users, verifications restart identity cascade`);
  outbox.length = 0;
  const server = createApp().listen(0);
  await once(server, 'listening');
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    async close() {
      server.close();
      await pool.end();
    },
  };
}

type CallOptions = { json?: unknown; form?: FormData };

/** A fetch wrapper that keeps cookies, like one browser tab on the web app. */
export function client(baseUrl: string) {
  const cookies = new Map<string, string>();

  async function request(method: string, path: string, options: CallOptions = {}) {
    const headers = new Headers({ origin: env.authUrl });
    if (cookies.size) headers.set('cookie', [...cookies].map(([name, value]) => `${name}=${value}`).join('; '));
    let body: BodyInit | undefined = options.form;
    if (options.json !== undefined) {
      headers.set('content-type', 'application/json');
      body = JSON.stringify(options.json);
    }
    const response = await fetch(new URL(path, baseUrl), { method, headers, body, redirect: 'manual' });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';')[0];
      const name = pair.slice(0, pair.indexOf('='));
      const value = pair.slice(pair.indexOf('=') + 1);
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    return response;
  }

  async function call(method: string, path: string, options: CallOptions = {}) {
    const response = await request(method, path, options);
    const text = await response.text();
    const body: any = text && response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text;
    return { status: response.status, body };
  }

  return { request, call };
}

export type Client = ReturnType<typeof client>;

export function lastMailLink(email: string): string {
  const mail = outbox.findLast((item) => item.to === email);
  const link = mail?.text.match(/https?:\/\/\S+/)?.[0];
  if (!link) throw new Error(`No email with a link for ${email}`);
  const url = new URL(link);
  return url.pathname + url.search;
}

/** Signs up, follows the verification link, and signs in. */
export async function signUp(baseUrl: string, email: string, name = 'Mahasiswa Uji', extra: Record<string, unknown> = {}) {
  const c = client(baseUrl);
  await c.call('POST', '/api/auth/sign-up/email', { json: { ...extra, email, password: PASSWORD, name } });
  await c.request('GET', lastMailLink(email));
  const signIn = await c.call('POST', '/api/auth/sign-in/email', { json: { email, password: PASSWORD } });
  if (signIn.status !== 200) throw new Error(`Sign-in failed: ${JSON.stringify(signIn.body)}`);
  return c;
}

export async function makeAdmin(email: string) {
  await db.execute(sql`update users set role = 'admin' where email = ${email}`);
}
