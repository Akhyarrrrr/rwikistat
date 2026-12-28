// Preloaded by `npm test` (node --import) before any source module reads the environment.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://rwikistat:rwikistat@localhost:5432/rwikistat_test';
process.env.BETTER_AUTH_SECRET = 'test-only-secret-that-is-long-enough';
process.env.BETTER_AUTH_URL = 'http://localhost:3000';
process.env.GEMINI_API_KEY = 'test-key';
process.env.CHAT_DAILY_LIMIT = '2';
process.env.UPLOAD_DIR = mkdtempSync(path.join(tmpdir(), 'rwikistat-uploads-'));
delete process.env.SMTP_URL;
