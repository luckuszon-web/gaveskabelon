import { CONFIG } from "./config.js";
import { theme, applyColors } from "./themes.js";
import { giftHash, callFunction, derivedNumbers, packGift, hashAnswer, DEFAULT_PHOTO_TASK, randomCode, shortDate, longDate, boardingTime, esc, safeUrl, DRAFT_KEY, PHOTO_KEY, RESULT_KEY } from "./core.js";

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
    leaves += `<ellipse cx="${26 + i * 0.6}" cy="${60 - i * 7}" rx="2.2" ry="4" fill="currentColor" transform="rotate(-30 ${26 + i * 0.6} ${60 - i * 7})"/>`;
    leaves += `<ellipse cx="${74 - i * 0.6}" cy="${60 - i * 7}" rx="2.2" ry="4" fill="currentColor" transform="rotate(30 ${74 - i * 0.6} ${60 - i * 7})"/>`;
  }
  const ring = `${g.airline.toUpperCase()} · ${g.flightNo || shortDate(g.outDate)} · `.repeat(2);
  return `<svg width="40mm" height="40mm" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="0.8"/>
    <defs><path id="ring" d="M50 50 m-43 0 a43 43 0 1 1 86 0 a43 43 0 1 1 -86 0"/></defs>
    <text font-size="4.2" fill="currentColor" letter-spacing="1.4" font-family="Space Mono, monospace"><textPath href="#ring">${esc(ring)}</textPath></text>
    <path d="M28 66 C 22 52, 24 40, 32 30 M72 66 C 78 52, 76 40, 68 30" fill="none" stroke="currentColor" stroke-width="1.4"/>
    ${leaves}
    <path d="M50 66 C 38 57, 36 47, 43 44 C 47 42, 50 46, 50 48 C 50 46, 53 42, 57 44 C 64 47, 62 57, 50 66 Z" fill="currentColor"/>
    <path d="M44 38 L56 34 L54 36 L60 36 L58 38 L54 38 Z" fill="currentColor"/>
  </svg>`;
}

const STAMPS = [
  { num: "I", sym: "✈", color: "#1e2a44", rot: -12, x: 4, y: 6, rect: false },
  { num: "II", sym: "⌖", color: "#b5482a", rot: 9, x: 62, y: 40, rect: true },
  { num: "III", sym: "♥", color: "#5b1f2b", rot: 6, x: 6, y: 92, rect: true },
  { num: "IV", sym: "☀", color: "#2f6b5a", rot: -8, x: 66, y: 108, rect: false },
];

