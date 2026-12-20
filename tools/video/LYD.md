# Lyd til produktvideoen

Speak, musik og lydeffekter til `assets/video/produktvideo-720.mp4` (40,3 s) og annoncen på 15 s.
Tiderne passer til den nuværende optagelse. Ændres drejebogen, så tjek tiderne med et kontaktark.

## Stemme

- Dansk, varm og smilende, rolig. Lyder som en ven, der fortæller om en god idé, ikke som en reklame.
- Tempo: roligt, cirka 2,3 ord i sekundet. Små pauser, hvor der står `<break>`.
- Kvinde- eller mandestemme, 30 til 45 år. Vælg den, der lyder mest naturlig på dansk.
- Indstillinger (fx ElevenLabs): stabilitet cirka 45 %, lighed cirka 75 %, stil lav. Model med god dansk udtale.

## Manuskript med tider (40 s)

| Tid | Billede | Speak |
|---|---|---|
| 0,2 til 2,8 | Kvinden med billetten foran juletræet | En oplevelsesgave fortjener mere end en kuvert. |
| 3,2 til 6,8 | Boardingkort og pas | Et flot boardingkort og pas, klar til at printe. |
| 7,2 til 9,4 | QR-koden scannes | Én scanning, og rejsen begynder. |
| 9,8 til 12,8 | Online check-in og booking | Modtageren checker ind, som til en rigtig rejse. |
| 13,2 til 15,6 | Sikkerhedstjek | Pasnummeret står i det printede pas. |
| 16,0 til 17,8 | Pasfoto | Et smil til kameraet. |
| 18,2 til 20,8 | Vælg sæde | Et sæde lige ved siden af dig. |
| 21,2 til 25,0 | Gæt destinationen, forkert gæt, hint | Men hvor går turen hen? Først skal destinationen gættes. |
| 25,6 til 28,6 | Afsløringen: Lissabon | Lissabon! Først nu afsløres gaven. |
| 29,2 til 36,2 | Billeder, brev og pakkeliste | Med billeder af hotellet og byen, et brev fra dig og en pakkeliste. Hele oplevelsen på telefonen. |
| 37,2 til 40,0 | Slutkort | Hemmelig Afgang. Klar på ti minutter. |

## Klar til at indsætte i AI-stemmen

Hele teksten i ét stykke. Pauserne får repliken til at ramme sin scene. Prisen står med ord, så stemmen
udtaler den rigtigt.

```text
En oplevelsesgave fortjener mere end en kuvert. <break time="0.6s" />
Et flot boardingkort og pas, klar til at printe. <break time="0.5s" />
Én scanning, og rejsen begynder. <break time="0.5s" />
Modtageren checker ind, som til en rigtig rejse. <break time="0.5s" />
Pasnummeret står i det printede pas. <break time="0.4s" />
Et smil til kameraet. <break time="0.4s" />
Et sæde lige ved siden af dig. <break time="0.5s" />
Men hvor går turen hen? <break time="0.3s" /> Først skal destinationen gættes. <break time="0.7s" />
Lissabon! <break time="0.4s" /> Først nu afsløres gaven. <break time="0.6s" />
Med billeder af hotellet og byen, et brev fra dig og en pakkeliste. <break time="0.3s" />
Hele oplevelsen på telefonen. <break time="0.8s" />
Hemmelig Afgang. <break time="0.3s" /> Klar på ti minutter.
```

Kan værktøjet ikke læse `<break>`, så generér hver replik for sig, og læg dem på tiderne i tabellen.

## Musik

- Let og varm, med lidt gnist: klaver, pizzicato-strygere og klokkespil. Cirka 100 BPM.
- Ikke julesang, men gerne vintervarm, så den passer til juletræet i starten.
- Lavt under speaken (cirka -18 dB), op mellem replikkerne.
- Byg langsomt op fra 21 s (gættet), og lad den åbne sig ved 25,6 s (afsløringen).
- Rund af ved 37 s, og slut rent ved 40,3 s.

Prompt til en AI-musikgenerator:

```text
Warm, playful instrumental for a gift reveal video. Piano, pizzicato strings and glockenspiel, 100 BPM,
light winter sparkle but not a Christmas song. Gentle build from 0:21, uplifting lift at 0:25, soft
resolve and clean ending at 0:40. No vocals.
```

## Lydeffekter (lavt, under musikken)

| Tid | Effekt |
|---|---|
| 3,2 | Printer, der kører et ark ud |
| 7,4 | Kort bip, når QR-koden scannes |
| 11,0 | Blødt klik på knappen |
| 14,0 | Tastetryk, når pasnummeret skrives |
| 17,0 | Kameralukker |
| 19,6 | Klik, når sædet vælges |
| 22,6 | Lavt "forkert"-signal ved det forkerte gæt |
| 25,6 | Lys klokke og et lille sus ved afsløringen |
| 26,2 | Konfetti |
| 37,2 | Blødt "whoosh" ind i slutkortet |

## Annonce på 15 sekunder

| Tid | Billede | Speak |
|---|---|---|
| 0,2 til 2,8 | Boardingkort og pas | Pak oplevelsesgaven ind som en hemmelighed. |
| 3,2 til 5,6 | QR-koden scannes | Hun scanner, og rejsen begynder. |
| 6,0 til 7,8 | Gæt destinationen | Først skal hun gætte, |
| 8,0 til 10,4 | Afsløringen | og så: Lissabon! |
| 10,8 til 12,0 | Billeder | Billeder og brev. |
| 12,4 til 15,0 | Slutkort | Hemmelig Afgang. Hundrede og niogfyrre kroner. |

