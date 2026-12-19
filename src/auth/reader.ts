// Reader sign-in for quizzes, through Firebase Authentication: Google, or
// email + password. A separate Firebase app from the admin panel's, so the
// two sign-ins don't share a session.

import { initializeApp } from '@firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type Auth,
  type User,
} from '@firebase/auth';
import { firebaseConfig } from './config';

let auth: Auth | null = null;
function getReaderAuth(): Auth {
  auth ??= getAuth(initializeApp(firebaseConfig, 'precis-reader'));
  return auth;
}

export function watchReader(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(getReaderAuth(), callback);
}

/** The signed-in reader's ID token, or null when signed out. */
export async function readerToken(): Promise<string | null> {
  const a = getReaderAuth();
  await a.authStateReady();
  return a.currentUser ? a.currentUser.getIdToken() : null;
}

export async function signInWithGoogle(): Promise<void> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(getReaderAuth(), provider);
}

export async function signUpWithEmail(name: string, email: string, password: string): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(getReaderAuth(), email, password);
  if (name) {
    await updateProfile(user, { displayName: name });
    await user.getIdToken(true); // so the backend sees the name
  }
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(getReaderAuth(), email, password);
}

export function resetPassword(email: string): Promise<void> {
  return sendPasswordResetEmail(getReaderAuth(), email);
}

export function signOut(): Promise<void> {
  return firebaseSignOut(getReaderAuth());
}

/** Firebase's error codes, in words a reader can act on. */
export function authErrorMessage(err: unknown): string | null {
  const code = String((err as { code?: string })?.code ?? '');
  if (code.includes('popup-closed') || code.includes('cancelled-popup')) return null;
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'That email and password don’t match an account.',
    'auth/wrong-password': 'That email and password don’t match an account.',
    'auth/user-not-found': 'That email and password don’t match an account.',
    'auth/email-already-in-use': 'An account with this email already exists. Sign in instead.',
    'auth/weak-password': 'Use a password of at least 6 characters.',
    'auth/invalid-email': 'That doesn’t look like an email address.',
    'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
    'auth/network-request-failed': 'Couldn’t reach the sign-in service. Check your connection.',
  };
  return messages[code] ?? (err instanceof Error ? err.message : String(err));
}

/** What the app needs to know of a signed-in reader. */
export type Reader = Pick<User, 'uid' | 'email' | 'getIdToken'>;
