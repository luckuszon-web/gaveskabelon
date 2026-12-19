import "server-only";

// Stripe kaldes direkte via REST, så der ikke er brug for SDK'en.
const key = process.env.STRIPE_SECRET_KEY;
export const paymentsEnabled = !!key;
export const PRICE_ORE = Number(process.env.PRICE_DKK_ORE || 14900);

async function stripe(pathname: string, init: { method?: string; body?: URLSearchParams } = {}) {
  const res = await fetch(`https://api.stripe.com/v1/${pathname}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Stripe-Version": "2026-03-25.dahlia",
    },
    body: init.body,
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || "Stripe-fejl");
  return json;
}

export async function createCheckout(opts: {
  giftId: string;
  token: string;
  email: string;
  recipient: string;
  baseUrl: string;
}): Promise<{ id: string; clientSecret: string }> {
  const p = new URLSearchParams();
  p.set("ui_mode", "form");
  p.set("mode", "payment");
  p.set("return_url", `${opts.baseUrl}/bestilling/${opts.giftId}?k=${opts.token}&session_id={CHECKOUT_SESSION_ID}`);
  p.set("billing_address_collection", "auto");
  p.set("phone_number_collection[enabled]", "false");
  p.set("automatic_tax[enabled]", "false");
  p.set("submit_type", "auto");
  p.set("name_collection[individual][enabled]", "true");
  p.set("name_collection[individual][optional]", "true");
  p.set("integration_identifier", "custom_embedded_web_0002");
  p.set("line_items[0][quantity]", "1");
  p.set("line_items[0][price_data][currency]", "dkk");
  p.set("line_items[0][price_data][unit_amount]", String(PRICE_ORE));
  p.set("line_items[0][price_data][product_data][name]", `Oplevelsesgave som flyrejse til ${opts.recipient}`);
  p.set("line_items[0][price_data][product_data][description]", "Boardingpas, pas og personlig check-in-side");
  p.set("metadata[giftId]", opts.giftId);
  p.set("client_reference_id", opts.giftId);
  if (opts.email) p.set("customer_email", opts.email);
  const s = await stripe("checkout/sessions", { method: "POST", body: p });
  return { id: s.id, clientSecret: s.client_secret };
}

export async function isSessionPaid(sessionId: string, giftId: string): Promise<boolean> {
  const s = await stripe(`checkout/sessions/${encodeURIComponent(sessionId)}`);
  return s.payment_status === "paid" && s.metadata?.giftId === giftId;
}
