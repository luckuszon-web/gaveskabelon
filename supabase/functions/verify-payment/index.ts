// POST { session_id, gift_hash, image_ids? }
// Spørger Stripe, om Checkout-sessionen er betalt og hører til gaveproduktet: enten et godkendt
// betalingslink (gamle køb) eller en session fra create-checkout-session (metadata.product).
// Er den det, registreres gavens hash, så check-in-siden godtager gaven, og gavens billeder
// knyttes til betalingen, så de ikke bliver ryddet op.
//
// Hemmeligheder (Supabase > Edge Functions > Secrets):
//   STRIPE_SECRET_KEY      begrænset nøgle med læseadgang til Checkout Sessions (rk_test_/rk_live_) eller sk_
//   STRIPE_PAYMENT_LINKS   valgfri, kommasepareret liste over godkendte betalingslinks, fx "plink_123,plink_456"
//   MAX_GIFTS_PER_PAYMENT  valgfri, standard 3 (så kunden kan rette og lave gaven igen)
import { cors, db, json, HASH_RE, SESSION_RE, IMAGE_ID_RE } from "../_shared/http.ts";

const STRIPE_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const LINKS = (Deno.env.get("STRIPE_PAYMENT_LINKS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const MAX = Number(Deno.env.get("MAX_GIFTS_PER_PAYMENT") ?? "3");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
  if (req.method !== "POST") return json(req, { ok: false, reason: "method" }, 405);
  if (!STRIPE_KEY) return json(req, { ok: false, reason: "not_configured" }, 500);

  let body: { session_id?: string; gift_hash?: string; image_ids?: unknown };
  try { body = await req.json(); } catch { return json(req, { ok: false, reason: "bad_json" }, 400); }
  const sessionId = String(body.session_id ?? "");
  const giftHash = String(body.gift_hash ?? "").toLowerCase();
  if (!SESSION_RE.test(sessionId) || !HASH_RE.test(giftHash)) return json(req, { ok: false, reason: "bad_input" }, 400);
  const imageIds = (Array.isArray(body.image_ids) ? body.image_ids : []).map(String).filter((i) => IMAGE_ID_RE.test(i)).slice(0, 12);
  // Knyt billederne til betalingen (kun billeder, der ikke allerede er knyttet til en anden).
  const keepImages = async () => {
    if (!imageIds.length) return;
    await db(`gift_images?id=in.(${imageIds.join(",")})&session_id=is.null`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ session_id: sessionId }) });
  };

  // Samme gave registreret før: svar ja med det samme (genindlæsning, nyt forsøg efter netværksfejl).
  const existing = await db(`gifts?gift_hash=eq.${giftHash}&select=session_id`);
  if (!existing.ok) return json(req, { ok: false, reason: "db_error" }, 502);
  const rows = await existing.json();
  if (rows.length) {
    if (rows[0].session_id !== sessionId) return json(req, { ok: false, reason: "hash_taken" }, 409);
    await keepImages();
    return json(req, { ok: true });
  }

  // Hent sessionen frisk fra Stripe. Stol aldrig på noget fra browseren.
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
    headers: { Authorization: `Bearer ${STRIPE_KEY}` },
  });
  if (res.status === 404) return json(req, { ok: false, reason: "unknown_session" }, 404);
  if (!res.ok) return json(req, { ok: false, reason: "stripe_error" }, 502);
  const s = await res.json();

  const ours = LINKS.includes(s.payment_link) || s.metadata?.product === "hemmelig-afgang";
  if (!ours) return json(req, { ok: false, reason: "wrong_product" }, 403);
  if (s.status !== "complete" || s.payment_status !== "paid") return json(req, { ok: false, reason: "not_paid" }, 402);

  // Højst MAX gaver pr. betaling, så ét kvitteringslink ikke kan deles ud til mange.
  const count = await db(`gifts?session_id=eq.${sessionId}&select=gift_hash`, { headers: { Prefer: "count=exact", Range: "0-0" } });
  const total = Number((count.headers.get("content-range") ?? "*/0").split("/")[1] || 0);
  if (total >= MAX) return json(req, { ok: false, reason: "limit_reached" }, 429);

  const ins = await db("gifts", {
    method: "POST",
    headers: { Prefer: "return=minimal,resolution=ignore-duplicates" },
    body: JSON.stringify({ gift_hash: giftHash, session_id: sessionId, livemode: !!s.livemode, amount_total: s.amount_total ?? 0, currency: s.currency ?? "" }),
  });
  if (!ins.ok) return json(req, { ok: false, reason: "db_error" }, 502);
  await keepImages();
  return json(req, { ok: true });
});
