// Hermes, React Native's JS engine, has no Intl.RelativeTimeFormat, so the words are spelled out
// here. They match what the web app gets from Intl in Indonesian.
const UNITS: [string, number][] = [
  ['tahun', 31_536_000], ['bulan', 2_592_000], ['minggu', 604_800], ['hari', 86_400], ['jam', 3_600], ['menit', 60],
];
const ONE_AGO: Record<string, string> = { tahun: 'tahun lalu', bulan: 'bulan lalu', minggu: 'minggu lalu', hari: 'kemarin' };

/** "3 menit yang lalu", "kemarin", ... */
export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = (now - new Date(iso).getTime()) / 1000;
  for (const [unit, size] of UNITS) {
    if (seconds < size) continue;
    const count = Math.round(seconds / size);
    if (count === 1 && ONE_AGO[unit]) return ONE_AGO[unit];
    if (count === 2 && unit === 'hari') return 'kemarin dulu';
    return `${count} ${unit} yang lalu`;
  }
  return 'baru saja';
}
