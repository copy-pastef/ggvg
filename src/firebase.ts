import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";

export const firebaseConfig = {
  apiKey: "AIzaSyAzbaQ5wzNyLn0361GgWrgh8VRcr1d4Na4",
  authDomain: "syncroom-15aa9.firebaseapp.com",
  projectId: "syncroom-15aa9",
  storageBucket: "syncroom-15aa9.firebasestorage.app",
  messagingSenderId: "313805351472",
  appId: "1:313805351472:web:879f4ff5fdf7e80fd59bf5",
  measurementId: "G-0P0ZPQWX9E"
};

// Initialize Firebase App
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);
export const auth = getAuth(app);

// Automatically sign in anonymously to satisfy Firestore rules
export async function ensureFirebaseAuth(): Promise<boolean> {
  try {
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }
    return true;
  } catch (err) {
    console.warn("Firebase Anonymous Auth not available or pending:", err);
    return false;
  }
}

// Trigger anonymous auth initialization immediately
ensureFirebaseAuth();

// Initialize Firebase Analytics conditionally
export let analytics: any = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  }).catch(() => {
    // Analytics not supported in non-browser or restricted context
  });
}

