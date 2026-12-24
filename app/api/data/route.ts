import { NextRequest, NextResponse } from "next/server";
import { adminAuth, db } from "@/lib/firebase";
import { requestIdentity, canManage, deny } from "@/lib/auth";
import { encrypt, decrypt } from "@/lib/crypto";
import type { QueryDocumentSnapshot } from "firebase-admin/firestore";

export async function GET(req: NextRequest) {
  const me = await requestIdentity(req); if (!me) return deny();
  try {
    const store = db();
    const [gamesSnap, txSnap, claimSnap] = await Promise.all([
      store.collection("games").orderBy("name").get(),
      canManage(me) ? store.collection("transactions").orderBy("createdAt", "desc").limit(200).get() : store.collection("transactions").where("userId", "==", me.id).get(),
      store.collection("claims").where("userId", "==", me.id).get()
    ]);
    const games = gamesSnap.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() }));
    let users: any[] = [];
    if (canManage(me)) {
      const userQuery = await store.collection("users").orderBy("createdAt", "desc").get();
      users = userQuery.docs.map((d: QueryDocumentSnapshot) => { const u = d.data(); return { id: d.id, username: u.username, email: u.email, role: u.role, status: u.status, createdAt: u.createdAt }; });
    } else {
      const userDoc = await store.collection("users").doc(me.id).get();
      if (userDoc.exists) { const u = userDoc.data()!; users = [{ id: userDoc.id, username: u.username || me.username, email: u.email || me.email, role: u.role || me.role, status: u.status || "active", createdAt: u.createdAt }]; }
    }
    const credentialsSnap = canManage(me) ? await store.collection("credentials").get() : await store.collection("credentials").where("userId", "==", me.id).get();
    const credentials = credentialsSnap.docs.map((d: QueryDocumentSnapshot) => { const c = d.data(); return { id: d.id, userId: c.userId, gameId: c.gameId, username: c.username, password: decrypt(c.passwordEncrypted) }; });
    return NextResponse.json({ me, games, users, transactions: txSnap.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() })), claims: claimSnap.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() })), credentials });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Could not load records." }, { status: 500 }); }
}

