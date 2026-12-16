import { auth, signOut } from "@/auth";
import { apiUser, denied } from "@/lib/api";
import { db } from "@/lib/db";
export async function POST(req: Request) {
  if (!(await apiUser(req))) return denied();
  const sid = ((await auth()) as { sid?: string } | null)?.sid;
  await db.session.deleteMany({ where: { id: sid } });
  await signOut({ redirect: false });
  return new Response(null, { status: 204 });
}
