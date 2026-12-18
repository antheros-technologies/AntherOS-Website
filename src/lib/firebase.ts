import { initializeApp, type FirebaseApp } from 'firebase/app';

/**
 * Two Firebase projects exist in the original site and are preserved as-is:
 * - Auth (login.html): antheros-website — email/password + Google sign-in.
 * - Messaging (index.html): anther-website — FCM push notifications.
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

const messagingConfig = {
  apiKey: 'AIzaSyDLVC8hrEetd8ww2YvD7_A-4pHfcHO6i38',
  authDomain: 'anther-website.firebaseapp.com',
  projectId: 'anther-website',
  storageBucket: 'anther-website.firebasestorage.app',
  messagingSenderId: '43177825449',
  appId: '1:43177825449:web:6683453fba0359de4585b8',
};

let authApp: FirebaseApp | undefined;
let messagingApp: FirebaseApp | undefined;

export function getAuthApp(): FirebaseApp {
  authApp ??= initializeApp(authConfig, 'antheros-auth');
  return authApp;
}

export function getMessagingApp(): FirebaseApp {
  messagingApp ??= initializeApp(messagingConfig, 'antheros-messaging');
  return messagingApp;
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
