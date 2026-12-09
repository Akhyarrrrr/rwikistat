import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { AUTH_EMULATOR_HOST } from './lib/config';

// Local emulators only. This is a public dummy identifier, never a cloud credential.
export const app = getApps().length ? getApp() : initializeApp({
  apiKey: 'demo-rwikistat-local-only',
  authDomain: 'demo-rwikistat.firebaseapp.com',
  projectId: 'demo-rwikistat',
  appId: 'demo-rwikistat-mobile',
});
let authInstance;
try {
  authInstance = initializeAuth(app, {persistence: getReactNativePersistence(AsyncStorage)});
} catch (error) {
  if (error.code !== 'auth/already-initialized') throw error;
  authInstance = getAuth(app);
}
export const auth = authInstance;
// Persist this guard through Fast Refresh without opening a second emulator connection.
if (!globalThis.__rwikistatAuthEmulatorConnected) {
  connectAuthEmulator(auth, `http://${AUTH_EMULATOR_HOST}`, {disableWarnings: true});
  globalThis.__rwikistatAuthEmulatorConnected = true;
}
