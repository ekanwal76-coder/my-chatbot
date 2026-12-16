"use server";
import { randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { auth, requireUser, signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { allow, email, ip, password, sha, username } from "@/lib/security";

export type State = { error?: string; ok?: string };
const s = (f: FormData, k: string) => String(f.get(k) ?? "");
const slow = { error: "Too many attempts. Try again in 15 minutes." };

export async function signup(_: State, f: FormData): Promise<State> {
  if (!(await allow(`signup:${await ip()}`, 5))) return slow;
  const u = username.safeParse(s(f, "username")), e = email.safeParse(s(f, "email")), p = password.safeParse(s(f, "password"));
  const bad = [u, e, p].find((r) => !r.success);
  if (bad || !u.success || !e.success || !p.success) return { error: bad?.error?.issues[0].message };
  if (p.data !== s(f, "confirm")) return { error: "Passwords do not match." };
  try {
    await db.user.create({ data: { username: u.data, email: e.data, passwordHash: await hash(p.data) } });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return { error: "That username or email is already in use." };
    throw err;
  }
  redirect("/login?created=1");
}
export async function login(_: State, f: FormData): Promise<State> {
  try { await signIn("credentials", { identifier: s(f, "identifier"), password: s(f, "password"), redirectTo: "/chat" }); }
  catch (e) {
    if (e instanceof AuthError) return { error: "Wrong details, or too many attempts. Check them or wait 15 minutes." };
    throw e;
  }
  return {};
}
export async function logout() {
  const sid = ((await auth()) as { sid?: string } | null)?.sid;
  if (sid) await db.session.deleteMany({ where: { id: sid } });
  await signOut({ redirectTo: "/login" });
}
export async function forgot(_: State, f: FormData): Promise<State> {
  const done = { ok: "If that email has an account, a reset link has been sent." };
  const e = email.safeParse(s(f, "email"));
  if (!e.success) return { error: "Enter a valid email." };
  if (!(await allow(`forgot-ip:${await ip()}`, 10)) || !(await allow(`forgot:${e.data}`, 3))) return done;
  const user = await db.user.findUnique({ where: { email: e.data } });
  if (!user) return done;
  const token = randomBytes(32).toString("base64url");
  await db.resetToken.create({ data: { hash: sha(token), userId: user.id, expiresAt: new Date(Date.now() + 30 * 60_000) } });
  const link = `${process.env.APP_URL}/reset?token=${token}`;
  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: e.data, subject: "Reset your Nexus AI password", text: `This link works for 30 minutes:\n${link}` }),
    });
    if (!res.ok) console.error("Reset email failed", res.status);
  } else if (process.env.NODE_ENV !== "production") console.log("DEV reset link:", link);
  return done;
}
export async function reset(_: State, f: FormData): Promise<State> {
  const p = password.safeParse(s(f, "password"));
  if (!p.success) return { error: p.error.issues[0].message };
  if (p.data !== s(f, "confirm")) return { error: "Passwords do not match." };
  const where = { hash: sha(s(f, "token")), expiresAt: { gt: new Date() } };
  const row = await db.resetToken.findFirst({ where });
  const passwordHash = await hash(p.data);
  const used = row && await db.$transaction(async (tx) => {
    if ((await tx.resetToken.deleteMany({ where })).count !== 1) return false; // single use
    await tx.user.update({ where: { id: row.userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: row.userId } });
    await tx.resetToken.deleteMany({ where: { userId: row.userId } });
    return true;
  });
  if (!used) return { error: "This link is invalid or has expired." };
  redirect("/login?reset=1");
}
export async function changePassword(_: State, f: FormData): Promise<State> {
  const me = await requireUser();
  if (!(await allow(`change:${me.id}`, 5))) return slow;
  const p = password.safeParse(s(f, "password"));
  if (!p.success) return { error: p.error.issues[0].message };
  if (p.data !== s(f, "confirm")) return { error: "Passwords do not match." };
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verify(user.passwordHash, s(f, "current")))) return { error: "Current password is wrong." };
  await db.$transaction([
    db.user.update({ where: { id: me.id }, data: { passwordHash: await hash(p.data) } }),
    db.session.deleteMany({ where: { userId: me.id } }),
    db.resetToken.deleteMany({ where: { userId: me.id } }),
  ]);
  await signOut({ redirectTo: "/login" });
  return {};
}
