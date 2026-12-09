export function localServiceUrl(value) {
  const url = new URL(value);
  const host = url.hostname;
  const octets = host.split('.');
  const ipv4 = octets.length === 4 && octets.every(part => /^\d+$/.test(part) && Number(part) <= 255);
  const [first, second] = octets.map(Number);
  const privateIp = ipv4 && (first === 127 || first === 10 || (first === 192 && second === 168) || (first === 172 && second >= 16 && second <= 31));
  const local = host === 'localhost' || host === '[::1]' || privateIp;
  if (!local || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Versi demo hanya boleh memakai layanan lokal. Periksa konfigurasi API dan Auth emulator.');
  }
  return url.origin;
}
