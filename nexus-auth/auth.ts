import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { hash, verify } from "@node-rs/argon2";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { allow, ip } from "@/lib/security";

const WEEK = 7 * 24 * 60 * 60;
const dummy = hash("timing-equaliser-password");

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: WEEK },
  pages: { signIn: "/login" },
  providers: [Credentials({
    credentials: { identifier: {}, password: {} },
    async authorize(c) {
      const id = String(c?.identifier ?? "").trim().toLowerCase();
      const pw = String(c?.password ?? "");
      const from = await ip();
      if (!id || pw.length > 128 || !(await allow(`login-ip:${from}`, 30)) || !(await allow(`login:${from}:${id}`, 5))) return null;
      const user = await db.user.findFirst({ where: { OR: [{ email: id }, { username: id }] } });
      const ok = await verify(user?.passwordHash ?? (await dummy), pw);
      if (!user || !ok) return null;
      const s = await db.session.create({ data: { userId: user.id, expiresAt: new Date(Date.now() + WEEK * 1000) } });
      return { id: user.id, sid: s.id };
    },
  })],
  callbacks: {
    jwt({ token, user }) { if (user) token.sid = (user as { sid: string }).sid; return token; },
    session({ session, token }) { return Object.assign(session, { sid: token.sid as string }); },
  },
});

/** Every protected page and action calls this: the session row must still exist. */
export async function requireUser() {
  const sid = ((await auth()) as { sid?: string } | null)?.sid;
  const s = sid ? await db.session.findFirst({
    where: { id: sid, expiresAt: { gt: new Date() } },
    select: { id: true, user: { select: { id: true, username: true, email: true } } },
  }) : null;
  if (!s) redirect("/login");
  return { ...s.user, sid: s.id };
}
