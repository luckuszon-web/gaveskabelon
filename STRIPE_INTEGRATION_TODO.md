# Stripe-integration: indlejret betalingsformular (Checkout, `ui_mode: "form"`)

Denne fil er det eneste sted, hvor de resterende trin står.

> **Vigtigt:** integrationen ligger i Next.js-udgaven i `server-version/`. Det var det eneste sted i repoet,
> hvor der i forvejen blev oprettet en Checkout Session. Siden, der kører på https://nexter.dk/hemmelig-afgang/,
> er den statiske udgave (roden af repoet). Den bruger stadig et Stripe Payment Link (`paymentLink` i
> `assets/config.js`) og er ikke ændret.

## Values to Replace

Der er ingen pladsholdere i selve Checkout Session-kaldet. `mode`, `return_url` og `line_items` havde rigtige
værdier i forvejen og er beholdt.

**Files containing placeholders:**
- [server-version/.env.example](server-version/.env.example)

| Field | Current Value | What to Set |
|-------|--------------|-------------|
| NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY | pk_live_... | Den offentlige nøgle fra https://dashboard.stripe.com/apikeys (pk_test_ til test, pk_live_ til salg). |
| STRIPE_SECRET_KEY | sk_live_... | Den hemmelige nøgle. Skal ligge i miljøvariabler eller en hemmelighedsboks, aldrig i koden. |

Værdier, der allerede er rigtige og blev beholdt:

| Field | Value |
|-------|-------|
| mode | payment (engangsbetaling på 149 kr.) |
| return_url | `${baseUrl}/bestilling/<id>?k=<nøgle>&session_id={CHECKOUT_SESSION_ID}` (genbrugt fra den tidligere `success_url`) |
| line_items | `price_data` i DKK, beløb fra `PRICE_DKK_ORE` (standard 14900 øre), produktnavn med modtagerens navn |

## Configured Parameters

These parameters were configured in Checkout Studio and are already set correctly.

**Files containing these parameters:**
- [server-version/lib/stripe.ts](server-version/lib/stripe.ts)

| Parameter | Value |
|-----------|-------|
| ui_mode | form |
| billing_address_collection | auto |
| phone_number_collection | { enabled: false } |
| automatic_tax | { enabled: false } |
| submit_type | auto |
| name_collection | { individual: { enabled: true, optional: true } } |
| integration_identifier | custom_embedded_web_0002 |

`payment_method_collection` ("always") er ikke sat, fordi den kun gælder abonnementer, og gaven er en engangsbetaling.

## Ændringer

| Fil | Ændring |
|-----|---------|
| [server-version/lib/stripe.ts](server-version/lib/stripe.ts) | Parametrene ovenfor. `success_url`, `cancel_url` og `locale` er fjernet. Kaldet sender `Stripe-Version: 2026-03-25.dahlia` og returnerer `client_secret`. |
| [server-version/app/api/gifts/route.ts](server-version/app/api/gifts/route.ts) | Svarer med `{ client_secret }` i stedet for at omdirigere til Stripe. |
| [server-version/app/layout.tsx](server-version/app/layout.tsx) | Indlæser Stripe.js fra `https://js.stripe.com/dahlia/stripe.js`. |
| [server-version/components/Wizard.tsx](server-version/components/Wizard.tsx) | Monterer betalingsformularen i `#checkout-form` og bekræfter betalingen ved `confirm`. |
| [server-version/.env.example](server-version/.env.example) | Ny variabel `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. |

Fjernede parametre:

| Parameter | Tidligere værdi | Hvorfor |
|-----------|-----------------|---------|
| success_url | `${baseUrl}/bestilling/<id>?k=<nøgle>&session_id={CHECKOUT_SESSION_ID}` | Hører til hostet Checkout. Værdien bruges nu som `return_url`. |
| cancel_url | `${baseUrl}/lav?annulleret=1` | Hører til hostet Checkout. Kunden bliver på formularen. |
| locale | da | Styres nu af Checkout Studio og er ikke sat dér. |

## Setup

1. **Miljøvariabler** i `server-version/.env.local` (eller hos hostingudbyderen):
   - `STRIPE_SECRET_KEY`: hemmelig nøgle (sk_test_ eller sk_live_).
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: offentlig nøgle (pk_test_ eller pk_live_). Skal høre til samme konto og tilstand som den hemmelige nøgle.
   - `NEXT_PUBLIC_SITE_URL`: sitets adresse. Den bruges i `return_url`.
   - `PRICE_DKK_ORE`: prisen i øre (standard 14900).
2. **Afhængigheder:** ingen nye. Stripe kaldes via REST, og Stripe.js hentes fra Stripe.
3. **Kør:** `cd server-version && npm install && npm run dev`.

## Sådan virker det

1. Kunden udfylder formularen i `/lav` og trykker "Betal 149 kr. og generér".
2. `POST /api/gifts` gemmer gaven og opretter en Checkout Session med `ui_mode: "form"`, og svaret er `{ client_secret }`.
3. Wizard monterer Stripes betalingsformular på siden. Når kunden bekræfter, gennemføres betalingen.
4. Stripe sender kunden til `return_url` (`/bestilling/<id>?k=…&session_id=…`). Siden tjekker med `isSessionPaid`, at sessionen er betalt og hører til gaven, og viser printfil og check-in-link.

## Test

- Brug testnøgler (pk_test_ og sk_test_).
- Testkort: `4242 4242 4242 4242`, en hvilken som helst fremtidig udløbsdato og en hvilken som helst CVC.
- 3D Secure: `4000 0025 0000 3155`. Afvist betaling: `4000 0000 0000 0002`.
- Flere kort: https://docs.stripe.com/testing

## Ikke verificeret

- Parametrene er ikke prøvet mod Stripes API. Der var ingen testnøgle til rådighed, da integrationen blev lavet.
  Opret en session i testtilstand, og tjek, at formularen vises, før den bruges.
- TypeScript-tjekket (`npx tsc --noEmit`) består.

## Næste skridt

- **Den statiske side på nexter.dk** bruger stadig Payment Link. Skal den også have den indlejrede formular, skal der
  laves en ny Supabase-funktion, der opretter sessionen. `verify-payment` skal også rettes, for i dag godkender den
  kun sessioner fra de betalingslinks, der står i `STRIPE_PAYMENT_LINKS`.
- **Ordrer:** Next.js-udgaven tjekker betalingen, når kunden lander på `return_url`. Tilføj en webhook til
  `checkout.session.completed`, hvis betalingen også skal registreres, når kunden lukker fanen før omdirigeringen.
- **Produkt:** opret evt. et fast produkt og en pris i Stripe, og brug `price` i stedet for `price_data`, så salget
  kan følges pr. produkt.

## Resources

- https://support.stripe.com
- https://docs.stripe.com/mcp
