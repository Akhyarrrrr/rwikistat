'use client';

import { LoaderCircle, Play, RotateCcw } from 'lucide-react';
import { useCallback, useState } from 'react';
import { runR, type RResult } from '@/lib/r';
import { CodeEditor } from './code-editor';

type Props = {
  code: string;
  /** Called on every edit, for callers that keep the code (the playground). */
  onCodeChange?: (code: string) => void;
  minHeight?: string;
  label?: string;
};

let rStarted = false;

/** An editable R code block that runs in the browser and shows its text output and plots. */
export function RCell({ code: initialCode, onCodeChange, minHeight, label = 'Kode R' }: Props) {
  const [code, setCode] = useState(initialCode);
  const [status, setStatus] = useState<'idle' | 'starting' | 'running'>('idle');
  const [result, setResult] = useState<RResult | null>(null);
  const [failure, setFailure] = useState('');

  const run = useCallback(async () => {
    setStatus(rStarted ? 'running' : 'starting');
    setFailure('');
    try {
      setResult(await runR(code));
      rStarted = true;
    } catch (error) {
      setResult(null);
      setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      setStatus('idle');
    }
  }, [code]);

  function edit(value: string) {
    setCode(value);
    onCodeChange?.(value);
  }

  const busy = status !== 'idle';
  return (
    <figure className="not-prose my-6 overflow-hidden rounded-xl bg-console text-console-text shadow-sm">
      <figcaption className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
        <span className="font-mono text-sm font-semibold text-mint">&gt;_ {label}</span>
        <span className="ml-auto hidden text-xs text-console-text/60 sm:inline">Ctrl + Enter untuk menjalankan</span>
        {code !== initialCode && !onCodeChange && (
          <button type="button" onClick={() => edit(initialCode)} className="rounded-md p-1.5 text-console-text/70 hover:bg-white/10 hover:text-white" title="Kembalikan kode semula">
            <RotateCcw size={16} aria-hidden />
            <span className="sr-only">Kembalikan kode semula</span>
          </button>
        )}
        <button type="button" onClick={run} disabled={busy} className="inline-flex items-center gap-1.5 rounded-md bg-mint px-3 py-1.5 text-sm font-semibold text-console hover:bg-white disabled:opacity-70">
          {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <Play size={16} aria-hidden />}
          Jalankan
        </button>
      </figcaption>
      <CodeEditor value={code} onChange={edit} onRun={run} minHeight={minHeight} label={label} />
      <div aria-live="polite">
        {status === 'starting' && <p className="border-t border-white/10 px-4 py-3 text-sm text-console-text/80">Menyiapkan R di browsermu. Pertama kali butuh beberapa detik (unduhan sekitar 20 MB, setelah itu tersimpan).</p>}
        {failure && <p className="border-t border-white/10 px-4 py-3 text-sm text-amber">R gagal dijalankan: {failure}</p>}
        {result && !busy && <Output result={result} />}
      </div>
    </figure>
  );
}

function Output({ result }: { result: RResult }) {
  if (!result.output.length && !result.plots.length) {
    return <p className="border-t border-white/10 px-4 py-3 text-sm text-console-text/60">Selesai, tanpa output.</p>;
  }
  return (
    <div className="border-t border-white/10">
      {result.output.length > 0 && (
        <pre className="max-h-96 overflow-auto px-4 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">
          {result.output.map((line, index) => (
            <span key={index} className={line.kind === 'err' ? 'text-amber' : undefined}>{line.text}{'\n'}</span>
          ))}
        </pre>
      )}
      {result.plots.map((src, index) => (
        <img key={index} src={src} alt={`Grafik ${index + 1} dari kode R`} className="mx-auto block w-full max-w-2xl bg-white" />
      ))}
    </div>
  );
}
