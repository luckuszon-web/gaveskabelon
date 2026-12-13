// Ret her. Alt andet virker af sig selv.
export const CONFIG = {
  brand: "Hemmelig Afgang",
  priceKr: 300,
  // Stripe Payment Link, fx "https://buy.stripe.com/xxxx".
  // Sæt "After payment" i Stripe til at sende kunden videre til:
  //   https://luckuszon-web.github.io/gaveskabelon/gave.html?betalt={CHECKOUT_SESSION_ID}
  // Tom = testtilstand, hvor betaling springes over.
  paymentLink: "",
};
