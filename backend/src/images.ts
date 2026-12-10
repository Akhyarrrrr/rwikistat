import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import jpeg from 'jpeg-js';
import multer from 'multer';
import { PNG } from 'pngjs';
import { env } from './env.ts';
import { HttpError } from './http.ts';

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PIXELS = 20_000_000;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const STORED_PATH = /^\/uploads\/(avatars|posts)\/[\w-]+\.(png|jpg)$/;

type Folder = 'avatars' | 'posts';

export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 3 } });

/** Accepts only images that fully decode, judged by content rather than file name or MIME type. */
export function validImage(buffer: Buffer): 'png' | 'jpg' {
  try {
    if (buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
      // Check the header before decoding, so a tiny file cannot claim a huge canvas.
      if (buffer.readUInt32BE(16) * buffer.readUInt32BE(20) > MAX_PIXELS) throw new Error('too large');
      PNG.sync.read(buffer, { checkCRC: true });
      return 'png';
    }
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      jpeg.decode(buffer, { maxResolutionInMP: MAX_PIXELS / 1e6, maxMemoryUsageInMB: 128, tolerantDecoding: false });
      return 'jpg';
    }
  } catch {
    // Falls through to the error below.
  }
  throw new HttpError(400, 'Gambar harus berupa file PNG atau JPEG yang valid (maks. 5 MB).');
}

/**
 * Validates and stores an image, returning its public path such as `/uploads/posts/<ownerId>-<uuid>.jpg`.
 * The owner prefix lets callers check whose file a stored path is before deleting it.
 */
export async function saveImage(buffer: Buffer, folder: Folder, ownerId: string): Promise<string> {
  const name = `${ownerId}-${randomUUID()}.${validImage(buffer)}`;
  await mkdir(path.join(env.uploadDir, folder), { recursive: true });
  await writeFile(path.join(env.uploadDir, folder, name), buffer);
  return `/uploads/${folder}/${name}`;
}

export async function removeImage(publicPath: string): Promise<void> {
  if (!STORED_PATH.test(publicPath)) return;
  await unlink(path.join(env.uploadDir, publicPath.slice('/uploads/'.length))).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
}
