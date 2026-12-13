# Hemmelig Afgang

Webshop, der sælger en oplevelsesgave pakket ind som en flyrejse. Kunden udfylder en formular trin for trin, betaler 149 kr. og får automatisk:

- en printklar fil (3 × A4 liggende): pas (yder- og inderside) og boardingpas med QR-kode
- en personlig check-in-side på `/g/<id>`, hvor modtageren logger ind, består sikkerhedstjek, tager pasfoto, vælger sæde og gætter destinationen, før afsløringen vises

## Sider

| Sti | Indhold |
| --- | --- |
| `/` | Forside med idé og pris |
| `/lav` | Formular i 7 trin, med kladde i browseren og spoiler-tjek |
| `/bestilling/<id>?k=<nøgle>` | Kundens side efter betaling: printfil og check-in-link |
| `/g/<id>/print?k=<nøgle>` | Printfil (Print / gem som PDF) |
| `/g/<id>` | Modtagerens check-in |

## Sikkerhed

- Destinationen, brevet, hotel, billeder og pakkeliste krypteres i kundens browser (AES-GCM, nøgle afledt af kodeordet med PBKDF2). Serveren kender aldrig destinationen.
- Bookingnummer, pasnummer og "Hvem rejser du med?" gemmes kun som saltede SHA-256-hashes.
- Printfil og bestillingsside kræver en hemmelig nøgle, som kun kunden får.

## Opsætning

```bash
npm install
npm run dev
```

Miljøvariabler (se `.env.example`):

- `STRIPE_SECRET_KEY`: uden den kører sitet i testtilstand, hvor betaling springes over.
- `BLOB_READ_WRITE_TOKEN`: Vercel Blob til lagring af gaver. Uden den gemmes de i `.data/` lokalt.
- `NEXT_PUBLIC_SITE_URL`: sitets adresse, bruges i QR-koden.
- `PRICE_DKK_ORE`: pris i øre (standard 14900).

Navnet "Hemmelig Afgang" og prisen ændres i `lib/brand.ts`.
