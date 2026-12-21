// Ret her. Alt andet virker af sig selv.
export const CONFIG = {
  brand: "Hemmelig Afgang",
  // Sælgeren. Vises i handelsbetingelser, privatlivspolitik og sidefoden. Skal udfyldes, før der sælges.
  company: {
    name: "LEBK HOLDING ApS",
    cvr: "46876784",       // tom = linjen skjules. Bliver du momsregistreret, så ret også "ikke momsregistreret" i handelsbetingelser.html
    address: "Strandlodsvej 29, 5. tv., 2300 København S",
    email: "kontakt@nexter.dk",
    phone: "",     // valgfri
  },
  priceKr: 39,
  // Prisen på betalingslinket i Stripe. Reserven (betalingslinket) bruges kun, når den passer med priceKr.
  paymentLinkKr: 149,
  // Stripe Payment Link, fx "https://buy.stripe.com/xxxx".
  // Sæt "After payment" i Stripe til at sende kunden videre til:
  //   https://nexter.dk/hemmelig-afgang/gave.html?betalt={CHECKOUT_SESSION_ID}
  // Tom = testtilstand, hvor betaling springes over.
  paymentLink: "https://buy.stripe.com/dRm5kCfxCan34NBgpy7ok00", // LIVE, plink_1UognHAVSejpVzB5JlC556tK (reserve, hvis formularen fejler)
  // Offentlig Stripe-nøgle (pk_test_... eller pk_live_...). Udfyldt = betalingen sker i en formular på siden
  // (Supabase-funktionen create-checkout-session). Tom = kunden sendes til paymentLink ovenfor.
  stripePublishableKey: "pk_live_51Um8VQAVSejpVzB57uES1oFQ0AB35xvv12NDQQNm5oeExsUXO2xssb2XzQw03oTyEsvC9KZ9vtZ8M4zLvclg0t1L00yl4txJio", // LIVE, konto Um8VQ…
  // true = betaling springes over, mens siden bygges færdig. Sæt til false, når du sælger.
  skipPayment: false,
  // true = testtilstand: alle felter i formularen kan springes over (tomme felter fyldes med eksempler),
  // og check-in får en "Spring over"-knap ved login og sikkerhedsspørgsmål. Sæt til false, når du sælger.
  testMode: false,
  // Den faste adresse, QR-koden peger på. Den står printet på alle gaver og må derfor ALDRIG ændres,
  // når der er solgt gaver. Brug helst jeres eget domæne (fx https://gave.nexter.dk/checkin.html),
  // så siden kan flyttes til en anden udbyder uden at gamle QR-koder holder op med at virke.
  // Tom = samme mappe som formularen.
  checkinUrl: "https://nexter.dk/hemmelig-afgang/checkin.html",
  // Supabase Edge Functions: verify-payment (efter betaling) og check-gift (ved check-in).
  // Bruges kun, når skipPayment er false.
  supabaseFunctions: "https://kybinczdnogiixenihkk.supabase.co/functions/v1",
  // Hvor uploadede billeder hentes fra. Gaven gemmer kun billedets id, så billederne kan flyttes
  // til en anden lagring senere ved at ændre denne adresse. Ændres den, skal billederne flyttes med.
  imageBase: "https://kybinczdnogiixenihkk.supabase.co/storage/v1/object/public/gift-images",
};
