// POST {} -> { client_secret }
// Opretter en Stripe Checkout Session til den indlejrede betalingsformular (ui_mode "form") på lav.html.
// Efter betaling sender Stripe kunden til gave.html?betalt=<session>, hvor verify-payment tjekker sessionen.
//
// Hemmeligheder (Supabase > Edge Functions > Secrets):
//   STRIPE_SECRET_KEY  nøgle med skriveadgang til Checkout Sessions (sk_ eller rk_ med Checkout Sessions: write)
//   STRIPE_PRODUCT_ID  produktet, fx prod_123. Beløbet sættes her (PRICE_ORE). Går forud for STRIPE_PRICE_ID.
//   STRIPE_PRICE_ID    alternativ: en fast pris, fx price_123 (149 kr.)
//   RETURN_URL         valgfri, standard https://nexter.dk/hemmelig-afgang/gave.html?betalt={CHECKOUT_SESSION_ID}
import { cors, json } from "../_shared/http.ts";

const STRIPE_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const PRICE = Deno.env.get("STRIPE_PRICE_ID") ?? "";
const PRODUCT_ID = Deno.env.get("STRIPE_PRODUCT_ID") ?? "";
const PRICE_ORE = "14900"; // 149 kr. Skal passe med priceKr i assets/config.js.
const RETURN_URL = Deno.env.get("RETURN_URL") ?? "https://nexter.dk/hemmelig-afgang/gave.html?betalt={CHECKOUT_SESSION_ID}";
// verify-payment godkender sessioner med denne markering (ud over de gamle betalingslinks).
const PRODUCT = "hemmelig-afgang";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "method" }, 405);
  if (!STRIPE_KEY || !(PRICE || PRODUCT_ID)) return json(req, { error: "not_configured" }, 500);

  const p = new URLSearchParams({
    ui_mode: "form",
    mode: "payment",
    return_url: RETURN_URL,
    billing_address_collection: "auto",
    "phone_number_collection[enabled]": "false",
    "automatic_tax[enabled]": "false",
    submit_type: "auto",
    "name_collection[individual][enabled]": "true",
    "name_collection[individual][optional]": "true",
    integration_identifier: "custom_embedded_web_0002",
    "line_items[0][quantity]": "1",
    "metadata[product]": PRODUCT,
  });
  if (PRODUCT_ID) {
    p.set("line_items[0][price_data][currency]", "dkk");
    p.set("line_items[0][price_data][product]", PRODUCT_ID);
    p.set("line_items[0][price_data][unit_amount]", PRICE_ORE);
  } else p.set("line_items[0][price]", PRICE);
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${STRIPE_KEY}`, "Stripe-Version": "2026-03-25.dahlia", "Content-Type": "application/x-www-form-urlencoded" },
    body: p,
  });
  const s = await res.json();
  if (!res.ok) {
    console.error("Stripe:", s?.error?.message);
    return json(req, { error: "stripe_error" }, 502);
  }
  return json(req, { client_secret: s.client_secret });
});
