import { NextRequest, NextResponse } from "next/server";
import { adminAuth, db } from "@/lib/firebase";

// Bootstrap only the first admin account. Regular sign-in is handled by Firebase Auth in the browser.
export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || email !== process.env.ADMIN_EMAIL || password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: "Admin bootstrap credentials do not match." }, { status: 401 });
    }
    const auth = adminAuth();
    let user;
    try { user = await auth.getUserByEmail(email); }
    catch (error) {
      if ((error as { code?: string }).code !== "auth/user-not-found") throw error;
      user = await auth.createUser({ email, password, displayName: "Admin", emailVerified: false });
    }
    const ref = db().collection("users").doc(user.uid); const profile = await ref.get();
    if (profile.exists && profile.data()?.role !== "admin") return NextResponse.json({ error: "This email already belongs to a non-admin account." }, { status: 409 });
    await ref.set({ email, username: profile.data()?.username || "admin", role: "admin", status: "active", createdAt: profile.data()?.createdAt || new Date().toISOString() }, { merge: true });
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Admin setup failed." }, { status: 500 }); }
}
