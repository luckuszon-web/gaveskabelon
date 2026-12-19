import { CONFIG } from "./config.js";
import { theme, applyColors, designed, cleanDesign } from "./themes.js";
import { sheets } from "./sheets.js";
import { cleanStamp } from "./motifs.js";
import { SILHOUETTE } from "./examples.js";
import { imageRef, extrasOf, IMAGE_ID_RE, giftHash, callFunction, derivedNumbers, packGift, hashAnswer, DEFAULT_PHOTO_TASK, randomCode, shortDate, longDate, boardingTime, esc, safeUrl, DRAFT_KEY, PHOTO_KEY, RESULT_KEY, STAMP_KEY, imageSrc } from "./core.js";

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

function fail(title, text) {
  $("#app").innerHTML = `<div class="panel"><h2>${title}</h2><p class="muted">${text}</p><a href="lav.html" class="btn btn-ghost">Til formularen</a></div>`;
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
    cleanDesign(f.design),
  ];
  // Indeks 20 (valgfri): [klasse, hilsen, bagsidetekst]. Udelades, når intet er valgt, så QR-koden ikke vokser.
  const ex = extrasOf(f);
  if (ex.tc || ex.tn || ex.pb) pub.push([ex.tc, ex.tn, ex.pb]);
  const reveal = {
    dc: f.destCode.toUpperCase(), dy: f.destCity.trim(), hn: f.hotelName.trim(), hd: f.hotelDesc.trim(),
    l: f.letter.trim(),
    p: f.packing.split("\n").map((x) => x.replace(/^[-•*]\s*/, "").trim()).filter(Boolean),
    s: f.sights.map((x) => x.trim()),
    hi: f.hotelImages.map(imageRef).filter(Boolean),
    ci: f.cityImages.map(imageRef).filter(Boolean),
  };
  const st = (f.stampArt || []).map(cleanStamp);
  if (st.some(Boolean)) reveal.st = st;
  if (f.revealHead) reveal.e = Number(f.revealHead);
  if (f.revealFx) reveal.fx = Number(f.revealFx);
  const payload = await packGift(pub, reveal, [f.destCity, ...f.passwords]);
  const url = (CONFIG.checkinUrl || new URL("checkin.html", location.href).href) + "#" + payload;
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
      try { r = await callFunction(CONFIG.supabaseFunctions, "verify-payment", { session_id: params.get("betalt"), gift_hash: await giftHash(result.url), image_ids: [...f.hotelImages, ...f.cityImages, ...(f.stampArt || []).map((x) => cleanStamp(x).slice(2))].filter((x) => IMAGE_ID_RE.test(x)) }); }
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
    homeDate: f.homeDate, homeTime: f.homeTime, seat: n.seat, issued: f.giftDate || result.issued,
    template: f.template || "fly", ...extrasOf(f),
    stampArt: (f.stampArt || []).map(cleanStamp), stampImgs: stampImages(f),
  };
  const t = designed(theme(g.template), f.design);
  applyColors(t);
  const qr = await qrFor(result.url);

  $("#app").innerHTML = `
    ${CONFIG.paymentLink && !CONFIG.skipPayment ? "" : `<div class="notice warn">Testtilstand: betaling er slået fra, så gaven er genereret uden betaling.</div>`}
    <div class="eyebrow">Tak for din bestilling</div>
    <h1 style="font-size:2.6rem">Gaven til ${esc(g.recipient)} er klar</h1>
    <p class="muted">${esc(t.out)} ${longDate(g.outDate)} kl. ${esc(g.outTime)}. Gaven er gemt i denne browser. Download den som PDF, eller print den direkte.</p>
    <div class="panel" style="margin-top:24px">
      <h3>1. Download og print ${esc(t.g.ticketDef)} og ${esc(t.g.passDef)}</h3>
      <p class="muted">Tre A4-sider i liggende format, i ægte størrelse: passet bliver 12,5 × 8,8 cm og ${esc(t.g.ticketDef)} cirka 20 × 8 cm. Print 100 % (faktisk størrelse), dobbeltsidet med “vend på kort kant”. Tag en prøveudskrift på almindeligt papir, og brug derefter tykt papir (160–200 g).</p>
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
        <a class="btn btn-ghost" id="mailMe" href="${esc(mailMe(g, result.url))}">Send linket til mig selv</a>
      </div>
      <p class="muted" style="margin-top:12px;font-size:.88rem">Gaven ligger kun i denne browser. Send linket til dig selv, og gem PDF'en, så du ikke mister gaven, hvis du lukker siden.</p>
      <p class="muted" style="margin-top:12px;font-size:.88rem">Siden husker intet, så modtageren starter altid forfra, selvom du har prøvet den.</p>
    </div>
    <div class="panel" style="margin-top:18px">
      <h3>3. Giv gaven</h3>
      <ul class="checklist" style="margin:8px 0 0">
        <li>Klip ${esc(t.g.ticketDef)} ud langs den stiplede linje.</li>
        <li>Klip ${esc(t.g.passDef)} ud ved hjørnemærkerne, og fold det ved mærkerne på midten, så siden med ${t.portraitDef} er første side.</li>
        <li>${t.codes ? "Giv begge dele samtidig: bookingnummeret og pasnummeret skal bruges ved check-in." : "Giv begge dele samtidig."}</li>
      </ul>
    </div>
    <div class="panel" style="margin-top:18px">
      <h3>Lav en ny gave</h3>
      <p class="muted">Gaven her bliver slettet fra browseren, når du starter en ny. Download PDF'en først.</p>
      <button class="btn btn-ghost" id="reset">Start en ny gave</button>
    </div>
    <h3 style="margin-top:40px">Forhåndsvisning af printfilen</h3>`;
  $("#sheets").innerHTML = sheets(g, photo || SILHOUETTE, qr.svg, t);
  frameSheets($("#sheets"));
  $("#sheets").dataset.modules = qr.modules;
  $("#sheets").dataset.version = qr.version;
  $("#print").onclick = () => print();
  $("#pdf").onclick = () => downloadPdf(g, t);
  $("#copy").onclick = async () => { await navigator.clipboard.writeText(result.url); $("#copy").textContent = "Kopieret"; };
  $("#reset").onclick = () => {
    if (!confirm("Slet denne gave fra browseren og start en ny?")) return;
    [DRAFT_KEY, PHOTO_KEY, RESULT_KEY, STAMP_KEY].forEach((k) => localStorage.removeItem(k));
    location.href = "lav.html";
  };
}

