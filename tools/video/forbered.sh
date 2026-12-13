#!/usr/bin/env bash
# Henter billeder og skrifter til produktvideoen i tools/video/www (ikke i git).
# Billederne er fra Unsplash (Unsplash-licensen tillader kommerciel brug uden kreditering).
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p www
for id in 1585208798174-6cedd86e019a 1501927023255-9063be98970c 1548707309-dcebeab9ea9b 1566073771259-6a8506099945 1582719478250-c89cae4dc85b; do
  [ -f "www/$id.jpg" ] || curl -sSf -o "www/$id.jpg" "https://images.unsplash.com/photo-$id?w=1400&q=80&fm=jpg"
done
cp ../../assets/img/hero-wide-1600.webp www/hero.webp
cp ../../assets/fonts/dm-serif-display-latin-*.woff2 ../../assets/fonts/inter-latin-6327a85b.woff2 www/
cp stage.html www/
python3 -c "from PIL import Image; Image.open('www/hero.webp').convert('RGB').crop((470,30,930,620)).resize((600,770)).save('www/selfie.jpg', quality=90)"
echo "Klar. Se README.md for næste trin."
