import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { removeRuntimeContainers } from './runtime-cleanup.mjs';
test('launcher cleanup removes only containers owned by that instance', async () => {
  const owner = `cleanup-test-${process.pid}`;
  const start = (id) => execFileSync('docker', ['run', '-d', '--network', 'none', '--label', 'rwikistat.runtime=true', '--label', `rwikistat.owner=${id}`, '--entrypoint', 'Rscript', 'rwikistat-r-local:dev', '-e', 'Sys.sleep(90)'], { encoding: 'utf8', windowsHide: true }).trim();
  const first = start(owner), other = start(`${owner}-other`);
  try {
    await removeRuntimeContainers(owner);
    const remains = execFileSync('docker', ['ps', '-q', '--filter', `id=${other}`], { encoding: 'utf8', windowsHide: true }).trim();
    assert.ok(remains, 'another launcher instance must keep running');
    const removed = execFileSync('docker', ['ps', '-a', '-q', '--filter', `id=${first}`], { encoding: 'utf8', windowsHide: true }).trim();
    assert.equal(removed, '');
  } finally { execFileSync('docker', ['rm', '-f', other], { stdio: 'ignore', windowsHide: true }); }
});