main().catch((e) => fail("Noget gik galt", esc(e.message)));

// Hvert ark tegnes i fast størrelse og skaleres som et billede efter containerens bredde.
// Etiketter og klippetekst står uden for arket, så de aldrig dækker designet og ikke kommer med i print.
const SHEET_W = 1123, SHEET_H = 794;
function frameSheets(root) {
  root.querySelectorAll(".sheet").forEach((sh) => {
    const fig = document.createElement("figure");
    fig.className = "sheet-fig";
    fig.innerHTML = `<figcaption class="sheet-label">${esc(sh.dataset.label || "")}</figcaption><div class="sheet-box"></div>${sh.dataset.note ? `<p class="sheet-note">${esc(sh.dataset.note)}</p>` : ""}`;
    sh.replaceWith(fig);
    fig.querySelector(".sheet-box").append(sh);
  });
  const fit = () => root.querySelectorAll(".sheet-box").forEach((box) => {
    const k = Math.min(1, box.clientWidth / SHEET_W);
    box.style.height = `${SHEET_H * k}px`;
    box.firstElementChild.style.transform = `scale(${k})`;
  });
  fit();
  new ResizeObserver(fit).observe(root);
}

function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const el = document.createElement("script");
    el.src = src; el.onload = res; el.onerror = () => rej(new Error("Kunne ikke hente " + src));
    document.head.appendChild(el);
  });
}

// Mail til giveren selv med check-in-linket. Intet sendes via os: mailen åbnes i brugerens eget mailprogram.
function mailMe(g, url) {
  const subject = `Check-in-link til gaven til ${g.recipient}`;
  const body = `Her er check-in-linket til gaven til ${g.recipient}:\n\n${url}\n\nQR-koden på billetten fører til dette link. Del det kun med modtageren.\nGem også PDF'en med billet og pas. Den kan ikke hentes igen fra linket.`;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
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

// Stempelfotos: brug den lokale kopi (hurtigst og sikrest til PDF), ellers billedet fra lageret.
function stampImages(f) {
  let local = [];
  try { local = JSON.parse(localStorage.getItem(STAMP_KEY) || "[]"); } catch {}
  return (f.stampArt || []).map((x, i) => {
    const v = cleanStamp(x);
    return v.startsWith("i:") ? local[i] || imageSrc(v.slice(2), CONFIG.imageBase) : "";
  });
}
