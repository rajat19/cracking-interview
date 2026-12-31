import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

// Kept apart from Firestore so pages that only need auth (all of them, via Navigation)
// don't download the Firestore SDK.
const firebaseConfig = {
  apiKey: 'AIzaSyC7U1Z5-wQO9gC4XLPxFD05Ro78x8r66ME',
  authDomain: 'interview-prep-rajat19.firebaseapp.com',
  projectId: 'interview-prep-rajat19',
  storageBucket: 'interview-prep-rajat19.firebasestorage.app',
  messagingSenderId: '914353254193',
  appId: '1:914353254193:web:e5fc4f1cbd1a7dfd350a10',
  measurementId: 'G-ELKGVNWZQK',
};

export const app: FirebaseApp = getApps().length ? getApps()[0]! : initializeApp(firebaseConfig);

export const auth = getAuth(app);
