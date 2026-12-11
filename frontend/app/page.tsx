'use client';

import type { ChapterSummary } from '@api';
import { BookOpen, FlaskConical, MessagesSquare, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { RCell } from '@/components/r-cell';
import { useApi, useMe } from '@/lib/api';

const DEMO = `# Tinggi badan 200 mahasiswa (data simulasi)
tinggi <- rnorm(200, mean = 165, sd = 8)
summary(tinggi)
hist(tinggi, col = "#38B68D", border = "white",
     main = "Sebaran tinggi badan", xlab = "Tinggi (cm)")`;

const FEATURES = [
  { icon: BookOpen, title: 'Materi per bagian', text: 'Tiap bab dipecah jadi bagian pendek dengan progres yang tersimpan. PDF asli bukunya tetap bisa dibuka.' },
  { icon: FlaskConical, title: 'Kode R yang hidup', text: 'Setiap contoh kode di buku bisa diubah dan dijalankan langsung, lengkap dengan grafiknya. Tanpa instal apa pun.' },
  { icon: Sparkles, title: 'Tutor AI', text: 'Bingung di satu bagian? Tanya tutor, dan ia tahu bab mana yang sedang kamu baca.' },
  { icon: MessagesSquare, title: 'Forum diskusi', text: 'Tanya jawab dengan teman satu kelas, per bab, lengkap dengan gambar.' },
];

export default function LandingPage() {
  const { data: me } = useMe();
  const { data: chapters } = useApi<ChapterSummary[]>('/chapters');

  return (
    <>
      <header className="mx-auto flex h-18 max-w-6xl items-center gap-3 px-4">
        <img src="/logo-horizontal.png" alt="RWikiStat" className="mr-auto h-9 w-auto" />
        {me ? (
          <Link href="/beranda" className="btn-primary">Buka RWikiStat</Link>
        ) : (
          <>
            <Link href="/masuk" className="btn-ghost">Masuk</Link>
            <Link href="/daftar" className="btn-primary">Daftar</Link>
          </>
        )}
      </header>

      <main>
        <section className="border-y border-line bg-white bg-[linear-gradient(to_right,var(--color-mint-soft)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-mint-soft)_1px,transparent_1px)] bg-[size:28px_28px]">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:py-20 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <h1 className="bg-linear-to-br from-teal to-mint bg-clip-text pb-2 text-4xl leading-tight font-bold text-transparent md:text-6xl">
                Belajar statistika, langsung praktik R.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">
                Sepuluh bab buku Prof. Hizir, dari pengenalan R sampai ANOVA. Setiap contoh kodenya bisa kamu ubah dan jalankan di browser, termasuk di HP.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={me ? '/materi' : '/daftar'} className="btn-primary px-6 py-3 text-base">Mulai belajar gratis</Link>
                {!me && <Link href="/masuk" className="btn-secondary px-6 py-3 text-base">Saya sudah punya akun</Link>}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-muted">Coba sekarang: tekan Jalankan, atau ubah angkanya dulu.</p>
              <RCell code={DEMO} label="Coba sendiri" />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-semibold md:text-3xl">Semua yang kamu butuhkan untuk satu semester</h2>
          <dl className="mt-8 grid gap-x-12 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-4 border-t border-line py-6">
                <Icon className="mt-1 shrink-0 text-teal" size={24} aria-hidden />
                <div>
                  <dt className="font-semibold">{title}</dt>
                  <dd className="mt-1 text-muted">{text}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        {chapters && (
          <section className="bg-teal text-white">
            <div className="mx-auto max-w-6xl px-4 py-16">
              <h2 className="text-2xl font-semibold md:text-3xl">Sepuluh bab, berurutan dari dasar</h2>
              <ol className="mt-8 grid gap-x-12 gap-y-1 sm:grid-cols-2">
                {chapters.map((chapter) => (
                  <li key={chapter.slug} className="flex gap-4 border-t border-white/20 py-3">
                    <span className="w-6 shrink-0 font-mono text-mint-soft/70">{chapter.number}</span>
                    <span>{chapter.title}</span>
                  </li>
                ))}
              </ol>
              <Link href={me ? '/materi' : '/daftar'} className="btn mt-10 bg-white px-6 py-3 text-base text-teal hover:bg-mint-soft">Mulai dari Bab 1</Link>
            </div>
          </section>
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">
        RWikiStat. Materi berdasarkan buku Prof. Hizir.
      </footer>
    </>
  );
}
