# Hemmelig Afgang

Statisk hjemmeside (GitHub Pages), der sælger en oplevelsesgave pakket ind som en flyrejse.

- `index.html`: forside
- `lav.html`: formular i 7 trin
- `gave.html`: efter betaling, printfil og check-in-link
- `checkin.html`: modtagerens check-in. Hele gaven ligger krypteret i linket/QR-koden.

Betaling: indsæt et Stripe Payment Link i `assets/config.js`. Tomt = testtilstand.

`server-version/` indeholder en Next.js-version med rigtig server til senere.
