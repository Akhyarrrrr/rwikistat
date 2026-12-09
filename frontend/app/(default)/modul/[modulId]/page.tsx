"use client";
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { communityApi, errorMessage } from '@/components/community/api';
import { mediaUrl } from '@/lib/learning';
interface ArchiveModule { id: string; data: { namaModul: string; judulModul: string; pdfPath?: string; textMarkdown?: string; textData?: string; codeSampel?: string } }
export default function LegacyModule() {
  const { modulId } = useParams<{ modulId: string }>();
  const [module, setModule] = useState<ArchiveModule | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setModule(await communityApi<ArchiveModule>(`/api/modul/${encodeURIComponent(modulId)}`)); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setLoading(false); }
  }, [modulId]);
  useEffect(() => { void load(); }, [load]);
  const pdf = module?.data.pdfPath ? mediaUrl(module.data.pdfPath) : '';
  return <div className="community-page"><nav className="community-actions" aria-label="Navigasi modul"><Link className="community-link" href="/modul">Modul</Link></nav>{loading ? <p role="status">Memuat modul…</p> : error ? <div role="alert" className="community-alert"><p>{error}</p><button className="community-button" onClick={() => void load()}>Coba lagi</button></div> : module && <><header><p className="community-muted">{module.data.namaModul}</p><h1>{module.data.judulModul}</h1></header>{pdf && <section className="community-stack"><a href={pdf} target="_blank" rel="noreferrer" className="community-button">Buka / unduh PDF</a><iframe title={`PDF ${module.data.judulModul}`} className="community-module-pdf" src={pdf} /><p className="community-muted">Jika pratinjau tidak tampil pada perangkat Anda, gunakan Buka / unduh PDF.</p></section>}{(module.data.textMarkdown || module.data.textData) && <article className="community-panel community-module-content"><ReactMarkdown remarkPlugins={[remarkGfm]}>{module.data.textMarkdown || module.data.textData || ''}</ReactMarkdown></article>}{module.data.codeSampel && <section className="community-panel community-stack"><h2>Contoh kode dari modul</h2><pre className="community-code">{module.data.codeSampel}</pre><div className="community-actions"><button className="community-button" onClick={async () => { try { await navigator.clipboard.writeText(module.data.codeSampel || ''); setNotice('Kode disalin. Buka compiler dan tempel pada mode kode R.'); } catch { setNotice('Pilih lalu salin teks kode di atas, kemudian tempel pada compiler.'); } }}>Salin kode</button><Link className="community-link" href="/compiler">Coba di R Compiler</Link></div>{notice && <p role="status">{notice}</p>}</section>}</>}</div>;
}
