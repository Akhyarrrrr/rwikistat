import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execute = promisify(execFile);
export async function removeRuntimeContainers(owner) {
  if (!/^[a-zA-Z0-9-]+$/.test(owner)) throw new Error('Invalid runtime owner.');
  const { stdout } = await execute('docker', ['ps', '-a', '-q', '--filter', 'label=rwikistat.runtime=true', '--filter', `label=rwikistat.owner=${owner}`], { windowsHide: true, timeout: 15000 });
  const containers = stdout.trim().split(/\s+/).filter(Boolean);
  if (containers.length) await execute('docker', ['rm', '-f', ...containers], { windowsHide: true, timeout: 15000 });
}
