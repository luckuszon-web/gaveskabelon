// Ret her. Alt andet virker af sig selv.
export const CONFIG = {
  brand: "Hemmelig Afgang",
  priceKr: 149,
  // Stripe Payment Link, fx "https://buy.stripe.com/xxxx".
  // Sæt "After payment" i Stripe til at sende kunden videre til:
  //   https://luckuszon-web.github.io/gaveskabelon/gave.html?betalt={CHECKOUT_SESSION_ID}
  // Tom = testtilstand, hvor betaling springes over.
  paymentLink: "https://buy.stripe.com/test_5kQeVcae4eSq6Vjf4j7bW04", // TESTlink (Nexter sandbox). Skift til live-link, når der sælges.
  // true = betaling springes over, mens siden bygges færdig. Sæt til false, når du sælger.
  skipPayment: true,
  // true = testtilstand: alle felter i formularen kan springes over (tomme felter fyldes med eksempler),
  // og check-in får en "Spring over"-knap ved login og sikkerhedsspørgsmål. Sæt til false, når du sælger.
  testMode: true,
  // Supabase Edge Functions: verify-payment (efter betaling) og check-gift (ved check-in).
  // Bruges kun, når skipPayment er false.
  supabaseFunctions: "https://kybinczdnogiixenihkk.supabase.co/functions/v1",
};
