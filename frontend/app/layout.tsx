import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const poppins = localFont({
  src: [
    { path: './fonts/Poppins-Regular.ttf', weight: '400' },
    { path: './fonts/Poppins-Italic.ttf', weight: '400', style: 'italic' },
    { path: './fonts/Poppins-SemiBold.ttf', weight: '600' },
    { path: './fonts/Poppins-Bold.ttf', weight: '700' },
  ],
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  title: { default: 'RWikiStat', template: '%s | RWikiStat' },
  description: 'Belajar statistika dan R dari 10 bab buku Prof. Hizir, dengan kode R yang bisa langsung dijalankan di browser.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={poppins.variable}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