function sheets(g, photo, qrSvg) {
  const t = theme(g.template);
  const route = (code, city) => t.codes ? `<div class="bpp-code">${esc(code)}</div><div class="bpp-city">${esc(city)}</div>` : `<div class="bpp-code txt">${esc(city)}</div><div class="bpp-city">${esc(t.from)}</div>`;
  const issued = longDate(g.issued);
  const mrz1 = pad(`P<${mrzClean(g.flightNo.replace(/\s/g, "").slice(0, 2))}A${mrzClean(g.recipient)}<<${mrzClean(g.giver)}`, 44);
  const mrz2 = pad(`${mrzClean(g.passportNumber)}<${g.outDate.replace(/-/g, "").slice(2)}<${mrzClean(g.fromCode || g.fromCity).slice(0, 3)}<<<${g.homeDate.replace(/-/g, "").slice(2)}`, 44);
  const img = photo ? `<div class="photo-img" style="background-image:url('${photo}')"></div>` : "";
  const pf = (l, v, mono) => `<div class="pf"><label>${l}</label><b${mono ? ' class="mono"' : ""}>${esc(v)}</b></div>`;
  const bf = (l, v) => `<div><label>${l}</label><b>${esc(v)}</b></div>`;
  return `
  <div class="sheet">
    <div class="pp pp-cover"><div class="frame"></div><div class="frame2"></div>
      <p class="back-text">${esc(t.passText)}</p>
      <div class="back-small">UDSTEDT ${esc(issued.toUpperCase())}</div>
    </div>
    <div class="pp pp-cover"><div class="frame"></div><div class="frame2"></div>
      <div class="corner c1"></div><div class="corner c2"></div><div class="corner c3"></div><div class="corner c4"></div>
      <div class="airline">${esc(g.airline)}</div>${emblem(g)}
      <div class="title">${esc(t.coverTitle)}</div><div class="sub">${esc(t.coverSub)}</div><div class="name">${esc(g.recipient)}</div>
    </div>
    <div class="sheet-label">ARK 1 · FORSIDE</div>
  </div>
  <div class="sheet">
    <div class="pp pp-inner">${guilloche()}
      <div class="content">
        <div class="pp-head"><b>${esc(t.coverTitle)}</b><span>${esc(g.airline.toUpperCase())}</span></div>
        <div class="person"><div class="photo">${img}</div><div>
          ${pf("Navn / Name", g.recipient)}${pf(t.companion, g.giver)}
          ${g.recipientAge ? pf("Alder / Age", `${g.recipientAge} år`) : ""}
          ${t.codes ? pf("Pasnummer / Passport no.", g.passportNumber, true) : ""}${pf("Udstedt / Issued", issued)}${pf("Gyldig til / Valid until", longDate(g.homeDate))}
        </div></div>
        <div class="signature">${esc(g.recipient)}</div><div class="signature-label">Underskrift / Signature</div>
      </div>
      <div class="ghost">${img}</div><div class="seal">✦</div>
      ${t.codes ? `<div class="mrz">${esc(mrz1)}\n${esc(mrz2)}</div>` : ""}
    </div>
    <div class="pp pp-inner">${guilloche()}
      <div class="content stamp-page">
        <div class="pp-head"><b>${esc(t.stampTitle)}</b><span>${esc(t.stampSub)}</span></div>
        <div class="stamps">${STAMPS.map((s, i) => `
          <div class="stamp${s.rect ? " rect" : ""}" style="color:${i === 0 ? t.colors.main : i === 1 ? t.colors.accent : i === 2 ? t.colors.cover : s.color};left:${s.x}mm;top:${s.y}mm;transform:rotate(${s.rot}deg)">
            <div class="t">${esc(t.stampWord)}</div><div class="num">${s.num}</div><div class="sym">${i === 0 ? t.icon : s.sym}</div>
            <div class="d">${i === 0 ? shortDate(g.outDate) : t.codes ? esc(g.flightNo) : i === 3 ? shortDate(g.homeDate) : i === 2 ? esc(g.homeTime) : esc(g.outTime)}</div>
          </div>`).join("")}</div>
      </div>
    </div>
    <div class="sheet-label">ARK 1 · BAGSIDE</div>
  </div>
  <div class="sheet single">
    <div class="bpp">
      <div class="bpp-main">
        <div class="bpp-head"><span class="a">${esc(g.airline)}</span><span class="t">${esc(t.ticketEn)}</span></div>
        <div class="bpp-route">
          <div>${route(g.fromCode, g.fromCity)}</div>
          <div class="bpp-line"><span>${t.icon}</span></div>
          <div style="text-align:right"><div class="bpp-code q">???</div><div class="bpp-city">${esc(t.secret)}</div></div>
        </div>
        <div class="bpp-grid">
          ${t.codes ? `${bf(t.holder, g.recipient.toUpperCase())}${bf(t.number, g.flightNo)}${bf("Dato", shortDate(g.outDate))}${bf(t.outTime, g.outTime)}
          ${bf(t.home, `${shortDate(g.homeDate)} ${g.homeTime}`)}${bf(t.seat, g.seat)}${bf(t.early, boardingTime(g.outTime))}${bf("Booking", g.bookingNumber)}`
          : `${bf(t.holder, g.recipient.toUpperCase())}${bf("Sammen med", g.giver.toUpperCase())}${bf("Dato", shortDate(g.outDate))}${bf(t.outTime, g.outTime)}
          ${bf(t.home, `${shortDate(g.homeDate)} ${g.homeTime}`)}${bf(t.early, boardingTime(g.outTime))}`}
        </div>
        <div class="bpp-foot"><span>${esc(t.checkin.toUpperCase())} PÅKRÆVET · SCAN QR-KODEN</span><span>${esc(t.codes ? g.bookingNumber : shortDate(g.outDate))}</span></div>
      </div>
      <div class="bpp-stub">
        <div><label>${esc(t.checkin)}</label><b>Scan mig</b></div>
        <div class="qr">${qrSvg}</div>
        ${t.codes ? `<div><label>Booking</label><b>${esc(g.bookingNumber)}</b></div>` : `<div><label>${esc(t.holder)}</label><b>${esc(g.recipient.toUpperCase())}</b></div>`}
      </div>
    </div>
    <div class="cut" style="top:47mm;left:23.5mm">✂ KLIP LANGS DEN STIPLEDE LINJE</div>
    <div class="sheet-label">ARK 2</div>
  </div>`;
}

