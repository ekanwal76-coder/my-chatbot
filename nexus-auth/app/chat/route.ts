import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { requireUser } from "@/auth";
export async function GET() {
  await requireUser();
  const html = (await readFile(join(process.cwd(), "chat.html"), "utf8")).replace("<title>", '<script src="/bridge.js"></script>\n<title>');
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
