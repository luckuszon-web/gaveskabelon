import { CONFIG } from "./config.js";
import { packGift, hashAnswer, DEFAULT_PHOTO_TASK, randomCode, shortDate, longDate, boardingTime, esc, safeUrl, DRAFT_KEY, PHOTO_KEY, RESULT_KEY } from "./core.js";

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

function fail(title, text) {
  $("#app").innerHTML = `<div class="panel"><h2>${title}</h2><p class="muted">${text}</p><a href="lav.html" class="btn btn-ghost">Til formularen</a></div>`;
}

function mrzClean(s) {
  return String(s).toUpperCase().replace(/Æ/g, "AE").replace(/Ø/g, "OE").replace(/Å/g, "AA").normalize("NFD").replace(/[^A-Z0-9]/g, "<");
}
const pad = (s, n) => (s + "<".repeat(n)).slice(0, n);

function guilloche() {
  let out = "";
  for (let i = 0; i < 26; i++) {
    const y = 8 + i * 8, a = 3 + (i % 4);
    let d = `M0 ${y}`;
    for (let x = 0; x <= 150; x += 5) d += ` L${x} ${(y + Math.sin(x / 9 + i * 0.6) * a).toFixed(2)}`;
    out += `<path d="${d}" fill="none" stroke="#c9a96a" stroke-width="0.35"/>`;
  }
  for (let i = 0; i < 24; i++) out += `<ellipse cx="110" cy="150" rx="28" ry="9" fill="none" stroke="#d8bfc4" stroke-width="0.3" transform="rotate(${i * 7.5} 110 150)"/>`;
  return `<svg class="guilloche" viewBox="0 0 148.5 210" preserveAspectRatio="none">${out}</svg>`;
}

function emblem(g) {
  let leaves = "";
  for (let i = 0; i < 5; i++) {
    leaves += `<ellipse cx="${26 + i * 0.6}" cy="${60 - i * 7}" rx="2.2" ry="4" fill="#d6b25e" transform="rotate(-30 ${26 + i * 0.6} ${60 - i * 7})"/>`;
    leaves += `<ellipse cx="${74 - i * 0.6}" cy="${60 - i * 7}" rx="2.2" ry="4" fill="#d6b25e" transform="rotate(30 ${74 - i * 0.6} ${60 - i * 7})"/>`;
  }
  const ring = `${g.airline.toUpperCase()} · ${g.flightNo} · `.repeat(2);
  return `<svg width="40mm" height="40mm" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="46" fill="none" stroke="#d6b25e" stroke-width="1.6"/>
    <circle cx="50" cy="50" r="40" fill="none" stroke="#d6b25e" stroke-width="0.8"/>
    <defs><path id="ring" d="M50 50 m-43 0 a43 43 0 1 1 86 0 a43 43 0 1 1 -86 0"/></defs>
    <text font-size="4.2" fill="#d6b25e" letter-spacing="1.4" font-family="Space Mono, monospace"><textPath href="#ring">${esc(ring)}</textPath></text>
    <path d="M28 66 C 22 52, 24 40, 32 30 M72 66 C 78 52, 76 40, 68 30" fill="none" stroke="#d6b25e" stroke-width="1.4"/>
    ${leaves}
    <path d="M50 66 C 38 57, 36 47, 43 44 C 47 42, 50 46, 50 48 C 50 46, 53 42, 57 44 C 64 47, 62 57, 50 66 Z" fill="#d6b25e"/>
    <path d="M44 38 L56 34 L54 36 L60 36 L58 38 L54 38 Z" fill="#d6b25e"/>
  </svg>`;
}

const STAMPS = [
  { num: "I", sym: "✈", color: "#1e2a44", rot: -12, x: 4, y: 6, rect: false },
  { num: "II", sym: "⌖", color: "#b5482a", rot: 9, x: 62, y: 40, rect: true },
  { num: "III", sym: "♥", color: "#5b1f2b", rot: 6, x: 6, y: 92, rect: true },
  { num: "IV", sym: "☀", color: "#2f6b5a", rot: -8, x: 66, y: 108, rect: false },
];

