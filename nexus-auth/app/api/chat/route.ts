import { z } from "zod";
import { apiUser, denied } from "@/lib/api";
import { allow } from "@/lib/security";

const body = z.object({
  turns: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(100_000) })).min(1).max(20),
  images: z.array(z.object({ media_type: z.enum(["image/png", "image/jpeg", "image/webp", "image/gif"]), data: z.string().max(4_100_000) })).max(3),
});

export async function POST(req: Request) {
  const userId = await apiUser(req);
  if (!userId) return denied();
  if (!(await allow(`chat:${userId}`, 40))) return new Response("Slow down", { status: 429 });
  const p = body.safeParse(await req.json());
  if (!p.success) return new Response("Bad request", { status: 400 });
  const { turns, images } = p.data;
  const messages: object[] = turns.map((t, i) => i === turns.length - 1 && images.length
    ? { role: t.role, content: [...images.map((s) => ({ type: "image", source: { type: "base64", ...s } })), { type: "text", text: t.content }] }
    : t);
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    return new Response(
      "Local demo mode: AI answers are mocked because ANTHROPIC_API_KEY is not configured. Your message was received. Add an API key to .env to enable AI-generated responses.",
      { headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST", signal: req.signal,
    headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5", max_tokens: 4096, stream: true, messages }),
  });
  if (!res.ok || !res.body) { console.error("AI error", res.status); return new Response("AI error", { status: res.status === 429 ? 429 : 502 }); }
  let buf = "";
  const text = res.body.pipeThrough(new TextDecoderStream()).pipeThrough(new TransformStream<string, string>({
    transform(chunk, out) {
      const lines = (buf + chunk).split("\n");
      buf = lines.pop()!;
      for (const l of lines) {
        if (!l.startsWith("data:")) continue;
        const e = JSON.parse(l.slice(5));
        if (e.type === "error") throw new Error("AI stream error");
        if (e.delta?.type === "text_delta") out.enqueue(e.delta.text);
      }
    },
  })).pipeThrough(new TextEncoderStream());
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
