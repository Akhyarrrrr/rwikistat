import { createApp } from './app.ts';
import { migrateDb } from './db.ts';
import { env } from './env.ts';

await migrateDb();
createApp().listen(env.port, () => console.info(`RWikiStat API: http://localhost:${env.port}`));
