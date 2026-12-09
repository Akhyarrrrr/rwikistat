const { createApp } = require('./src/app');
const { closeCompiler } = require('./src/compiler');
const app = createApp();
const port = Number(process.env.PORT) || 8080;
const server = app.listen(port, process.env.HOST || '0.0.0.0', () => console.log(`RWikiStat local API ready on port ${port} (demo-rwikistat)`));
if (app.locals.compilerUpgrade) server.on('upgrade', app.locals.compilerUpgrade);
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  server.close();
  await closeCompiler();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
module.exports = { app, server };