function sheets(g, photo, qrSvg) {
  const issued = longDate(g.issued);
  const mrz1 = pad(`P<${mrzClean(g.flightNo.replace(/\s/g, "").slice(0, 2))}A${mrzClean(g.recipient)}<<${mrzClean(g.giver)}`, 44);
  const mrz2 = pad(`${mrzClean(g.passportNumber)}<${g.outDate.replace(/-/g, "").slice(2)}<${mrzClean(g.fromCode)}<<<${g.homeDate.replace(/-/g, "").slice(2)}`, 44);
  const img = photo ? `<img src="${photo}" alt="">` : "";
  const pf = (l, v, mono) => `<div class="pf"><label>${l}</label><b${mono ? ' class="mono"' : ""}>${esc(v)}</b></div>`;
  const bf = (l, v) => `<div><label>${l}</label><b>${esc(v)}</b></div>`;
  return `
  <div class="sheet">
    <div class="pp pp-cover"><div class="frame"></div><div class="frame2"></div>
      <p class="back-text">Dette pas er udstedt til én bestemt rejse og er gyldigt fra afgang til hjemkomst. Indehaveren bedes have det ved hånden ved check-in.</p>
      <div class="back-small">UDSTEDT ${esc(issued.toUpperCase())}</div>
    </div>
    <div class="pp pp-cover"><div class="frame"></div><div class="frame2"></div>
      <div class="corner c1"></div><div class="corner c2"></div><div class="corner c3"></div><div class="corner c4"></div>
      <div class="airline">${esc(g.airline)}</div>${emblem(g)}
      <div class="title">PAS</div><div class="sub">PASSAGER</div><div class="name">${esc(g.recipient)}</div>
    </div>
    <div class="sheet-label">ARK 1 · FORSIDE</div>
  </div>
  <div class="sheet">
    <div class="pp pp-inner">${guilloche()}
      <div class="content">
        <div class="pp-head"><b>PAS</b><span>${esc(g.airline.toUpperCase())}</span></div>
        <div class="person"><div class="photo">${img}</div><div>
          ${pf("Navn / Name", g.recipient)}${pf("Rejsemakker / Companion", g.giver)}
          ${g.recipientAge ? pf("Alder / Age", `${g.recipientAge} år`) : ""}
          ${pf("Pasnummer / Passport no.", g.passportNumber, true)}${pf("Udstedt / Issued", issued)}${pf("Gyldig til / Valid until", longDate(g.homeDate))}
        </div></div>
        <div class="signature">${esc(g.recipient)}</div><div class="signature-label">Underskrift / Signature</div>
      </div>
      <div class="ghost">${img}</div><div class="seal">✦</div>
      <div class="mrz">${esc(mrz1)}\n${esc(mrz2)}</div>
    </div>
    <div class="pp pp-inner">${guilloche()}
      <div class="content stamp-page">
        <div class="pp-head"><b>VISA</b><span>ANKOMST / ARRIVAL</span></div>
        <div class="stamps">${STAMPS.map((s, i) => `
          <div class="stamp${s.rect ? " rect" : ""}" style="color:${s.color};left:${s.x}mm;top:${s.y}mm;transform:rotate(${s.rot}deg)">
            <div class="t">ANKOMST</div><div class="num">${s.num}</div><div class="sym">${s.sym}</div>
            <div class="d">${i === 0 ? shortDate(g.outDate) : esc(g.flightNo)}</div>
          </div>`).join("")}</div>
      </div>
    </div>
    <div class="sheet-label">ARK 1 · BAGSIDE</div>
  </div>
  <div class="sheet single">
    <div class="bpp">
      <div class="bpp-main">
        <div class="bpp-head"><span class="a">${esc(g.airline)}</span><span class="t">BOARDING PASS</span></div>
        <div class="bpp-route">
          <div><div class="bpp-code">${esc(g.fromCode)}</div><div class="bpp-city">${esc(g.fromCity)}</div></div>
          <div class="bpp-line"><span>✈</span></div>
          <div style="text-align:right"><div class="bpp-code q">???</div><div class="bpp-city">Hemmelig destination</div></div>
        </div>
        <div class="bpp-grid">
          ${bf("Passager", g.recipient.toUpperCase())}${bf("Fly", g.flightNo)}${bf("Dato", shortDate(g.outDate))}${bf("Afgang", g.outTime)}
          ${bf("Hjemrejse", `${shortDate(g.homeDate)} ${g.homeTime}`)}${bf("Sæde", g.seat)}${bf("Boarding", boardingTime(g.outTime))}${bf("Booking", g.bookingNumber)}
        </div>
        <div class="bpp-foot"><span>CHECK-IN PÅKRÆVET · SCAN QR-KODEN</span><span>${esc(g.bookingNumber)}</span></div>
      </div>
      <div class="bpp-stub">
        <div><label>Online check-in</label><b>Scan mig</b></div>
        <div class="qr">${qrSvg}</div>
        <div><label>Booking</label><b>${esc(g.bookingNumber)}</b></div>
      </div>
    </div>
    <div class="cut" style="top:47mm;left:23.5mm">✂ KLIP LANGS DEN STIPLEDE LINJE</div>
    <div class="sheet-label">ARK 2</div>
  </div>`;
}

