/**
 * `ke` comes from the URL, so follow it only within this site. Compare parsed URLs, not strings:
 * `/\evil.com` resolves to another origin, and `/.//evil.com` normalises to the path `//evil.com`.
 */
export function sameOriginPath(value: string | null, origin: string): string | null {
  if (!value) return null;
  const url = new URL(value, origin);
  if (url.origin !== origin || url.pathname.startsWith('//')) return null;
  return url.pathname + url.search + url.hash;
}
