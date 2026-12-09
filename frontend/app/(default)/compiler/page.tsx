"use client";

import { useState, type FormEvent } from 'react';
import { UserAuth } from '@/app/context/authContext';
import PracticeResults from '@/components/learning/PracticeResults';
import { apiFetch } from '@/lib/api';
import { memberLearning, type PracticeResult } from '@/lib/learning';
import { useCompilerSession } from '@/lib/useCompilerSession';

export default function CompilerPage() {
  const { user } = UserAuth();
  const session = useCompilerSession(user?.uid || '');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState('string');
  const [output, setOutput] = useState('');
  const [graph, setGraph] = useState<PracticeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(event: FormEvent) {
    event.preventDefault();
    if (busy || !code.trim()) return;
    setBusy(true);
    setError('');
    let ticket: number | undefined;
    try {
      ticket = await session.begin();
      if (!session.isCurrent(ticket)) return;
      setOutput('');
      setGraph(null);
      const body = JSON.stringify({ code });
      if (mode === 'string') {
        const response = await apiFetch('/api/compiler', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
        const result = await response.text();
        if (session.isCurrent(ticket)) setOutput(result);
      } else {
        const result = await memberLearning<PracticeResult>('/api/practice/run', { method: 'POST', body: JSON.stringify({ kind: 'code', code }) });
        if (await session.accept(ticket, result.sessionId || '')) setGraph(result);
      }
    } catch (failure) {
      if (ticket === undefined || session.isCurrent(ticket)) setError(failure instanceof Error ? failure.message : 'R belum berhasil dijalankan.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="community-page">
    <h1>R Compiler</h1>
    <div className="grid gap-4 lg:grid-cols-2">
      <form onSubmit={run} className="community-stack">
        <div className="flex flex-wrap gap-3">
          <select aria-label="Jenis compiler" className="rounded-md border border-gray-300 p-2 text-[#00726B]" value={mode} onChange={event => setMode(event.target.value)} disabled={busy}>
            <option value="string">String Compiler</option>
            <option value="graph">Graph Compiler</option>
          </select>
          <button type="submit" className="community-button" disabled={busy || !code.trim()}>{busy ? 'Menjalankan…' : 'Jalankan'}</button>
        </div>
        <label htmlFor="r-code">Kode R</label>
        <textarea id="r-code" className="min-h-[420px] w-full rounded-md border border-gray-300 p-4 font-mono" spellCheck={false} maxLength={100000} value={code} onChange={event => setCode(event.target.value)} disabled={busy}/>
      </form>
        <div className="community-stack" aria-label="Hasil R">
          <h2>Output</h2>
          {error && <p className="community-alert" role="alert">{error}</p>}
          {graph ? <PracticeResults key={graph.sessionId || graph.code} result={graph} title="Hasil R"/> : <pre className="community-code min-h-[420px]" aria-live="polite">{output}</pre>}
        </div>
      </div>
  </section>;
}
