const { chromium } = require('playwright');
const fs = require('fs');
const V = process.env.OUT || __dirname, APP = 'http://localhost:3200', ST = 'http://localhost:3400';
const IMG = (id) => `${ST}/${id}.jpg`;
// Optages i slowmotion (alt på siden kører S gange langsommere) og speedes op bagefter. Det giver jævn video.
const S = 3;
// WIDE=1 optager 16:9 (1920×1080) i stedet for 9:16
const WIDE = !!process.env.WIDE, VW = WIDE ? 1920 : 1080, VH = WIDE ? 1080 : 1920;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms * S));

(async () => {
  const b = await chromium.launch();
  // 1. Lav en rigtig gave (testtilstand) med billeder og konfetti
  const c1 = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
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
  // Billeder af det rigtige pas og boardingkort til scenen om print
  await a.evaluate(() => document.querySelector('.print-root').classList.add('capturing'));
  await a.locator('.sheet').first().screenshot({ path: V + '/www/pas.png' });
  await a.locator('.sheet.single .bpp').screenshot({ path: V + '/www/billet.png' });
  await c1.close();

  // 2. Optag
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  await ctx.route('**/assets/config.js*', async (r) => {
    const res = await r.fetch(); let body = await res.text();
    body = body.replace('testMode: true', 'testMode: false');
    r.fulfill({ response: res, body });
  });
  // Check-in-siden venter 1,4 s på hvert trin. I videoen halveres ventetiderne.
  await ctx.addInitScript((S) => {
    const st = window.setTimeout, si = window.setInterval, raf = window.requestAnimationFrame.bind(window);
    const pn = performance.now.bind(performance), t0 = pn();
    performance.now = () => t0 + (pn() - t0) / S;
    window.requestAnimationFrame = (cb) => raf((ts) => cb(t0 + (ts - t0) / S));
    // Check-in-siden: ventetider over 0,8 s forkortes lidt i videoen
    const k = (ms) => (location.port === '3200' && ms >= 800 ? 0.7 : 1);
    window.setTimeout = function (fn, ms = 0, ...r) { return st.call(window, fn, ms * k(ms) * S, ...r); };
    window.setInterval = function (fn, ms = 0, ...r) { return si.call(window, fn, ms * S, ...r); };
  }, S);
  const p = await ctx.newPage(); p.on('console', m => m.type()!=='log' && console.log('con', m.text())); p.on('pageerror', e => console.log('err', e.message));
  await p.goto(ST + '/stage.html' + (WIDE ? '?wide' : '')); await p.evaluate(() => document.fonts.ready);
  await p.evaluate((u) => (document.getElementById('ci').src = u), url);
  p.setDefaultTimeout(120000); const fr = p.frameLocator('#ci');
  await fr.locator('#in').waitFor();
  const frame = p.frames().find((f) => f.url().startsWith(APP));
  await frame.evaluate(() => document.fonts.ready);
  await sleep(600);

  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / S });
  const FD = V + '/frames'; fs.rmSync(FD, { recursive: true, force: true }); fs.mkdirSync(FD);
  const frames = [];
  cdp.on('Page.screencastFrame', async (e) => {
    const name = `f${String(frames.length).padStart(5, '0')}.jpg`;
    fs.writeFileSync(`${FD}/${name}`, Buffer.from(e.data, 'base64'));
    frames.push({ t: e.metadata.timestamp, name });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }); } catch {}
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: VW, maxHeight: VH, everyNthFrame: 1 });
  const T0 = Date.now(); const marks = {}; const mark = (n) => { marks[n] = (Date.now() - T0) / 1000 / S; console.log(marks[n].toFixed(2), n); };

  const tap = async (loc) => {
    const bb = await loc.boundingBox();
    await p.evaluate(([x, y]) => tap(x, y), [bb.x + bb.width / 2, bb.y + bb.height / 2]);
    await sleep(180); await loc.evaluate((el) => (el.matches('input,textarea') ? el.focus() : el.click())); };
  const type = async (txt) => { const i = fr.locator('#in'); await tap(i); await i.pressSequentially(txt, { delay: 85 * S }); await sleep(250); };

  // Scene 1: fotoet
  mark('foto');
  await p.evaluate(() => { cap('Oplevelsesgaven', 'Pakket ind som<br>en hemmelighed'); view(720, 330, 1.12, 3200); });
  await sleep(3000);
  // Scene 2: det printede boardingkort
  mark('print');
  await p.evaluate(() => { sheetsIn(); cap('Klar til at printe', 'Vi laver et flot<br>boardingkort', 'Med en QR-kode til gavens personlige link'); });
  await sleep(1000); await p.evaluate(() => view(1255, 470, 2.6, 1));
  await sleep(2800);
  await p.evaluate(() => show('sheets', false));
  // Scene 3: QR-koden
  mark('qr');
  await p.evaluate(() => cap('Scan QR-koden', 'Og rejsen<br>begynder'));
  await sleep(1300);
  await p.evaluate(() => scan()); await sleep(1100);
  await p.evaluate(() => { flash(); show('photo', false); phone(true); cap('Online check-in', 'Som til en<br>rigtig rejse'); });
  await sleep(1300);
  // Scene 4: check-in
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
  await p.evaluate(() => cap('Afsløringen', 'Først nu ved hun/han,<br>hvad gaven er'));
  await sleep(2600);
  // Rul roligt ned gennem afsløringen med billederne
  await p.evaluate(() => cap('Billeder, brev og pakkeliste', 'Hele oplevelsen<br>på telefonen'));
  const info = await frame.evaluate(() => {
    document.querySelectorAll('img').forEach((i) => (i.loading = 'eager'));
    const stops = [...document.querySelectorAll('.gallery')].map((g) => g.getBoundingClientRect().top + scrollY - 120);
    const max = document.documentElement.scrollHeight - innerHeight;
    return { first: Math.min(stops[0] ?? max / 2, max), last: Math.min(stops[stops.length - 1] ?? max, max) };
  });
  await sleep(500);
  // Rulningen styres herfra i små skridt (jævn i den færdige video)
  const scrollTo = async (from, to, ms) => {
    const steps = Math.round((ms / 1000) * 30);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      await frame.evaluate((y) => scrollTo(0, y), from + (to - from) * e);
      await new Promise((r) => setTimeout(r, (ms * S) / steps));
    }
  };
  await scrollTo(0, info.first, 2200); await sleep(1300);
  await scrollTo(info.first, info.last, 2000); await sleep(1300);
  // Slutkort
  mark('slut');
  await p.evaluate(() => end());
  await sleep(3800);
  mark('færdig');
  const tStop = Date.now() / 1000;
  await cdp.send('Page.stopScreencast');
  await sleep(300);

  // Gem frames med varighed
  const dir = FD;
  let list = '';
  frames.forEach((f, i) => {
    const dur = (i < frames.length - 1 ? frames[i + 1].t - f.t : Math.max(0.5, tStop - f.t)) / S;
    list += `file '${f.name}'\nduration ${dur.toFixed(5)}\n`;
  });
  list += `file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'\n`;
  fs.writeFileSync(`${dir}/list.txt`, list);
  fs.writeFileSync(`${dir}/marks.json`, JSON.stringify(marks));
  console.log('frames', frames.length, 'sek', ((frames[frames.length - 1].t - frames[0].t) / S).toFixed(1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
