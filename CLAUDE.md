# Hemmelig Afgang (gaveskabelon)

Statisk side, der sælger en digital gaveindpakning til oplevelsesgaver: printbar gavebillet og pas med QR-kode,
der fører til en online check-in med gåder, som afslører gaven til sidst. 149 kr. Skabeloner: fly, oplevelse, spa.
Sælges på https://nexter.dk/hemmelig-afgang/. Dette repo er kilden: `bash tools/til-nexter.sh` kopierer siden ind i
Nexter-repoet (mappen `hemmelig-afgang/`). Ret aldrig filerne direkte i Nexter. GitHub Pages serverer også branchen
`claude/lucid-mayer-i0r46m` som testudgave.

Følg også Nexters fælles erfaringer: luckuszon-web/nexter, filen `_erfaringer/ERFARINGER.md`.

## Arbejdsform (ejerens ønsker)
- Svar på dansk, kort og handlingsorienteret. Ingen bindestreg eller tankestreg mellem sætninger, brug komma.
- Byg, test og push selv. Spørg kun ved beslutninger, der reelt er ejerens (pris, jura, løfter til kunder).
- Vis resultatet med skærmbilleder (computer og mobil), før du melder færdig.
- Kopi skal være ærlig: billet og pas er pynt, ikke gyldige billetter. Lov aldrig noget, koden ikke gør.

## Opbygning
- Vanilla ES-moduler i `assets/`, ingen build. `config.js` er det eneste sted, ejeren retter
  (pris, betalingslink, testtilstand, virksomhedsoplysninger).
- Gaven ligger AES-GCM-krypteret i URL-fragmentet på `checkin.html#…`. Serveren ser kun et hash.
- Supabase-funktioner i `supabase/functions/`: `upload-image`, `verify-payment` og `check-gift`.
  CORS tillader kun https://luckuszon-web.github.io.
- Skrifttyper hostes selv i `assets/fonts/`. Ingen Google Fonts eller andre eksterne scripts (GDPR).

## Regler, der ikke må brydes
1. **Gamle gaver skal altid kunne åbnes.** De er printet. Nye felter i payloaden skal være valgfrie og
   lægges til sidst. Slet aldrig en gave i `tests/gaver.json`.
2. **Kør `python3 tools/version.py` efter hver ændring i `assets/*.js|css`.** Ellers blander browsere
   gamle og nye moduler, og siden hænger på "Genererer din gave…". CI tjekker det.
3. `checkinUrl` står printet på alle gaver og må aldrig ændres, når der er solgt gaver.
4. Commit aldrig testskærmbilleder. Gem dem i scratchpad, ikke i repoet.

## Test før push
```bash
python3 -m http.server 3200
```
```bash
BASE=http://localhost:3200 node tests/gamle-gaver.js
```
- Skal give "6 af 6 gaver kan åbnes".
- Kør også et fuldt flow (lav gave, generér, check-in) for alle 3 skabeloner, og tjek konsollen for fejl.
- Lokalt blokerer CORS `upload-image`. I Playwright: route `**/upload-image` og tilføj CORS-headers.
- `node --check` fanger ikke fejl i ES-moduler. Brug `node --input-type=module --check < fil.js`.

## Erfaringer (lær af dem)
- Skitser og abstrakte ikoner som valgmuligheder virker ikke. Vis altid ægte miniudgaver af resultatet.
- En editor skal følge trinene: vis kun de valg, der passer til det aktuelle trin og ses i forhåndsvisningen.
- Bestillingssiden skal kunne ses uden at scrolle på en computer (1440×780).
- Forsiden skal være kompakt. Ejeren foretrækker et bredt bannerkarrusel (GoDream-stil) med foto og eksempler.
- Ændrer du en fælles klasse (fx `.pv-phone`), så tjek alle steder den bruges. Det har ødelagt forsidens hero før.
- Juridisk: samtykke til straks levering før betaling (ellers 14 dages fortrydelsesret), handelsbetingelser,
  privatlivspolitik og virksomhedsoplysninger i sidefoden.

## Før første salg
- Udfyld `company` i `config.js`. Sæt `skipPayment` og `testMode` til false, og indsæt live-betalingslinket fra Stripe.
- `checkinUrl` er låst til https://nexter.dk/hemmelig-afgang/checkin.html. CORS tillader nexter.dk.
- Stripe Payment Link: sæt "After payment" til https://nexter.dk/hemmelig-afgang/gave.html?betalt={CHECKOUT_SESSION_ID}.
- Overvej Supabase Pro, så projektet ikke pauses.

## Demogaven
`checkin.html#eksempel` åbner en rigtig, krypteret gave fra `assets/demo.js` uden betalingstjek.
Billederne ligger i `assets/img/demo/` (refereres som `demo/navn.webp`). Lav gaven igen, hvis indholdet skal skiftes.
