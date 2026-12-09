"use client";

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { UserAuth } from '@/app/context/authContext';
import { memberLearning, mediaUrl, type PracticeResult } from '@/lib/learning';

function SavePlot({ sessionId, index }: { sessionId: string; index: number }) {
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !name.trim()) return;
    setBusy(true); setStatus('');
    try {
      await memberLearning('/api/history', { method: 'POST', body: JSON.stringify({ sessionId, fileName: name.trim(), plotIndex: index }) });
      setStatus('Grafik tersimpan.'); setSaved(true);
    } catch (failure) { setStatus(failure instanceof Error ? failure.message : 'Grafik belum tersimpan. Coba lagi.'); }
    finally { setBusy(false); }
  };
  return <form onSubmit={save} className="learning-save-plot"><label htmlFor={`plot-name-${index}`}>Nama grafik {index + 1}</label><div><input id={`plot-name-${index}`} maxLength={100} required value={name} disabled={busy || saved} onChange={event => setName(event.target.value)} placeholder="Misalnya, sebaran nilai kelas" /><button className="learning-button learning-button-secondary" disabled={busy || saved || !name.trim()}>{busy ? 'Menyimpan…' : saved ? 'Tersimpan' : 'Simpan grafik'}</button></div>{status && <p role="status">{status} {saved && <Link className="learning-inline-link" href="/riwayat">Lihat riwayat</Link>}</p>}</form>;
}

export default function PracticeResults({ result, stale = false, title = 'Hasil praktik' }: { result: PracticeResult; stale?: boolean; title?: string }) {
  const { user } = UserAuth();
  return <div className="learning-results" aria-label={title}><div className="learning-results-title"><h3>{title}</h3><span role="status">{stale ? 'Input berubah. Jalankan lagi untuk memperbarui hasil.' : 'Perhitungan selesai'}</span></div>
    {(result.tables || []).map((table, index) => <div className="learning-table-scroll" key={index} tabIndex={0} role="region" aria-label={table.title}><table><caption>{table.title}</caption><thead><tr>{table.columns.map((column, columnIndex) => <th scope="col" key={columnIndex}>{column}</th>)}</tr></thead><tbody>{table.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{typeof cell === 'number' ? cell.toLocaleString('id-ID', { maximumSignificantDigits: 8 }) : cell ?? 'Tidak tersedia'}</td>)}</tr>)}</tbody></table></div>)}
    {Boolean(result.plots?.length) && <div className="learning-plots">{result.plots.map((plot, index) => <figure key={plot.url}><Image src={mediaUrl(plot.url)} alt={`Grafik R ${index + 1} dari praktik yang dijalankan`} width={960} height={600} unoptimized /><figcaption>Grafik {index + 1}</figcaption>{user && result.sessionId && <SavePlot key={`${result.sessionId}-${index}`} sessionId={result.sessionId} index={index} />}</figure>)}</div>}
    {result.interactiveUrl && <iframe className="learning-interactive" src={mediaUrl(result.interactiveUrl)} title="Hasil aplikasi R interaktif" sandbox="allow-scripts allow-forms allow-same-origin" />}
    <details className="learning-console" open={!result.tables?.length && !result.plots?.length || undefined}><summary>Konsol R</summary><pre tabIndex={0}>{result.console || 'Kode selesai tanpa keluaran teks. Gunakan print() untuk menampilkan nilai.'}</pre></details>
  </div>;
}
