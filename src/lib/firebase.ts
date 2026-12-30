import { initializeApp, type FirebaseApp } from 'firebase/app';

/**
 * Firebase Auth project used by the control hub (email/password, Google
 * sign-in and password reset). The old push-notification project was removed
 * together with the placeholder FCM banner and its non-existent backend.
 */
const authConfig = {
  apiKey: 'AIzaSyDl0Jpx9Sw3ejRNBQxwQtw3BYnkUdt55kY',
  authDomain: 'antheros-website.firebaseapp.com',
  projectId: 'antheros-website',
  storageBucket: 'antheros-website.firebasestorage.app',
  messagingSenderId: '73258036022',
  appId: '1:73258036022:web:9a77faf2fce29147006197',
  measurementId: 'G-1FNZS2NM6C',
};

let authApp: FirebaseApp | undefined;

export function getAuthApp(): FirebaseApp {
  authApp ??= initializeApp(authConfig, 'antheros-auth');
  return authApp;
}

/** Contact address, obfuscated exactly like the original contact page. */
export function decodedContactEmail(): string {
  return atob('Y29udGFjdC5hbmFnaGJhcm53YWxAZ21haWwuY29t');
}

export const ISO_SHA256 =
  '8cb39735e7d7888068e1cb4cda74321d534bb80f816178bb9a2451e9d1ba779f';

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function hasFinePointer(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: fine)').matches
  );
}
