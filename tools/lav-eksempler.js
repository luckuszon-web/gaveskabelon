// Laver eksempelbillederne i assets/preview/ (pas + check-in pr. skabelon).
// Kræver testMode: true og en lokal server: python3 -m http.server 3200, derefter: node tools/lav-eksempler.js
const { chromium } = require('playwright');
const B = 'http://localhost:3200', OUT = require('path').join(__dirname, '..', 'assets', 'preview');
(async () => {
  const b = await chromium.launch(); const errors = [];
  for (const tpl of ['fly', 'oplevelse', 'spa']) {
    const p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errors.push(tpl + ': ' + e.message));
    await p.goto(B + '/lav.html'); 
    // Illustreret portræt (ingen rigtig person)
    const face = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 750; const x = c.getContext('2d');
      const g = x.createLinearGradient(0,0,0,750); g.addColorStop(0,'#dfe7ee'); g.addColorStop(1,'#c9d5df'); x.fillStyle=g; x.fillRect(0,0,600,750);
      x.fillStyle='#8a9aa8'; x.beginPath(); x.arc(300,300,125,0,7); x.fill(); x.beginPath(); x.ellipse(300,700,230,210,0,Math.PI,0); x.fill();
      return c.toDataURL('image/jpeg', .9); });
    await p.evaluate(f => { localStorage.clear(); localStorage.setItem('gave-pasfoto-v2', f); }, face);
    await p.goto(B + '/lav.html?skabelon=' + tpl);
    while (await p.$('#next')) await p.click('#next');
    await p.click('#pay'); await p.waitForSelector('#print', { timeout: 15000 }); await p.waitForTimeout(800);
    await p.locator('.sheet').nth(1).screenshot({ path: `${OUT}/${tpl}-pas.jpg`, type: 'jpeg', quality: 80 });
    const url = await p.locator('a:text("Prøv check-in")').getAttribute('href');
    const c = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); c.on('pageerror', e => errors.push('ci ' + e.message));
    await c.goto(url);
    await c.click('#testskip'); await c.waitForSelector('#ok'); await c.click('#ok');
    await c.waitForSelector('#testskip'); await c.click('#testskip');
    if (tpl === 'fly') { await c.waitForSelector('#testskip'); await c.click('#testskip'); }
    await c.waitForSelector('#skip'); await c.click('#skip');
    if (tpl === 'fly') { await c.waitForSelector('.seat.free'); await c.click('.seat.free'); await c.click('#ok'); }
    await c.waitForSelector('#in');
    const ans = { fly: 'lissabon', oplevelse: 'koncert og middag', spa: 'havbadets spa' }[tpl];
    await c.fill('#in', ans); await c.click('button.ci-btn'); await c.waitForSelector('.reveal-hero'); await c.waitForTimeout(2500);
    const buf = Buffer.from(face.split(',')[1], 'base64');
    await c.setInputFiles('#file', { name: 'foto.jpg', mimeType: 'image/jpeg', buffer: buf });
    await c.waitForTimeout(2500); await c.evaluate(() => scrollTo(0, 0));
    await c.screenshot({ path: `${OUT}/${tpl}-checkin.jpg`, type: 'jpeg', quality: 82 });
    await c.screenshot({ path: require('path').join(require('os').tmpdir(), `pv-${tpl}-full.png`), fullPage: true });
  }
  console.log('errors', errors); await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
