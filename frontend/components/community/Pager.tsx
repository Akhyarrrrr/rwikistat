export default function Pager({ page, pages, onChange, busy = false }: { page: number; pages: number; onChange: (page: number) => void; busy?: boolean }) {
  if (pages < 2) return null;
  return <nav aria-label="Halaman hasil" className="community-pagination"><button className="community-button" disabled={busy || page <= 1} onClick={() => onChange(page - 1)}>Sebelumnya</button><span>Halaman {page} / {pages}</span><button className="community-button" disabled={busy || page >= pages} onClick={() => onChange(page + 1)}>Berikutnya</button></nav>;
}