export async function POST(req: NextRequest) {
  const me = await requestIdentity(req); if (!me) return deny();
  try {
    const body = await req.json(); const store = db();
    if (body.type === "user") {
      if (!canManage(me)) return deny("Only staff and admins can manage users.", 403);
      if (!body.username || !body.email || !body.password || !["user", "staff"].includes(body.role)) return deny("Username, email, password, and role are required.", 400);
      if (body.role === "staff" && me.role !== "admin") return deny("Only admins can create staff.", 403);
      const existing = await store.collection("users").where("username", "==", String(body.username).trim()).limit(1).get(); if (!existing.empty) return deny("That username is already taken.", 409);
      const account = await adminAuth().createUser({ email: String(body.email).trim().toLowerCase(), password: String(body.password), displayName: String(body.username).trim() });
      await store.collection("users").doc(account.uid).set({ email: account.email, username: String(body.username).trim(), role: body.role, status: "active", createdAt: new Date().toISOString() });
      return NextResponse.json({ id: account.uid });
    }
    if (body.type === "game") {
      if (me.role !== "admin") return deny("Only admins can manage games.", 403);
      if (!body.name || !body.url) return deny("Game name and link are required.", 400);
      const game = { name: String(body.name).trim(), url: String(body.url).trim(), logo: String(body.logo || ""), active: body.active !== false, updatedAt: new Date().toISOString() };
      const ref = body.id ? store.collection("games").doc(body.id) : store.collection("games").doc(); await ref.set({ ...game, ...(!body.id ? { createdAt: new Date().toISOString() } : {}) }, { merge: true }); return NextResponse.json({ id: ref.id });
    }
    if (body.type === "credential") {
      if (body.userId !== me.id && !canManage(me)) return deny("You can only edit your own game logins.", 403);
      if (!body.userId || !body.gameId || !body.username || typeof body.password !== "string") return deny("Game, username, and password are required.", 400);
      const ref = body.id ? store.collection("credentials").doc(body.id) : store.collection("credentials").doc();
      await ref.set({ userId: body.userId, gameId: body.gameId, username: body.username, passwordEncrypted: encrypt(body.password), updatedAt: new Date().toISOString() }); return NextResponse.json({ id: ref.id });
    }
    if (body.type === "transaction") {
      if (!canManage(me)) return deny("Only staff and admins can record transactions.", 403);
      if (!body.userId || !["deposit", "withdrawal"].includes(body.kind) || Number(body.amount) <= 0) return deny("Choose a user, transaction type, and positive amount.", 400);
      const ref = await store.collection("transactions").add({ userId: body.userId, kind: body.kind, amount: Number(body.amount), createdAt: new Date().toISOString(), recordedBy: me.id }); return NextResponse.json({ id: ref.id });
    }
    if (body.type === "status") {
      if (me.role !== "admin") return deny("Only admins can change account status.", 403);
      const status = body.status === "active" ? "active" : "suspended";
      await Promise.all([store.collection("users").doc(body.userId).update({ status }), adminAuth().updateUser(body.userId, { disabled: status !== "active" })]); return NextResponse.json({ ok: true });
    }
    if (body.type === "user-update") {
      if (!canManage(me)) return deny("Only staff and admins can manage users.", 403);
      if (!body.userId || !body.username || !body.email) return deny("Username and email are required.", 400);
      if (me.role === "staff" && (await store.collection("users").doc(body.userId).get()).data()?.role !== "user") return deny("Staff can only edit player accounts.", 403);
      const ref = store.collection("users").doc(body.userId); const updates: Record<string, string> = { username: String(body.username).trim(), email: String(body.email).trim().toLowerCase() };
      await adminAuth().updateUser(body.userId, { email: updates.email, displayName: updates.username, ...(body.password ? { password: String(body.password) } : {}) });
      await ref.update(updates); return NextResponse.json({ ok: true });
    }
    return deny("Unknown action.", 400);
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Could not save record." }, { status: 500 }); }
}

export async function PATCH(req: NextRequest) {
  const me = await requestIdentity(req); if (!me) return deny();
  const body = await req.json();
  if (body.type !== "claim" || !["daily", "weekly"].includes(body.period)) return deny("Invalid claim.", 400);
  try {
    const store = db(); const now = new Date(); const start = new Date(now);
    if (body.period === "daily") start.setUTCHours(0, 0, 0, 0); else { start.setDate(now.getDate() - 6); start.setUTCHours(0, 0, 0, 0); }
    const [tx, old] = await Promise.all([store.collection("transactions").where("userId", "==", me.id).get(), store.collection("claims").where("userId", "==", me.id).where("period", "==", body.period).get()]);
    const thursday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
    const isoWeek = Math.ceil((((thursday.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    const periodKey = body.period === "daily" ? now.toISOString().slice(0, 10) : `${thursday.getUTCFullYear()}-W${String(isoWeek).padStart(2, "0")}`;
    if (old.docs.some((d: QueryDocumentSnapshot) => d.data().periodKey === periodKey)) return deny("This bonus has already been claimed for this period.", 409);
    let deposits = 0, withdrawals = 0;
    for (const d of tx.docs) { const t = d.data(); if (new Date(t.createdAt) >= start && new Date(t.createdAt) <= now) t.kind === "deposit" ? deposits += Number(t.amount) : withdrawals += Number(t.amount); }
    const loss = Math.max(0, deposits - withdrawals); const amount = loss * (body.period === "daily" ? 0.05 : 0.02);
    if (!amount) return deny("There is no net loss to claim for this period.", 400);
    await store.collection("claims").add({ userId: me.id, period: body.period, periodKey, amount, loss, createdAt: now.toISOString() }); return NextResponse.json({ amount });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Could not claim bonus." }, { status: 500 }); }
}