Brug "han" i stedet for "hun", hvis annoncen målrettes kvinder, der giver gaven til en mand. Kønsneutralt alternativ:
"Modtageren scanner, og rejsen begynder" og "Først skal der gættes".

## Sæt lyden på videoen

Når speak og musik er lavet som `speak.mp3` og `musik.mp3`:

```bash
ffmpeg -i assets/video/produktvideo-720.mp4 -i speak.mp3 -i musik.mp3 -filter_complex "[2:a]volume=0.25[m];[1:a][m]amix=inputs=2:duration=first[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -shortest produktvideo-med-lyd.mp4
```

Forsidens video afspilles uden lyd (browsere tillader ikke automatisk lyd). Lyden er til sociale medier og annoncer.

## TikTok (9:16, 23,2 s)

Klip `tiktok-23s.mp4` fra den rå 9:16-optagelse. Krogen kommer i første sekund, check-in og gæt er sat op i
tempo, og afsløringen ligger midt i, så folk bliver hængende:

```bash
cd tools/video/www && ffmpeg -i raa.mp4 -filter_complex "[0:v]trim=0:1.8,setpts=PTS-STARTPTS[a];[0:v]trim=3.6:5.6,setpts=PTS-STARTPTS[b];[0:v]trim=7.0:8.8,setpts=PTS-STARTPTS[c];[0:v]trim=10.0:13.6,setpts=(PTS-STARTPTS)/1.5[d];[0:v]trim=19.5:21.0,setpts=PTS-STARTPTS[e];[0:v]trim=27.0:31.8,setpts=(PTS-STARTPTS)/1.5[f];[0:v]trim=34.0:37.0,setpts=PTS-STARTPTS[g];[0:v]trim=38.0:42.0,setpts=PTS-STARTPTS[h];[0:v]trim=45.0:46.0,setpts=PTS-STARTPTS[i];[a][b][c][d][e][f][g][h][i]concat=n=9:v=1,tpad=stop_mode=clone:stop_duration=2.5,fps=60,format=yuv420p[v]" -map "[v]" -c:v libx264 -crf 19 -movflags +faststart tiktok-23s.mp4
```

**Fortællingen:** problem, så løsning. Du har brugt tid på at finde den helt rigtige oplevelse, men den ender
som et gavekort i en kuvert, der er åbnet på tre sekunder. Hemmelig Afgang gør udpakningen til en del af
oplevelsen. Slutningen siger budskabet direkte: en oplevelsesgave skal også være en oplevelse at pakke op.

Manuskriptet er skrevet til "du" og ikke som en kundehistorie ("Jeg gav min kæreste…"), fordi en opdigtet
kundeoplevelse ville være vildledende markedsføring.

| Tid | Billede | Speak |
|---|---|---|
| 0,1 til 3,6 | Kvinden med billetten, så boardingkort og pas | Gavekort i en kuvert? Åbnet på tre sekunder. |
| 3,8 til 7,9 | QR-koden scannes, online check-in | Så gør udpakningen til en del af oplevelsen. |
| 8,0 til 9,4 | Pasfoto | Check-in og pasfoto. |
| 9,6 til 12,6 | Gæt: "Paris" er forkert, hint | Og destinationen skal gættes. Paris? Forkert. |
| 12,8 til 15,5 | Afsløringen med konfetti | Lissabon! Spændingen holder helt til sidst. |
| 15,8 til 19,6 | Hotel og by | En oplevelsesgave skal også være en oplevelse at pakke op. |
| 19,9 til 22,9 | Slutkort | Hemmelig Afgang. Link i bio. |

Klar til AI-stemmen (stil: varm og smilende, lidt hemmelighedsfuld, en anelse hurtigere end normalt; første
replik med et lille skævt smil i stemmen):

```text
Gavekort i en kuvert? <break time="0.3s" /> Åbnet på tre sekunder. <break time="0.4s" />
Så gør udpakningen til en del af oplevelsen. <break time="0.2s" />
Check-in og pasfoto. <break time="0.3s" />
Og destinationen skal gættes. <break time="0.4s" /> Paris? <break time="0.3s" /> Forkert. <break time="0.4s" />
Lissabon! <break time="0.5s" /> Spændingen holder helt til sidst. <break time="0.4s" />
En oplevelsesgave skal også være en oplevelse at pakke op. <break time="0.5s" />
Hemmelig Afgang. <break time="0.3s" /> Link i bio.
```

**Tekst på skærmen** (TikToks tekstværktøj, øverst de første 2 sekunder):
`Oplevelsesgaven fortjener mere end en kuvert ✉️`

**Tre kroge at A/B-teste** (erstat første replik, samme længde):
1. Gavekort i en kuvert? Åbnet på tre sekunder.
2. Du fandt den perfekte oplevelse. Og så en kuvert?
3. Spændingen er væk, før den er begyndt. Medmindre…

**Lyd:** speak øverst. Brug en populær TikTok-lyd lavt under (10 til 15 %), eller musikprompten ovenfor med
et tydeligt løft præcis ved 12,8 s, hvor Lissabon afsløres. Effekter: en kuvert, der rives op, ved 0,3 s,
scannerbip ved 4,0 s, "forkert"-lyd ved 10,8 s, klokke og konfetti ved 12,8 s.

**Billedtekst til opslaget:**
```text
Du har brugt tid på at finde den helt rigtige oplevelse. Så skal den ikke ende som et gavekort i en kuvert, der er åbnet på tre sekunder ✉️ Print boardingkort og pas, og lad dem checke ind og gætte, før gaven afsløres ✈️ Klar på 10 minutter.
#gaveidé #julegave #oplevelsesgave #rejsegave #overraskelse #kærestegave #fyp
```

Husk at sætte linket til https://nexter.dk/hemmelig-afgang/ i profilens bio, før videoen lægges op.
