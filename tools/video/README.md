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
```bash
cd tools/video/www/frames && ffmpeg -f concat -safe 0 -i list.txt -vf "fps=30,format=yuv420p" -c:v libx264 -crf 18 -movflags +faststart ../raa.mp4
```
Til sidst speedes check-in-delen op (7,2 s til 27,6 s med faktor 1,35), så videoen varer cirka 32 sekunder:
```bash
cd tools/video/www && ffmpeg -i raa.mp4 -filter_complex "[0:v]trim=0:7.2,setpts=PTS-STARTPTS[a];[0:v]trim=7.2:27.6,setpts=(PTS-STARTPTS)/1.35[b];[0:v]trim=27.6,setpts=PTS-STARTPTS[c];[a][b][c]concat=n=3:v=1:a=0,fps=30,format=yuv420p[v]" -map "[v]" -c:v libx264 -crf 18 -movflags +faststart produktvideo-9x16.mp4
```
