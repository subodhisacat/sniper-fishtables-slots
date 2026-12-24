import { NextRequest, NextResponse } from "next/server";
import { adminAuth, db } from "@/lib/firebase";

export type Role = "admin" | "staff" | "user";
export type Identity = { id: string; username: string; email: string; role: Role };
export async function requestIdentity(req: NextRequest): Promise<Identity | null> {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;
  try {
    const decoded = await adminAuth().verifyIdToken(token);
    const profile = await db().collection("users").doc(decoded.uid).get();
    if (!profile.exists || profile.data()?.status !== "active") return null;
    const data = profile.data()!;
    return { id: decoded.uid, username: data.username || decoded.email || "player", email: decoded.email || data.email || "", role: data.role };
  } catch { return null; }
}
export function deny(message = "Not authorized", status = 401) { return NextResponse.json({ error: message }, { status }); }
export function canManage(identity: Identity) { return identity.role === "admin" || identity.role === "staff"; }
