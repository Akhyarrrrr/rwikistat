"use client";

import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';
import { readLearningDraft, writeLearningDraft } from '@/lib/learning-input.mjs';

export default function useLearningDraft<T extends object>(key: string, initial: T, validate: (data: unknown) => data is T) {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  const touched = useRef(false);
  const latest = useRef(value);
  latest.current = value;
  const defaults = useRef({ initial, validate });
  useEffect(() => {
    let restored: unknown = null;
    try { restored = readLearningDraft(window.localStorage, key); }
    catch { setNotice('Penyimpanan perangkat tidak tersedia. Salin kode sebelum menutup halaman.'); }
    try {
      if (!touched.current && defaults.current.validate(restored)) { setValue(restored); setNotice('Draft dari perangkat ini dipulihkan.'); }
    } catch { setNotice('Draft perangkat tidak dapat dibaca. Contoh awal tetap tersedia.'); }
    setReady(true);
    const persist = () => {
      if (touched.current) try { writeLearningDraft(window.localStorage, key, latest.current); } catch { /* The visible storage notice already explains recovery. */ }
    };
    window.addEventListener('pagehide', persist);
    return () => {
      window.removeEventListener('pagehide', persist);
      persist();
    };
  }, [key]);
  useEffect(() => {
    if (!ready || !touched.current) return;
    const timeout = window.setTimeout(() => {
      try {
        if (!writeLearningDraft(window.localStorage, key, value)) setNotice('Draft belum tersimpan di perangkat. Salin kode sebelum menutup halaman.');
        else setNotice('Draft tersimpan di perangkat ini.');
      } catch { setNotice('Draft belum tersimpan di perangkat. Salin kode sebelum menutup halaman.'); }
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [key, ready, value]);
  const update = useCallback((next: SetStateAction<T>) => { touched.current = true; setValue(next); }, []);
  const reset = useCallback((next: T) => {
    touched.current = false; setValue(next); setNotice('');
    try { window.localStorage.removeItem(key); } catch { /* Saving to the server has already succeeded. */ }
  }, [key]);
  return { value, update, notice, reset };
}
