// POST rå JPEG (content-type: image/jpeg), højst 1 MB. Svarer { ok, id }.
// Billedet gemmes i den offentlige bucket "gift-images" som <id>.jpg. Id'et er tilfældigt og står kun
// i den krypterede gave, så billedet ikke kan findes uden linket.
// Billeder, der ikke bliver knyttet til en betaling (verify-payment), slettes efter PENDING_DAYS dage.
import { cors, db, json, storage } from "../_shared/http.ts";

const MAX_BYTES = 1024 * 1024;
const PER_HOUR = 40;
const PENDING_DAYS = 14;

async function sha256(s: string): Promise<string> {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function newId(): string {
  const a = "abcdefghijklmnopqrstuvwxyz0123456789";
  const r = crypto.getRandomValues(new Uint8Array(16));
  return [...r].map((x) => a[x % 36]).join("");
}

// Ryd op i billeder fra formularer, der aldrig blev betalt. Kører lidt ad gangen ved hver upload.
async function cleanup() {
  const before = new Date(Date.now() - PENDING_DAYS * 864e5).toISOString();
  const r = await db(`gift_images?session_id=is.null&created_at=lt.${before}&select=id&limit=20`);
  if (!r.ok) return;
  const ids: string[] = (await r.json()).map((x: { id: string }) => x.id);
  if (!ids.length) return;
  const del = await storage("object/gift-images", { method: "DELETE", body: JSON.stringify({ prefixes: ids.map((i) => `${i}.jpg`) }) });
  if (del.ok) await db(`gift_images?id=in.(${ids.join(",")})`, { method: "DELETE" });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
  if (req.method !== "POST") return json(req, { ok: false, reason: "method" }, 405);
  if ((req.headers.get("content-type") ?? "").split(";")[0].trim() !== "image/jpeg") return json(req, { ok: false, reason: "type" }, 415);

  const buf = new Uint8Array(await req.arrayBuffer());
  if (buf.length < 100 || buf.length > MAX_BYTES) return json(req, { ok: false, reason: "size" }, 413);
  if (buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) return json(req, { ok: false, reason: "type" }, 415);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "ukendt";
  const ipHash = await sha256("gave:" + ip);
  const since = new Date(Date.now() - 3600e3).toISOString();
  const cnt = await db(`gift_images?ip_hash=eq.${ipHash}&created_at=gt.${since}&select=id`, { headers: { Prefer: "count=exact", Range: "0-0" } });
  const used = Number((cnt.headers.get("content-range") ?? "*/0").split("/")[1] || 0);
  if (used >= PER_HOUR) return json(req, { ok: false, reason: "rate" }, 429);

  const id = newId();
  const up = await storage(`object/gift-images/${id}.jpg`, {
    method: "POST", body: buf, headers: { "content-type": "image/jpeg", "cache-control": "max-age=31536000", "x-upsert": "false" },
  });
  if (!up.ok) return json(req, { ok: false, reason: "storage_error" }, 502);
  const ins = await db("gift_images", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ id, ip_hash: ipHash, bytes: buf.length }) });
  if (!ins.ok) return json(req, { ok: false, reason: "db_error" }, 502);

  try { await cleanup(); } catch { /* oprydning må aldrig stoppe en upload */ }
  return json(req, { ok: true, id });
});
