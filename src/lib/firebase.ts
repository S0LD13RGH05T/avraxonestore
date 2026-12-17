import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai';

const env = import.meta.env ?? ({} as Record<string, string | undefined>);
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Activate Firebase App Check when a reCAPTCHA Enterprise site key is configured
if (typeof window !== 'undefined' && env.VITE_RECAPTCHA_SITE_KEY) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    // Ignore duplicate initialization in HMR
  }
}

let cachedAI: AI | null = null;

/**
 * Lazily initializes Firebase AI Logic (Gemini Developer API backend).
 * Requires provisioning AI Logic in the Firebase project (`npx firebase-tools init ailogic`).
 */
export function getFirebaseAI(): AI | null {
  if (!isFirebaseConfigured) return null;
  if (cachedAI) return cachedAI;
  try {
    cachedAI = getAI(app, { backend: new GoogleAIBackend() });
    return cachedAI;
  } catch {
    return null;
  }
}
