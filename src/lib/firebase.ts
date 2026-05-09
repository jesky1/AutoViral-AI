import { initializeApp, getApps } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "firebase/auth";

// This file will be populated by the platform if set_up_firebase succeeds.
// If the tool is having issues, we use a placeholder to allow the app to build.
const firebaseConfig = {
  apiKey: "AI_STUDIO_PLACEHOLDER",
  authDomain: "AI_STUDIO_PLACEHOLDER",
  projectId: "AI_STUDIO_PLACEHOLDER",
  storageBucket: "AI_STUDIO_PLACEHOLDER",
  messagingSenderId: "AI_STUDIO_PLACEHOLDER",
  appId: "AI_STUDIO_PLACEHOLDER"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
};
export type { User };
