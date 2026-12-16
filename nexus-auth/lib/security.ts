import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "./db";

export const password = z.string().min(10, "Use at least 10 characters.").max(128);
export const email = z.string().trim().toLowerCase().email("Enter a valid email.").max(254);
export const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/, "Username: 3-24 letters, numbers or _.");
export const sha = (v: string) => createHash("sha256").update(v).digest("hex");

/** Fixed-window limiter. Returns false when over the limit. */
export async function allow(key: string, max: number) {
  const next = new Date(Date.now() + 15 * 60_000), now = new Date();
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key","count","resetAt") VALUES (${sha(key)}, 1, ${next})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN ${next} ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  return rows[0].count <= max;
}
// Trust x-forwarded-for only behind a proxy that overwrites it (Vercel does).
export const ip = async () => (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
