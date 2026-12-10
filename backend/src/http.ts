export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Trimmed string between `min` and `max` characters, or a 400 with an Indonesian message. */
export function text(value: unknown, label: string, max: number, min = 1): string {
  const result = typeof value === 'string' ? value.trim() : '';
  if (result.length >= min && result.length <= max) return result;
  throw new HttpError(400, min > 1 ? `${label} harus ${min}–${max} karakter.` : `${label} wajib diisi, maksimal ${max} karakter.`);
}

/** Like `text`, but empty or missing becomes null. */
export function optionalText(value: unknown, label: string, max: number): string | null {
  if (value == null || (typeof value === 'string' && !value.trim())) return null;
  return text(value, label, max);
}

export function pageParam(value: unknown): number {
  const page = Number.parseInt(String(value ?? ''), 10);
  return page > 0 ? Math.min(page, 10_000) : 1;
}

export function idParam(value: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(404, 'Data tidak ditemukan.');
  return id;
}