async function build(f) {
  const initials = (f.airline.match(/\b\p{L}/gu) || ["X", "X"]).join("").slice(0, 2).toUpperCase().padEnd(2, "X");
  const flightNo = `${initials} ${f.flightDigits || randomCode(4, "0123456789")}`;
  const salt = randomCode(10);
  // Offentlig del som array for at spare plads i QR-koden
  const task = f.photoTask.trim();
  const pub = [
    f.recipient.trim(), f.giver.trim(), f.airline.trim(), flightNo,
    f.fromCode.toUpperCase(), f.fromCity.trim(), f.outDate, f.outTime, f.homeDate, f.homeTime,
    f.seat.toUpperCase(), f.giverSeat.toUpperCase(), f.hints.map((x) => x.trim()),
    task === DEFAULT_PHOTO_TASK ? 0 : task, salt,
    await hashAnswer(salt, f.bookingNumber), await hashAnswer(salt, f.passportNumber),
    await Promise.all(f.travelWith.map((a) => hashAnswer(salt, a))),
  ];
  const reveal = {
    dc: f.destCode.toUpperCase(), dy: f.destCity.trim(), hn: f.hotelName.trim(), hd: f.hotelDesc.trim(),
    l: f.letter.trim(),
    p: f.packing.split("\n").map((x) => x.replace(/^[-•*]\s*/, "").trim()).filter(Boolean),
    s: f.sights.map((x) => x.trim()),
    hi: f.hotelImages.map((u) => safeUrl(u.trim())).filter(Boolean),
    ci: f.cityImages.map((u) => safeUrl(u.trim())).filter(Boolean),
  };
  const payload = await packGift(pub, reveal, [f.destCity, ...f.passwords]);
  const url = new URL("checkin.html", location.href).href + "#" + payload;
  return { url, flightNo, issued: new Date().toISOString().slice(0, 10) };
}

async function qrFor(url) {
  // Adressen i byte-tilstand, selve gaven i den mere kompakte alfanumeriske tilstand
  const i = url.indexOf("#") + 1;
  const segs = [{ data: url.slice(0, i), mode: "byte" }, { data: url.slice(i), mode: "alphanumeric" }];
  const opts = { errorCorrectionLevel: "L", margin: 0, color: { dark: "#1e2a44", light: "#ffffff" } };
  const svg = await QRCode.toString(segs, { ...opts, type: "svg" });
  const q = QRCode.create(segs, opts);
  return { svg, modules: q.modules.size, version: q.version };
}

