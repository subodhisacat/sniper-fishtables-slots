import { getApp, getApps, initializeApp } from "@firebase/app";
import { getAuth } from "@firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};

export function firebaseClientApp() {
  if (Object.values(config).some((value) => !value)) {
    throw new Error("Firebase web app settings are missing. Fill in the NEXT_PUBLIC_FIREBASE_* values in .env.local.");
  }
  return getApps().length ? getApp() : initializeApp(config);
}

export function firebaseAuth() {
  return getAuth(firebaseClientApp());
}