async function build(f) {
  const n = derivedNumbers(f);
  const flightNo = n.flightNo;
  const salt = randomCode(10);
  // Offentlig del som array for at spare plads i QR-koden
  const task = f.photoTask.trim();
  const pub = [
    f.recipient.trim(), f.giver.trim(), f.airline.trim(), flightNo,
    f.fromCode.toUpperCase(), f.fromCity.trim(), f.outDate, f.outTime, f.homeDate, f.homeTime,
    n.seat, n.giverSeat, f.hints.map((x) => x.trim()),
    task === DEFAULT_PHOTO_TASK ? 0 : task, salt,
    n.bookingNumber ? await hashAnswer(salt, n.bookingNumber) : 0, n.passportNumber ? await hashAnswer(salt, n.passportNumber) : 0,
    await Promise.all(f.travelWith.map((a) => hashAnswer(salt, a))),
    f.template || "fly",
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
    if (!CONFIG.skipPayment) {
      // Spørg Supabase, som spørger Stripe, om betalingen er gennemført, og registrér gaven.
      $("#app").innerHTML = `<div class="panel"><p class="muted">Bekræfter betalingen…</p></div>`;
      let r;
      try { r = await callFunction(CONFIG.supabaseFunctions, "verify-payment", { session_id: params.get("betalt"), gift_hash: await giftHash(result.url) }); }
      catch { return fail("Ingen forbindelse", "Vi kunne ikke bekræfte betalingen. Tjek internetforbindelsen, og genindlæs siden. Du bliver ikke trukket igen."); }
      if (!r.ok) return fail(...verifyError(r.reason));
    }
    localStorage.setItem(RESULT_KEY, JSON.stringify(result));
    history.replaceState(null, "", "gave.html");
  }
  if (!f) return fail("Ingen gave fundet", "Formularens data mangler i denne browser.");

  const n = derivedNumbers(f);
  const g = {
    recipient: f.recipient.trim(), giver: f.giver.trim(), airline: f.airline.trim(), flightNo: result.flightNo,
    recipientAge: f.recipientAge, passportNumber: n.passportNumber, bookingNumber: n.bookingNumber,
    fromCode: f.fromCode.toUpperCase(), fromCity: f.fromCity.trim(), outDate: f.outDate, outTime: f.outTime,
    homeDate: f.homeDate, homeTime: f.homeTime, seat: n.seat, issued: result.issued,
    template: f.template || "fly",
  };
  const t = theme(g.template);
  applyColors(t);
  const qr = await qrFor(result.url);

  $("#app").innerHTML = `
    ${CONFIG.paymentLink && !CONFIG.skipPayment ? "" : `<div class="notice warn">Testtilstand: betaling er slået fra, så gaven er genereret uden betaling.</div>`}
    <div class="eyebrow">Tak for din bestilling</div>
    <h1 style="font-size:2.6rem">Gaven til ${esc(g.recipient)} er klar</h1>
    <p class="muted">${esc(t.out)} ${longDate(g.outDate)} kl. ${esc(g.outTime)}. Gaven er gemt i denne browser. Download den som PDF, eller print den direkte.</p>
    <div class="panel" style="margin-top:24px">
      <h3>1. Download og print ${esc(t.g.ticketDef)} og ${esc(t.g.passDef)}</h3>
      <p class="muted">Tre A4-sider i liggende format. Print 100 % (faktisk størrelse), dobbeltsidet med “vend på kort kant”. Tag en prøveudskrift på almindeligt papir, og brug derefter tykt papir (160–200 g).</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary" id="pdf">Download PDF</button>
        <button class="btn btn-ghost" id="print">Print direkte</button>
      </div>
      <p class="muted" id="pdfStatus" style="margin-top:10px;font-size:.88rem" hidden></p>
    </div>
    <div class="panel" style="margin-top:18px">
      <h3>2. Check-in-siden</h3>
      <p class="muted">QR-koden på ${esc(t.g.ticketDef)} fører hertil. Hele gaven ligger krypteret i linket, så del det kun med modtageren.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn btn-ghost" href="${esc(result.url)}" target="_blank" rel="noopener">Prøv check-in</a>
        <button class="btn btn-ghost" id="copy">Kopiér link</button>
      </div>
      <p class="muted" style="margin-top:12px;font-size:.88rem">Siden husker intet, så modtageren starter altid forfra, selvom du har prøvet den.</p>
    </div>
    <div class="panel" style="margin-top:18px">
      <h3>3. Giv gaven</h3>
      <ul class="checklist" style="margin:8px 0 0">
        <li>Klip ${esc(t.g.ticketDef)} ud langs den stiplede linje.</li>
        <li>Fold ${esc(t.g.passDef)} på midten, så siden med ${t.portraitDef} er første side.</li>
        <li>${t.codes ? "Giv begge dele samtidig: bookingnummeret og pasnummeret skal bruges ved check-in." : "Giv begge dele samtidig."}</li>
      </ul>
    </div>
    <div class="panel" style="margin-top:18px">
      <h3>Lav en ny gave</h3>
      <p class="muted">Gaven her bliver slettet fra browseren, når du starter en ny. Download PDF'en først.</p>
      <button class="btn btn-ghost" id="reset">Start en ny gave</button>
    </div>
    <h3 style="margin-top:40px">Forhåndsvisning af printfilen</h3>`;
  $("#sheets").innerHTML = sheets(g, photo, qr.svg);
  $("#sheets").dataset.modules = qr.modules;
  $("#sheets").dataset.version = qr.version;
  $("#print").onclick = () => print();
  $("#pdf").onclick = () => downloadPdf(g, t);
  $("#copy").onclick = async () => { await navigator.clipboard.writeText(result.url); $("#copy").textContent = "Kopieret"; };
  $("#reset").onclick = () => {
    if (!confirm("Slet denne gave fra browseren og start en ny?")) return;
    [DRAFT_KEY, PHOTO_KEY, RESULT_KEY].forEach((k) => localStorage.removeItem(k));
    location.href = "lav.html";
  };
}

