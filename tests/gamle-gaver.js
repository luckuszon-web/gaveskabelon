// Sikrer, at gaver, der allerede er printet, stadig kan åbnes.
// Hver gave i gaver.json er lavet med en tidligere udgave af siden. Testen gennemfører hele
// check-in med de rigtige svar og tjekker, at afsløringen vises.
//
// REGEL: Slet aldrig en gave fra gaver.json. Ændres formatet, så tilføj nye testgaver.
//
// Kør lokalt:  python3 -m http.server 8080   og derefter:   node tests/gamle-gaver.js
const { chromium } = require("playwright");
const gaver = require("./gaver.json");
const BASE = process.env.BASE || "http://localhost:8080";

async function checkin(b, gave) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const fejl = [];
  p.on("pageerror", (e) => fejl.push(e.message));
  // Betalingstjekket svarer altid ja her. Det er selve siden, vi tester.
  await p.route("**/functions/v1/check-gift", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"valid":true}' }));
  await p.goto(`${BASE}/checkin.html#${gave.fragment}`);
  const svar = async (v) => { await p.waitForSelector("#in", { timeout: 15000 }); await p.fill("#in", v); await p.press("#in", "Enter"); };
  await svar(gave.login);
  await p.waitForSelector("#ok", { timeout: 15000 }); await p.click("#ok");
  // Spørgsmålet "Hvem skal du afsted med?" er fjernet. Gamle gaver springer det også over.
  if (gave.template === "fly") {
    await p.waitForSelector("text=Hvad er dit pasnummer?", { timeout: 15000 });
    await svar(gave.passport);
  }
  await p.waitForSelector("#skip", { timeout: 15000 }); await p.click("#skip");
  if (gave.template === "fly") {
    await p.waitForSelector(".seat.free", { timeout: 15000 }); await p.click(".seat.free"); await p.click("#ok");
  }
  await svar(gave.answer);
  await p.waitForSelector(".reveal-hero h1", { timeout: 15000 });
  const h1 = await p.locator(".reveal-hero h1").innerText();
  const logo = await p.locator(".ci-logo").innerText();
  await p.close();
  if (!h1.includes(gave.answer)) throw new Error(`afsløringen viser "${h1}"`);
  if (!logo.includes(gave.logo)) throw new Error(`logoet viser "${logo}"`);
  if (fejl.length) throw new Error(fejl.join("; "));
}

(async () => {
  const b = await chromium.launch();
  let ok = 0;
  for (const gave of gaver) {
    try { await checkin(b, gave); ok++; console.log(`OK    ${gave.name} (lavet ${gave.made})`); }
    catch (e) { console.log(`FEJL  ${gave.name}: ${e.message.split("\n")[0]}`); }
  }
  await b.close();
  console.log(`${ok} af ${gaver.length} gaver kan åbnes.`);
  process.exit(ok === gaver.length ? 0 : 1);
})();
