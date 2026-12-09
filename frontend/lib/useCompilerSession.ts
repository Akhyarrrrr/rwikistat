"use client";
import { useEffect, useState } from 'react';
import { createCompilerSession, mountCompilerSession } from './compiler-session.mjs';
import { apiFetch } from './api';
import config from '@/config';

export function useCompilerSession(scope: string) {
  const [session] = useState(() => createCompilerSession((id: string) =>
    apiFetch(`${config.API_URL}/api/compiler/sessions/${id}`, { method: 'DELETE', keepalive: true, quietStatuses: [404, 410] })
  ));
  useEffect(() => mountCompilerSession(session, window), [session, scope]);
  return session;
}
