// Google sign-in for the admin panel, through Firebase Authentication. The
// backend decides who is internal (verified @apokryfon.com emails); the
// `hd` hint below only pre-selects that domain in Google's account picker.

import { initializeApp } from '@firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from '@firebase/auth';
import { firebaseConfig } from '../auth/config';

export const ADMIN_DOMAIN = (import.meta.env.VITE_ADMIN_EMAIL_DOMAIN as string | undefined) ?? 'apokryfon.com';

let auth: Auth | null = null;
function getAdminAuth(): Auth {
  auth ??= getAuth(initializeApp(firebaseConfig, 'precis-admin'));
  return auth;
}

export function watchUser(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(getAdminAuth(), callback);
}

export async function signIn(): Promise<void> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ hd: ADMIN_DOMAIN, prompt: 'select_account' });
  await signInWithPopup(getAdminAuth(), provider);
}

export function signOut(): Promise<void> {
  return firebaseSignOut(getAdminAuth());
}

export type { User };
