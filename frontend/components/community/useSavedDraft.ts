"use client";
import { useEffect, useRef, useState } from 'react';

export default function useSavedDraft<T>(key: string, empty: T) {
  const [draft, setDraft] = useState<T>(empty);
  const [loadedKey, setLoadedKey] = useState('');
  const [storageError, setStorageError] = useState('');
  const initial = useRef(empty);
  useEffect(() => {
    setLoadedKey('');
    try { const saved = localStorage.getItem(key); setDraft(saved ? { ...initial.current, ...JSON.parse(saved) } : initial.current); }
    catch { setDraft(initial.current); setStorageError('Draf tidak dapat dipulihkan pada browser ini.'); }
    setLoadedKey(key);
  }, [key]);
  useEffect(() => {
    if (loadedKey !== key) return;
    try { localStorage.setItem(key, JSON.stringify(draft)); }
    catch { setStorageError('Draf belum dapat disimpan pada browser ini. Jangan tutup halaman sebelum mengirim.'); }
  }, [draft, loadedKey, key]);
  return { draft, setDraft, ready: loadedKey === key, storageError };
}
