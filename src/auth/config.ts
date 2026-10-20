// The Précis Firebase project (newsdigest-9fd33). These values identify the
// app and ship in every browser build - they aren't secrets. Access is
// enforced by the backend. VITE_FIREBASE_* env vars override them, e.g. for a
// staging project.
const env = import.meta.env;
export const firebaseConfig = {
  apiKey: (env.VITE_FIREBASE_API_KEY as string | undefined) || 'AIzaSyDtJjo8vjocn0zB68hp22WlEwBMlZBOBSY',
  authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) || 'newsdigest-9fd33.firebaseapp.com',
  projectId: (env.VITE_FIREBASE_PROJECT_ID as string | undefined) || 'newsdigest-9fd33',
  appId: (env.VITE_FIREBASE_APP_ID as string | undefined) || '1:332066900460:web:6c18abbf69e6c9435f98c9',
};
