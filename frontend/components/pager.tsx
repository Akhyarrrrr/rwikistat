type Props = { page: number; totalPages: number; onPage: (page: number) => void };

export function Pager({ page, totalPages, onPage }: Props) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Halaman" className="mt-6 flex items-center justify-center gap-3">
      <button type="button" className="btn-secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
      <span className="text-sm text-muted">Halaman {page} dari {totalPages}</span>
      <button type="button" className="btn-secondary" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Berikutnya</button>
    </nav>
  );
}
