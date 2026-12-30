import { getFirestore } from 'firebase/firestore';
import { app, auth } from './auth';

export { auth };
export const db = getFirestore(app);
