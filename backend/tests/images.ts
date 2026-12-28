import { existsSync } from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { env } from '../src/env.ts';

export const pngBytes = PNG.sync.write(new PNG({ width: 2, height: 2 }));

export function imageForm(fields: Record<string, string>, fileField: string, files: { bytes: Buffer; name: string }[]) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  for (const file of files) form.append(fileField, new Blob([new Uint8Array(file.bytes)]), file.name);
  return form;
}

/** Whether an `/uploads/...` path exists on disk. */
export function uploadExists(publicPath: string): boolean {
  return existsSync(path.join(env.uploadDir, publicPath.slice('/uploads/'.length)));
}
