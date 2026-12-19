// A stand-in account for sample data, which has no sign-in service. It takes
// no details and contacts nothing; the real app signs in through reader.ts.

import type { Reader } from './reader';

const KEY = 'precis.sampleReader';
const SAMPLE: Reader = { uid: 'sample-reader', email: 'Sample reader', getIdToken: async () => '' };

let callback: (r: Reader | null) => void = () => {};

export function watchSampleReader(cb: (r: Reader | null) => void): () => void {
  callback = cb;
  cb(localStorage.getItem(KEY) ? SAMPLE : null);
  return () => {
    callback = () => {};
  };
}
export function signInSample() {
  localStorage.setItem(KEY, '1');
  callback(SAMPLE);
}
export function signOutSample() {
  localStorage.removeItem(KEY);
  callback(null);
}
