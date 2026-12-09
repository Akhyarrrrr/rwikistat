import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { localServiceUrl } from '../lib/local-service-url.mjs';

// A dedicated demo project and dummy public key prevent any dependency on old cloud services.
const app = getApps().length ? getApp() : initializeApp({
  apiKey: "demo-rwikistat-public-key",
  authDomain: "localhost",
  projectId: "demo-rwikistat",
  storageBucket: "demo-rwikistat.appspot.com",
});
const auth = getAuth(app);
if (!auth.emulatorConfig) {
  const host = process.env.NEXT_PUBLIC_AUTH_EMULATOR_HOST || "localhost:9099";
  connectAuthEmulator(auth, localServiceUrl(`http://${host}`), { disableWarnings: true });
}
export { app, auth };
