'use client';

import { ExternalLink, FlaskConical } from 'lucide-react';
import { useState } from 'react';
import { shinyliveUrl } from '@/lib/shinylive';

/** The chapter's Shiny app, run in the browser by Shinylive. */
export function ShinyLab({ code, chapterNumber }: { code: string; chapterNumber: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-4">
      <p className="text-muted">
        Lab ini adalah aplikasi Shiny untuk Bab {chapterNumber}. Ubah input-nya dan lihat hasilnya berubah. Semuanya berjalan di browsermu;
        saat pertama dibuka, R dan Shiny perlu diunduh, jadi tunggu sekitar setengah menit.
      </p>
      {open ? (
        <iframe src={shinyliveUrl(code)} title={`Lab interaktif Bab ${chapterNumber}`} className="h-[75vh] min-h-[480px] w-full rounded-xl border border-line bg-white" />
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="panel grid h-64 place-content-center justify-items-center gap-3 border-dashed text-teal hover:border-teal hover:bg-mint-soft">
          <FlaskConical size={40} aria-hidden />
          <span className="text-lg font-semibold">Buka lab</span>
        </button>
      )}
      <div className="flex flex-wrap gap-3 text-sm">
        <a href={shinyliveUrl(code)} target="_blank" rel="noreferrer" className="btn-secondary"><ExternalLink size={16} aria-hidden />Buka di tab baru</a>
        <a href={shinyliveUrl(code, 'editor')} target="_blank" rel="noreferrer" className="btn-secondary"><ExternalLink size={16} aria-hidden />Lihat dan ubah kodenya</a>
      </div>
    </div>
  );
}
