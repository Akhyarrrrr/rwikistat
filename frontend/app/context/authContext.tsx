"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { onIdTokenChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { auth } from '../firebaseConfig';
import { apiFetch } from '@/lib/api';
import config from '@/config';

interface Profile { uid: string; displayName: string; email: string; photoURL: string; role: string; nim?: string; verified?: boolean; score?: number }
interface AuthContextType {
  user: User | null; profile: Profile | null; loading: boolean; error: string; isAdmin: boolean;
  googleSignIn: () => Promise<void>;
  emailSignIn: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);
export function AuthContextProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const activeUid = useRef<string | null | undefined>(undefined);
  const router = useRouter();
  useEffect(() => {
    let generation = 0;
    const unsubscribe = onIdTokenChanged(auth, async currentUser => {
      const version = ++generation;
      const uid = currentUser?.uid ?? null;
      const accountChanged = activeUid.current !== uid;
      activeUid.current = uid;
      if (accountChanged) {
        setLoading(true); setProfile(null); setIsAdmin(false);
      }
      setError('');
      if (!currentUser) { localStorage.removeItem('customToken'); setUser(null); }
      try {
        if (currentUser) {
          const [response, token] = await Promise.all([
            apiFetch(`${config.API_URL}/api/auth/me`, { method: 'POST' }), currentUser.getIdTokenResult(),
          ]);
          const data: Profile = await response.json();
          if (version === generation) {
            localStorage.setItem('customToken', token.token);
            setUser(currentUser); setProfile(data); setIsAdmin(token.claims.admin === true);
          }
        }
      } catch (failure) {
        if (version === generation && accountChanged) setError(failure instanceof Error ? failure.message : 'Gagal memuat akun.');
      } finally { if (version === generation) setLoading(false); }
    });
    return () => { generation++; unsubscribe(); };
  }, []);
  const emailSignIn = async (email: string, password: string) => {
    const credentials = await signInWithEmailAndPassword(auth, email.trim(), password);
    localStorage.setItem('customToken', await credentials.user.getIdToken());
    router.replace('/compiler');
  };
  const googleSignIn = async () => { throw new Error('Masuk dengan Google belum tersedia pada versi lokal. Gunakan email dan kata sandi.'); };
  const logOut = async () => { await signOut(auth); localStorage.removeItem('customToken'); router.replace('/signin'); };
  return <AuthContext.Provider value={{ user, profile, loading, error, isAdmin, googleSignIn, emailSignIn, logOut }}>{children}</AuthContext.Provider>;
}
export function UserAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('UserAuth must be used within AuthContextProvider');
  return context;
}
