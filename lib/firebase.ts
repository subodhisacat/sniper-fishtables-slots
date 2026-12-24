import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

export function adminApp() {
  if (!projectId || !clientEmail || !privateKey) throw new Error("Firebase credentials are missing. Configure the FIREBASE_* environment variables.");
  return getApps()[0] ?? initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
}
export function adminAuth() { return getAuth(adminApp()); }
export function db() { return getFirestore(adminApp(), process.env.FIREBASE_DATABASE_ID || "(default)"); }
