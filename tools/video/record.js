const { chromium } = require('playwright');
const fs = require('fs');
const V = process.env.OUT || __dirname, APP = 'http://localhost:3200', ST = 'http://localhost:3400';
const IMG = (id) => `${ST}/${id}.jpg`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch();
  // 1. Lav en rigtig gave (testtilstand) med billeder og konfetti
  const c1 = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const a = await c1.newPage();
  await a.goto(APP + '/lav.html'); await a.evaluate(() => localStorage.clear());
  await a.goto(APP + '/lav.html?skabelon=fly'); await a.waitForSelector('#next');
  await a.evaluate(({ hi, ci }) => {
    const k = Object.keys(localStorage).find((x) => x.includes('kladde') || x.includes('draft') || x.startsWith('gave-')) ;
    const key = Object.keys(localStorage).find((x) => { try { const v = JSON.parse(localStorage.getItem(x)); return v && v.template; } catch { return false; } });
    const f = JSON.parse(localStorage.getItem(key));
    Object.assign(f, { hotelImages: hi, cityImages: ci, revealFx: 1, recipient: 'Sofie', giver: 'Emil' });
    localStorage.setItem(key, JSON.stringify(f));
  }, { hi: [IMG('1566073771259-6a8506099945'), IMG('1582719478250-c89cae4dc85b'), ''], ci: [IMG('1585208798174-6cedd86e019a'), IMG('1501927023255-9063be98970c'), IMG('1548707309-dcebeab9ea9b')] });
  await a.reload(); await a.waitForSelector('#next');
  while (await a.$('#next')) await a.click('#next');
  await a.click('#pay'); await a.waitForSelector('#print', { timeout: 20000 });
  const url = await a.locator('a:text("Prøv check-in")').getAttribute('href');
  const booking = (await a.locator('.bpp-stub b').last().innerText()).trim();
  const pass = (await a.locator('.pf b.mono').innerText()).trim();
  console.log('gave', booking, pass, url.length);
  await c1.close();

  // 2. Optag
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await ctx.route('**/assets/config.js*', async (r) => {
    const res = await r.fetch(); let body = await res.text();
    body = body.replace('testMode: true', 'testMode: false');
    r.fulfill({ response: res, body });
  });
  // Check-in-siden venter 1,4 s på hvert trin. I videoen halveres ventetiderne.
  await ctx.addInitScript(() => {
    if (location.port !== '3200') return;
    const st = window.setTimeout;
    window.setTimeout = function (fn, ms, ...r) { return st.call(window, fn, ms >= 800 ? ms * 0.55 : ms, ...r); };
  });
  const p = await ctx.newPage(); p.on('console', m => m.type()!=='log' && console.log('con', m.text())); p.on('pageerror', e => console.log('err', e.message));
  await p.goto(ST + '/stage.html'); await p.evaluate(() => document.fonts.ready);
  await p.evaluate((u) => (document.getElementById('ci').src = u), url);
  const fr = p.frameLocator('#ci');
  await fr.locator('#in').waitFor();
  const frame = p.frames().find((f) => f.url().startsWith(APP));
  await frame.evaluate(() => document.fonts.ready);
  await sleep(600);

  const cdp = await ctx.newCDPSession(p);
  const frames = [];
  cdp.on('Page.screencastFrame', async (e) => {
    frames.push({ t: e.metadata.timestamp, d: e.data });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }); } catch {}
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });
  const T0 = Date.now(); const mark = (n) => console.log(((Date.now() - T0) / 1000).toFixed(1), n);

  const tap = async (loc) => {
    const bb = await loc.boundingBox();
    await p.evaluate(([x, y]) => tap(x, y), [bb.x + bb.width / 2, bb.y + bb.height / 2]);
    await sleep(180); await loc.evaluate((el) => (el.matches('input,textarea') ? el.focus() : el.click())); };
  const type = async (txt) => { const i = fr.locator('#in'); await tap(i); await i.pressSequentially(txt, { delay: 85 }); await sleep(250); };

  // Scene 1: fotoet
  mark('foto');
  await p.evaluate(() => { cap('Oplevelsesgaven', 'Pakket ind som<br>en hemmelighed'); view(720, 330, 1.12, 3200); });
  await sleep(3000);
  // Scene 2: QR-koden
  mark('qr');
  await p.evaluate(() => { cap('Scan QR-koden', 'Og rejsen<br>begynder'); view(1255, 470, 2.6, 1500); });
  await sleep(1500);
  await p.evaluate(() => scan()); await sleep(1100);
  await p.evaluate(() => { flash(); show('photo', false); phone(true); cap('Online check-in', 'Som til en<br>rigtig rejse'); });
  await sleep(1300);
  // Scene 3: check-in
  mark('checkin');
  await type(booking); await tap(fr.locator('button.ci-btn').first());
  await fr.locator('#ok').waitFor(); await sleep(1300);
  await tap(fr.locator('#ok'));
  await p.evaluate(() => cap('Sikkerhedstjek', 'Pasnummeret står<br>i det printede pas'));
  await fr.locator('#in').waitFor(); await sleep(400);
  await type(pass); await tap(fr.locator('button.ci-btn').first());
  await fr.locator('[data-pick]').first().waitFor(); await sleep(700);
  await p.evaluate(() => cap('Pasfoto', 'Et smil til<br>boardingkortet'));
  await tap(fr.locator('[data-pick]').first().or(fr.locator('.selfie'))).catch(() => {});
  await sleep(200);
  // Lukker filvælgeren, der åbnede ved klikket, og sætter fotoet direkte
  await fr.locator('#file').setInputFiles(V + '/www/selfie.jpg');
  await fr.locator('#use').waitFor(); await sleep(1100);
  await tap(fr.locator('#use'));
  await fr.locator('.seat.free').waitFor();
  await p.evaluate(() => cap('Vælg dit sæde', 'Ved siden af<br>din rejsemakker'));
  await sleep(1000);
  await tap(fr.locator('.seat.free')); await sleep(600);
  await tap(fr.locator('#ok'));
  await fr.locator('#hint').waitFor();
  mark('gæt');
  await p.evaluate(() => cap('Hvor skal du hen?', 'Gæt den hemmelige<br>destination'));
  await sleep(900);
  await type('Paris'); await tap(fr.locator('button.ci-btn').first());
  await fr.locator('.ci-err').waitFor(); await sleep(1000);
  await tap(fr.locator('#hint')); await sleep(1500);
  await fr.locator('#in').fill(''); await type('Lissabon'); await tap(fr.locator('button.ci-btn').first());
  await p.evaluate(() => cap('', ''));
  await fr.locator('.reveal-hero').waitFor({ timeout: 15000 });
  mark('afsløring');
  await p.evaluate(() => cap('Afsløringen', 'Først nu ved hun,<br>hvad gaven er'));
  await sleep(2600);
  // Rul roligt ned gennem afsløringen med billederne
  await p.evaluate(() => cap('Billeder, brev og pakkeliste', 'Hele oplevelsen<br>på telefonen'));
  await frame.evaluate(async () => {
    document.querySelectorAll('img').forEach((i) => (i.loading = 'eager'));
    await Promise.race([Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))), new Promise((r) => setTimeout(r, 1500))]);
    const stops = [...document.querySelectorAll('.gallery')].map((g) => g.getBoundingClientRect().top + scrollY - 120);
    const target = Math.min(stops[stops.length - 1] || 1600, document.documentElement.scrollHeight - innerHeight);
    const go = (to, ms) => new Promise((res) => { const from = scrollY, t0 = performance.now(); const f = (n) => { const k = Math.min(1, (n - t0) / ms); const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; scrollTo(0, from + (to - from) * e); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
    await go(stops[0] ?? target / 2, 2200); await new Promise((r) => setTimeout(r, 1300));
    await go(target, 2000); await new Promise((r) => setTimeout(r, 1300));
  });
  // Slutkort
  mark('slut');
  await p.evaluate(() => end());
  await sleep(3800);
  mark('færdig');
  await cdp.send('Page.stopScreencast');
  await sleep(300);

  // Gem frames med varighed
  const dir = V + '/frames'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  let list = '';
  frames.forEach((f, i) => {
    const name = `f${String(i).padStart(5, '0')}.jpg`;
    fs.writeFileSync(`${dir}/${name}`, Buffer.from(f.d, 'base64'));
    const dur = i < frames.length - 1 ? frames[i + 1].t - f.t : 0.5;
    list += `file '${name}'\nduration ${dur.toFixed(4)}\n`;
  });
  list += `file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'\n`;
  fs.writeFileSync(`${dir}/list.txt`, list);
  console.log('frames', frames.length, 'sek', (frames[frames.length - 1].t - frames[0].t).toFixed(1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
