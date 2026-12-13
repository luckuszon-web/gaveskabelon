// POST { gift_hash } -> { valid: boolean }
// Bruges af check-in-siden. Svarer kun ja eller nej og afslører intet om betalingen.
import { cors, db, json, HASH_RE } from "../_shared/http.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
  if (req.method !== "POST") return json(req, { valid: false }, 405);
  let hash = "";
  try { hash = String((await req.json()).gift_hash ?? "").toLowerCase(); } catch { /* tomt */ }
  if (!HASH_RE.test(hash)) return json(req, { valid: false }, 400);
  const r = await db(`gifts?gift_hash=eq.${hash}&select=gift_hash`);
  if (!r.ok) return json(req, { valid: null, reason: "db_error" }, 502);
  return json(req, { valid: (await r.json()).length > 0 });
});
