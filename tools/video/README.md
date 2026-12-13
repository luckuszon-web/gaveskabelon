# Produktvideo (9:16)

Videoen er en optagelse af den rigtige check-in-side, så den altid viser produktet, som det er.
Drejebogen (`record.js`) laver en gave, scanner QR-koden, checker ind, gætter forkert, får et hint,
gætter rigtigt og viser afsløringen med billeder. Tekster og scener står i `stage.html`.

```bash
bash tools/video/forbered.sh
```
```bash
python3 -m http.server 3200
```
```bash
python3 -m http.server 3400 -d tools/video/www
```
```bash
OUT=tools/video/www node tools/video/record.js
```
Optagelsen kører i slowmotion (`S = 3` i `record.js`): timere, animationer og CSS køres tre gange
langsommere, mens skærmen optages, og billederne lægges tæt sammen bagefter. Så får videoen 60 billeder
i sekundet uden hak, også når maskinen er presset. Rulningen styres fra drejebogen i små skridt.
```bash
cd tools/video/www/frames && ffmpeg -f concat -safe 0 -i list.txt -vf "fps=60,format=yuv420p" -c:v libx264 -crf 16 ../raa.mp4
```
Til sidst speedes check-in-delen op (7 s til 29,8 s med faktor 1,5), så videoen varer cirka 35 sekunder.
Tiderne for hver scene står i `frames/marks.json`, hvis drejebogen ændres:
```bash
cd tools/video/www && ffmpeg -i raa.mp4 -filter_complex "[0:v]trim=0:7,setpts=PTS-STARTPTS[a];[0:v]trim=7:29.8,setpts=(PTS-STARTPTS)/1.5[b];[0:v]trim=29.8:44.5,setpts=PTS-STARTPTS[c];[a][b][c]concat=n=3:v=1,fps=60,format=yuv420p[v]" -map "[v]" -c:v libx264 -crf 18 -movflags +faststart produktvideo-9x16.mp4
```