async function main() {
  let f;
  try { f = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch {}
  const photo = localStorage.getItem(PHOTO_KEY) || "";
  let result = null;
  try { result = JSON.parse(localStorage.getItem(RESULT_KEY) || "null"); } catch {}

  const paidNow = params.get("betalt") || params.get("test");
  if (!result) {
    if (!f) return fail("Ingen gave fundet", "Vi kan ikke finde din formular i denne browser. Udfyld den igen, og brug samme browser hele vejen gennem betalingen.");
    if (CONFIG.paymentLink && !CONFIG.skipPayment && !params.get("betalt")) return fail("Afventer betaling", "Gaven bliver genereret, når betalingen er gennemført.");
    if (!paidNow) return fail("Afventer betaling", "Gaven bliver genereret, når betalingen er gennemført.");
    result = await build(f);
    localStorage.setItem(RESULT_KEY, JSON.stringify(result));
    history.replaceState(null, "", "gave.html");
  }
  if (!f) return fail("Ingen gave fundet", "Formularens data mangler i denne browser.");

  const g = {
    recipient: f.recipient.trim(), giver: f.giver.trim(), airline: f.airline.trim(), flightNo: result.flightNo,
    recipientAge: f.recipientAge, passportNumber: f.passportNumber, bookingNumber: f.bookingNumber,
    fromCode: f.fromCode.toUpperCase(), fromCity: f.fromCity.trim(), outDate: f.outDate, outTime: f.outTime,
    homeDate: f.homeDate, homeTime: f.homeTime, seat: f.seat.toUpperCase(), issued: result.issued,
  };
  const qr = await qrFor(result.url);

  $("#app").innerHTML = `
    ${CONFIG.paymentLink && !CONFIG.skipPayment ? "" : `<div class="notice warn">Testtilstand: betaling er slået fra, så gaven er genereret uden betaling.</div>`}
    <div class="eyebrow">Tak for din bestilling</div>
    <h1 style="font-size:2.6rem">Gaven til ${esc(g.recipient)} er klar</h1>
    <p class="muted">Afgang ${longDate(g.outDate)} kl. ${esc(g.outTime)} fra ${esc(g.fromCity)}. Gaven er gemt i denne browser. Print den nu, eller gem den som PDF.</p>
    <div class="panel" style="margin-top:24px">
      <h3>1. Print boardingpas og pas</h3>
      <p class="muted">Tre A4-sider i liggende format. Print 100 % (faktisk størrelse), dobbeltsidet med “vend på kort kant”. Tag en prøveudskrift på almindeligt papir, og brug derefter tykt papir (160–200 g).</p>
      <button class="btn btn-primary" id="print">Print / gem som PDF</button>
    </div>
    <div class="panel" style="margin-top:18px">
      <h3>2. Check-in-siden</h3>
      <p class="muted">QR-koden på boardingpasset fører hertil. Hele gaven ligger krypteret i linket, så del det kun med modtageren.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn btn-ghost" href="${esc(result.url)}" target="_blank" rel="noopener">Prøv check-in</a>
        <button class="btn btn-ghost" id="copy">Kopiér link</button>
      </div>
      <p class="muted" style="margin-top:12px;font-size:.88rem">Siden husker intet, så modtageren starter altid forfra, selvom du har prøvet den.</p>
    </div>
    <div class="panel" style="margin-top:18px">
      <h3>3. Giv gaven</h3>
      <ul class="checklist" style="margin:8px 0 0">
        <li>Klip boardingpasset ud langs den stiplede linje.</li>
        <li>Fold passet på midten, så personsiden med pasfotoet er første side.</li>
        <li>Giv boardingpas og pas samtidig: pasnummeret er et af sikkerhedsspørgsmålene.</li>
      </ul>
    </div>
    <div class="panel" style="margin-top:18px">
      <h3>Lav en ny gave</h3>
      <p class="muted">Gaven her bliver slettet fra browseren, når du starter en ny. Print eller gem den som PDF først.</p>
      <button class="btn btn-ghost" id="reset">Start en ny gave</button>
    </div>
    <h3 style="margin-top:40px">Forhåndsvisning af printfilen</h3>`;
  $("#sheets").innerHTML = sheets(g, photo, qr.svg);
  $("#sheets").dataset.modules = qr.modules;
  $("#sheets").dataset.version = qr.version;
  $("#print").onclick = () => print();
  $("#copy").onclick = async () => { await navigator.clipboard.writeText(result.url); $("#copy").textContent = "Kopieret"; };
  $("#reset").onclick = () => {
    if (!confirm("Slet denne gave fra browseren og start en ny?")) return;
    [DRAFT_KEY, PHOTO_KEY, RESULT_KEY].forEach((k) => localStorage.removeItem(k));
    location.href = "lav.html";
  };
}

main().catch((e) => fail("Noget gik galt", esc(e.message)));
