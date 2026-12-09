const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { PNG } = require('pngjs');
function execute(mode, input) {
  return execFileSync('docker', ['run', '--rm', '-i', '--read-only', '--tmpfs', '/tmp:rw,noexec,nosuid,size=128m', '--user', '1000:1000', '--cap-drop=ALL', '--security-opt', 'no-new-privileges', '--memory', '768m', '--cpus', '1', '--pids-limit', '128', '--network', 'none', '--env', 'HOME=/tmp', 'rwikistat-r-local:dev', mode], { input, encoding: 'utf8', windowsHide: true, timeout: 30000, maxBuffer: 3 * 1024 * 1024 });
}
test('restricted runtime image executes R arithmetic without API credentials', () => {
  const output = execute('text', 'print(1 + 1); print(unname(Sys.getenv(c("GEMINI_API_KEY", "FIREBASE_AUTH_EMULATOR_HOST"))))');
  assert.match(output, /\[1\] 2/);
  assert.match(output, /\[1\] "" ""/);
});
test('restricted runtime image encodes an ordinary R plot as a complete PNG', () => {
  const output = execute('graph', 'plot(1:5, (1:5)^2)');
  const match = output.match(/RWIKISTAT_PNG:([A-Za-z0-9+/=]+)/);
  assert.ok(match, 'PNG output marker');
  const png = PNG.sync.read(Buffer.from(match[1], 'base64'));
  assert.equal(png.width, 1000);
  assert.equal(png.height, 700);
});
test('user variables named result, mode and expression retain normal R semantics', () => {
  const output = execute('text', 'result <- mean(1:5); mode <- 10; expression <- 2; print(result + mode + expression)');
  assert.match(output, /\[1\] 15/);
});
