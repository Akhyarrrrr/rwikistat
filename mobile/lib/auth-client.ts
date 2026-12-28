import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from './config';

/** The session cookie lives in SecureStore; `api()` sends it with every request. */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [expoClient({ scheme: 'rwikistat', storagePrefix: 'rwikistat', storage: SecureStore })],
});
