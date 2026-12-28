import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-4 p-6 text-center">
      <p className="font-mono text-5xl font-bold text-teal">404</p>
      <h1 className="text-xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="text-muted">Alamatnya mungkin salah ketik atau halamannya sudah dipindah.</p>
      <Link href="/" className="btn-primary justify-self-center">Kembali ke awal</Link>
    </main>
  );
}