main().catch((e) => fail("Noget gik galt", esc(e.message)));

function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const el = document.createElement("script");
    el.src = src; el.onload = res; el.onerror = () => rej(new Error("Kunne ikke hente " + src));
    document.head.appendChild(el);
  });
}

async function downloadPdf(g, t) {
  const btn = $("#pdf"), status = $("#pdfStatus");
  btn.disabled = true; status.hidden = false;
  const root = document.querySelector(".print-root");
  try {
    status.textContent = "Forbereder PDF…";
    await Promise.all([loadScript("assets/vendor/jspdf.umd.min.js"), loadScript("assets/vendor/html2canvas-pro.min.js")]);
    await document.fonts.ready;
    root.classList.add("capturing");
    const pages = [...document.querySelectorAll("#sheets .sheet")];
    const pdf = new window.jspdf.jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
    for (let i = 0; i < pages.length; i++) {
      status.textContent = `Laver side ${i + 1} af ${pages.length}…`;
      const canvas = await window.html2canvas(pages[i], { scale: 3, backgroundColor: "#ffffff", useCORS: true, logging: false, windowWidth: 1400 });
      if (i) pdf.addPage("a4", "landscape");
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 297, 210, undefined, "FAST");
    }
    const name = `${t.ticket}-${g.recipient}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    pdf.save(`${name || "gave"}.pdf`);
    status.textContent = "PDF'en er gemt. Print den i 100 % (faktisk størrelse).";
  } catch (e) {
    console.error(e);
    status.textContent = "PDF'en kunne ikke laves i denne browser. Brug “Print direkte” og vælg “Gem som PDF”.";
  } finally {
    root.classList.remove("capturing");
    btn.disabled = false;
  }
}

function verifyError(reason) {
  switch (reason) {
    case "not_paid": return ["Betalingen er ikke gennemført", "Stripe har ikke bekræftet betalingen endnu. Vent et øjeblik, og genindlæs siden."];
    case "limit_reached": return ["Gaven er allerede lavet", "Der er allerede lavet det maksimale antal gaver for denne betaling. Kontakt os, hvis det er en fejl."];
    case "unknown_session": case "wrong_product": case "bad_input": return ["Betalingen blev ikke fundet", "Vi kan ikke finde en betaling, der passer til dette link. Kontakt os, hvis du har betalt."];
    default: return ["Noget gik galt", "Vi kunne ikke bekræfte betalingen lige nu. Genindlæs siden om lidt. Du bliver ikke trukket igen."];
  }
}
