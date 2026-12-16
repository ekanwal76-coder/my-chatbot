import { auth } from "@/auth";
import { db } from "./db";
/** Returns the signed-in user id, or null. Writes must also come from our own origin. */
export async function apiUser(req: Request) {
  if (req.method !== "GET" && req.headers.get("origin") !== new URL(process.env.APP_URL!).origin) return null;
  const sid = ((await auth()) as { sid?: string } | null)?.sid;
  if (!sid) return null;
  return (await db.session.findFirst({ where: { id: sid, expiresAt: { gt: new Date() } } }))?.userId ?? null;
}
export const denied = () => new Response("Unauthorized", { status: 401 });
