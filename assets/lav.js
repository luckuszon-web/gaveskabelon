import { CONFIG } from "./config.js";
import { DEFAULT_PHOTO_TASK, derivedNumbers, normalize, longDate, esc, safeUrl, imageRef, imageSrc, DRAFT_KEY, PHOTO_KEY, RESULT_KEY } from "./core.js";
import { THEMES, theme, applyColors, designed, cleanDesign, PALETTES, FONTS, ICONS, STAMP_SETS, PATTERNS } from "./themes.js";
import { sheets } from "./sheets.js";

function initial() {
  return {
    template: "fly",
    recipient: "", giver: "", recipientAge: "", travelWith: [],
    airline: "",
    fromCode: "CPH", fromCity: "København",
    outDate: "", outTime: "", homeDate: "", homeTime: "",
    destCode: "", destCity: "", passwords: [], hints: ["", "", ""],
    hotelName: "", hotelDesc: "", letter: "", packing: "", sights: ["", "", "", ""],
    hotelImages: ["", "", ""], cityImages: ["", "", ""],
    photoTask: DEFAULT_PHOTO_TASK,
    design: [0, 0, 0, 0, 0],
  };
}

let f = initial();
let photo = "";
let step = 0;
let error = "";
const confirmed = { photo: false, hints: false };

try {
  const d = localStorage.getItem(DRAFT_KEY);
  if (d) f = { ...initial(), ...JSON.parse(d) };
  photo = localStorage.getItem(PHOTO_KEY) || "";
} catch {}
const qs = new URLSearchParams(location.search);
const cancelled = qs.has("annulleret");
if (THEMES[qs.get("skabelon")]) setTemplate(qs.get("skabelon"));

f.design = cleanDesign(f.design);
const T = () => designed(theme(f.template), f.design);
const steps = () => ["Skabelon", "Jer to", T().codes ? "Rejsen" : "Tid og sted", T().to, "Afsløringen", "Billeder", "Tjek og betal"];

function save() {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(f)); } catch {}
}

function setTemplate(id) {
  const old = theme(f.template);
  const t = theme(id);
  f.template = id;
  // Skift standardværdier, hvis kunden ikke selv har rettet dem
  if (f.fromCity === old.fromPh[1] || !f.fromCity) f.fromCity = t.fromPh[1];
  if (f.fromCode === old.fromPh[0] || !f.fromCode) f.fromCode = t.fromPh[0];
  if (old.providerSuffix && f.airline.endsWith(" " + old.providerSuffix)) f.airline = f.airline.slice(0, -old.providerSuffix.length) + t.providerSuffix;
  save();
}

function getK(k) {
  const [a, i] = k.split(".");
  return i === undefined ? f[a] : f[a][Number(i)];
}
function setK(k, v) {
  const [a, i] = k.split(".");
  if (i === undefined) f[a] = v; else f[a][Number(i)] = v;
  save();
}

const input = (k, o = {}) =>
  `<input data-k="${k}" value="${esc(getK(k))}" ${o.type ? `type="${o.type}"` : ""} ${o.ph ? `placeholder="${esc(o.ph)}"` : ""} ${o.cls ? `class="${o.cls}"` : ""} ${o.max ? `maxlength="${o.max}"` : ""} ${o.upper ? "data-upper" : ""} ${o.style ? `style="${o.style}"` : ""}>`;
const field = (label, inner, help = "", style = "") =>
  `<div class="field" ${style ? `style="${style}"` : ""}><label>${label}</label>${inner}${help ? `<div class="help">${help}</div>` : ""}</div>`;
const chips = (k, ph) => `
  <div data-chips="${k}">
    <div style="display:flex;gap:8px"><input placeholder="${esc(ph)}" data-chip-input>
    <button type="button" class="btn btn-ghost" style="padding:10px 18px" data-chip-add>Tilføj</button></div>
    ${f[k].length ? `<div class="chips" style="margin-top:10px">${f[k].map((x, i) => `<span class="chip">${esc(x)}<button type="button" data-chip-del="${i}" aria-label="Fjern">✕</button></span>`).join("")}</div>` : ""}
  </div>`;

function spoilers() {
  const terms = new Set();
  [f.destCity, T().codes ? f.destCode : "", f.hotelName, ...f.passwords].forEach((t) => {
    t.split(/[\s,/-]+/).concat([t]).map(normalize).filter((w) => w.length >= 3).forEach((w) => terms.add(w));
  });
  f.sights.forEach((s) => s.split(/[\s,/-]+/).map(normalize).filter((w) => w.length >= 5).forEach((w) => terms.add(w)));
  const visible = [
    [`${T().g.providerGen} navn`, f.airline], ["Foto-opgaven", f.photoTask], ["Modtagerens navn", f.recipient],
    ["Giverens navn", f.giver], [T().from, `${f.fromCode} ${f.fromCity}`],
    ...f.hints.map((h, i) => [`Hint ${i + 1}`, h]),
  ];
  const found = new Set();
  for (const [label, text] of visible) {
    const words = String(text).split(/[\s,.!?/-]+/).map(normalize);
    const joined = normalize(text);
    for (const t of terms) if (words.includes(t) || (t.length >= 5 && joined.includes(t))) found.add(`${label} indeholder “${t}”`);
  }
  return [...found];
}

function validate(s) {
  if (CONFIG.testMode) return "";
  const t = T();
  const need = (c, m) => (c ? "" : m);
  switch (s) {
    case 1: return need(f.recipient.trim(), "Skriv modtagerens navn.") || need(f.giver.trim(), "Skriv dit navn.") ||
      need(f.travelWith.length, "Tilføj mindst ét svar på “Hvem skal du afsted med?”.");
    case 2: return need(f.airline.trim(), `Giv ${t.g.providerDef} et navn.`) || (t.codes ? need(/^[A-Z]{3}$/i.test(f.fromCode), "Lufthavnskoden skal være 3 bogstaver, fx CPH.") : "") ||
      need(f.fromCity.trim(), `Udfyld “${t.from}”.`) || need(f.outDate && f.outTime, `Udfyld dato og tid for ${t.out.toLowerCase()}.`) ||
      need(f.homeDate && f.homeTime, `Udfyld dato og tid for ${t.home.toLowerCase()}.`) || need(f.homeDate >= f.outDate, `${t.home} ligger før ${t.out.toLowerCase()}.`);
    case 3: return (t.codes ? need(/^[A-Z]{3}$/i.test(f.destCode), "Destinationens lufthavnskode skal være 3 bogstaver, fx LIS.") : "") ||
      need(f.destCity.trim(), `Udfyld “${t.to}”.`) || need(f.hints.every((h) => h.trim()), "Skriv alle tre hints.");
    case 4: return need(f.hotelName.trim(), `Udfyld “${t.stay}”.`) || need(f.letter.trim().length > 20, "Skriv et brev til modtageren.") ||
      need(f.sights.every((s) => s.trim()), `Skriv ${t.highlights.toLowerCase()} til stemplerne.`) ||
      need(f.letter.length <= 600, "Brevet må højst være 600 tegn, så QR-koden kan scannes.");
    case 5: return need(!uploading.size, "Vent et øjeblik, til billederne er uploadet.") || need(photo, `Tilføj et ${t.portrait} af modtageren.`);
    default: return "";
  }
}

/* ---------- Pasfotoets kvalitet ---------- */
// Fotoet printes 48 × 62 mm. Under ca. 150 dpi bliver det tydeligt uskarpt, 300 dpi er optimalt.
let photoInfo = null;
async function measurePhoto() {
  if (!photo) { photoInfo = null; return; }
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = photo; });
    const ratio = 48 / 62;
    const cropH = img.width / img.height > ratio ? img.height : img.width / ratio;
    photoInfo = { w: img.width, h: img.height, dpi: Math.round(cropH / (62 / 25.4)) };
  } catch { photoInfo = null; }
}
function photoWarn() {
  if (!photoInfo || photoInfo.dpi >= 200) return "";
  return photoInfo.dpi < 150
    ? `Fotoet har for lav opløsning til print og bliver uskarpt. Brug et større billede, helst mindst 600 × 800 pixel.`
    : `Fotoet er lidt lille og kan blive en anelse uskarpt på print. Et større billede giver det skarpeste resultat.`;
}
function photoNotice() {
  if (!photoInfo) return "";
  if (photoInfo.dpi >= 200) return `<div class="help" style="color:#2f7d4f">✓ God kvalitet til print (${photoInfo.w} × ${photoInfo.h} pixel).</div>`;
  return `<div class="notice ${photoInfo.dpi < 150 ? "warn" : ""}" style="margin-top:10px">${photoWarn()} Dit billede er ${photoInfo.w} × ${photoInfo.h} pixel.</div>`;
}

/* ---------- Upload af billeder til afsløringen ---------- */
const uploading = new Map(); // "felt.plads" -> lokal forhåndsvisning
let uploadErr = "";

function gallery(k, label, help) {
  const slots = f[k].map((v, i) => {
    const key = `${k}.${i}`;
    if (uploading.has(key)) return `<div class="up-slot busy"><img src="${uploading.get(key)}" alt=""><span>Uploader…</span></div>`;
    const src = v.trim() ? imageSrc(imageRef(v), CONFIG.imageBase) : "";
    if (src) return `<div class="up-slot"><img src="${esc(src)}" alt="" referrerpolicy="no-referrer"><button type="button" class="up-del" data-up-del="${key}" aria-label="Fjern billede">✕</button></div>`;
    return `<button type="button" class="up-slot empty" data-up-add="${key}"><span>+ Tilføj billede</span></button>`;
  }).join("");
  return `<div class="field"><label>${label}</label><div class="up-grid">${slots}</div>
    <div class="help">${help} Billeder fra telefonen eller computeren. De gøres mindre automatisk.</div></div>`;
}

async function toJpegBlob(file) {
  for (const [max, q] of [[1600, 0.82], [1280, 0.75], [1000, 0.7]]) {
    const url = await downscale(file, max, q);
    const blob = await (await fetch(url)).blob();
    if (blob.size <= 950 * 1024) return { blob, url };
  }
  throw new Error("Billedet er for stort.");
}

async function uploadImage(key, file) {
  const [k, i] = key.split(".");
  uploadErr = "";
  try {
    const { blob, url } = await toJpegBlob(file);
    uploading.set(key, url); render();
    const r = await fetch(`${CONFIG.supabaseFunctions}/upload-image`, { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.id) throw new Error(data.reason === "rate" ? "Du har uploadet mange billeder på kort tid. Vent lidt, og prøv igen." : "Billedet kunne ikke uploades. Prøv igen.");
    f[k][Number(i)] = data.id; save();
  } catch (e) {
    uploadErr = e.message || "Billedet kunne ikke uploades. Prøv igen.";
  } finally {
    uploading.delete(key); render();
  }
}

function stepHtml() {
  const t = T();
  switch (step) {
    case 0: return `
      <h2>Vælg skabelon</h2>
      <p class="muted">Alle skabeloner har samme forløb: en printet billet og et pas, og en online check-in, hvor overraskelsen først afsløres til sidst.</p>
      <div class="templates">${Object.values(THEMES).map((x) => `
        <button type="button" class="tpl ${x.id === f.template ? "on" : ""}" data-tpl="${x.id}" style="--c:${x.colors.main};--a:${x.colors.accent}">
          <span class="tpl-ic">${x.icon}</span><b>${x.name}</b><span>${x.pitch}</span>
        </button>`).join("")}</div>
      <p class="help" style="margin-top:16px">Se, hvordan gaven ser ud, og tilpas farver, skrift og symboler i forhåndsvisningen. Den følger dig hele vejen, og du kan ændre designet når som helst.</p>`;
    case 1: return `
      <h2>Hvem er gaven til?</h2>
      <p class="muted">Navnene står på ${t.g.ticketDef}, ${t.g.passDef} og check-in-siden. Skriv dem præcis, som de skal stå.</p>
      <div class="row2">${field("Modtagerens fornavn", input("recipient", { ph: "Sofie" }))}${field("Dit fornavn", input("giver", { ph: "Emil" }))}</div>
      ${field("Modtagerens alder (valgfri)", input("recipientAge", { ph: "29", max: 3, style: "max-width:140px" }), `Står på ${t.g.passDef}s personside.`)}
      ${field("Svar på sikkerhedsspørgsmålet “Hvem skal du afsted med?”", chips("travelWith", "Fx dit navn eller kælenavn"), "Tilføj alle de svar, der skal godkendes, fx “Emil” og “Emse”. Store/små bogstaver er ligegyldige.")}`;
    case 2: return `
      <h2>${t.codes ? "Rejsens detaljer" : "Tid og sted"}</h2>
      <p class="muted">Det her står på ${t.g.ticketDef}. ${t.g.toDef[0].toUpperCase() + t.g.toDef.slice(1)} kommer i næste trin. Det holdes hemmeligt.</p>
      ${field(`${t.g.providerGen} navn`, input("airline", { ph: t.providerPh }), "Laves automatisk ud fra dit navn. Ret det, hvis du vil.")}
      ${t.codes ? `<div class="row3">${field("Fra (kode)", input("fromCode", { cls: "mono", upper: 1, max: 3 }))}${field("Fra (by)", input("fromCity"), "", "grid-column:span 2")}</div>`
        : field(t.from, input("fromCity", { ph: t.fromPh[1] }), "Fx jeres by eller “Hjemme”. Må ikke afsløre noget.")}
      <div class="row2">${field(`${t.out}, dato`, input("outDate", { type: "date" }))}${field(`${t.out}, tidspunkt`, input("outTime", { type: "time" }))}</div>
      <div class="row2">${field(`${t.home}, dato`, input("homeDate", { type: "date" }))}${field(`${t.home}, tidspunkt`, input("homeTime", { type: "time" }))}</div>`;
    case 3: return `
      <h2>Det hemmelige: ${t.g.toDef}</h2>
      <div class="notice">🔒 Alt fra nu af krypteres i din browser med kodeordet. Ingen andre kan se det.</div>
      ${t.codes ? `<div class="row3">${field("Destination (kode)", input("destCode", { cls: "mono", upper: 1, max: 3, ph: t.toPh[0] }))}${field("Destination (by)", input("destCity", { ph: t.toPh[1] }), "", "grid-column:span 2")}</div>`
        : field(t.to, input("destCity", { ph: t.toPh[1] }), "Det, modtageren skal gætte, og som vises stort ved afsløringen.")}
      ${field("Ekstra svar, der også skal godkendes", chips("passwords", t.passwordsPh), `Svaret ovenfor godkendes altid. Tilføj andre stavemåder eller ord, modtageren kan gætte.`)}
      ${field("Hint 1 (sværest)", input("hints.0", { ph: t.hintsPh[0] }))}
      ${field("Hint 2", input("hints.1", { ph: t.hintsPh[1] }))}
      ${field("Hint 3 (nemmest)", input("hints.2", { ph: t.hintsPh[2] }))}
      <div class="help">Hints vises ét ad gangen, så modtageren aldrig sidder fast.</div>`;
    case 4: return `
      <h2>Afsløringen</h2>
      <p class="muted">Det her ser modtageren først, når gåden er løst.</p>
      <div class="row2">${field(t.stay, input("hotelName", { ph: t.stayPh[0] }))}${field(`Kort om ${t.g.stayDef}`, input("hotelDesc", { ph: t.stayPh[1] }))}</div>
      ${field("Dit brev", `<textarea data-k="letter" maxlength="600" style="min-height:180px" placeholder="Kære ${esc(f.recipient || "…")},">${esc(f.letter)}</textarea>`, "Dine egne ord, højst 600 tegn. Hele gaven gemmes i QR-koden, så kort er bedst.")}
      ${field("Pakkeliste (én ting pr. linje)", `<textarea data-k="packing" placeholder="${esc(t.packingPh).replace(/\n/g, "&#10;")}">${esc(f.packing)}</textarea>`)}
      ${field(`${t.highlights} (stempler I–IV)`, `<div class="row2">${[0, 1, 2, 3].map((i) => input(`sights.${i}`, { ph: t.highlightsPh[i] })).join("")}</div>`, "Stemplerne viser kun romertal og neutrale symboler. Navnene afsløres efter check-in.")}`;
    case 5: return `
      <h2>Billeder</h2>
      <div class="field"><label>${t.portrait[0].toUpperCase() + t.portrait.slice(1)} af modtageren</label>
        <div class="photo-pick">
          <div class="ph" id="photoBox" style="cursor:pointer">${photo ? `<img src="${photo}" alt="Foto">` : "+ Vælg foto"}</div>
          <div class="help" style="margin-top:0">Bruges kun i ${t.g.passDef} og forlader aldrig din computer. Et portræt, hvor ansigtet fylder godt, virker bedst. Billedet må ikke afsløre noget.</div>
        </div>
        ${photoNotice()}
        <input type="file" accept="image/*" id="photoInput" hidden>
      </div>
      ${gallery("hotelImages", `Billeder af ${t.g.stayDef} (valgfri)`, `Vises ved afsløringen sammen med navnet på ${t.g.stayDef}.`)}
      ${gallery("cityImages", `Billeder af ${t.g.toDef} (valgfri)`, "Giv modtageren et indtryk af det, der venter. Billederne vises først, når hemmeligheden er gættet.")}
      ${field("Foto-opgaven under check-in", input("photoTask"), `Modtageren tager et foto under check-in. Det kommer med på ${t.g.cardDef} og bliver på telefonen.`)}`;
    case 6: {
      const sp = spoilers();
      const row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
      const n = derivedNumbers(f);
      const imgs = [...f.hotelImages, ...f.cityImages].filter((u) => u.trim()).length;
      const route = t.codes ? `${esc(f.fromCode)} ${esc(f.fromCity)} → ${esc(f.destCode)} ${esc(f.destCity)}` : `${esc(f.fromCity)} → ${esc(f.destCity)}`;
      return `
      <h2>Tjek og betal</h2>
      ${sp.length ? `<div class="notice warn"><b>Mulige spoilere.</b> Det her ser modtageren før afsløringen:<ul style="margin:8px 0 0;padding-left:20px">${sp.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>`
        : `<div class="notice ok">Automatisk spoiler-tjek: ingen tekster før afsløringen afslører hemmeligheden.</div>`}
      ${CONFIG.skipPayment ? "" : `<div class="field">
        <label style="font-weight:400;display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-confirm="photo" style="width:auto;margin-top:4px" ${confirmed.photo ? "checked" : ""}> ${t.portraitDef[0].toUpperCase() + t.portraitDef.slice(1)} viser intet, der afslører hemmeligheden.</label>
        <label style="font-weight:400;display:flex;gap:10px;align-items:flex-start;margin-top:8px"><input type="checkbox" data-confirm="hints" style="width:auto;margin-top:4px" ${confirmed.hints ? "checked" : ""}> Det første hint er svært nok til, at det ikke afslører alt med det samme.</label>
      </div>`}
      <table class="summary"><tbody>
        ${row("Skabelon", `${t.icon} ${t.name}`)}
        ${row("Modtager", esc(f.recipient) + (f.recipientAge ? `, ${esc(f.recipientAge)} år` : ""))}
        ${row("Giver", esc(f.giver))}
        ${row(t.provider, esc(f.airline))}
        ${t.codes ? row("Booking / pas / sæde", `<span class="mono">${esc(n.bookingNumber)} / ${esc(n.passportNumber)} / ${esc(n.seat)}</span> <span class="muted">(automatisk)</span>`) : ""}
        ${row(t.codes ? "Rute" : "Fra → til", `${route} <span class="muted">(hemmelig)</span>`)}
        ${row(t.out, `${longDate(f.outDate)} kl. ${esc(f.outTime)}`)}
        ${row(t.home, `${longDate(f.homeDate)} kl. ${esc(f.homeTime)}`)}
        ${row("Godkendte svar", esc([f.destCity, ...f.passwords].join(", ")))}
        ${row(t.stay, esc(f.hotelName))}
        ${row("Billeder", String(imgs))}
        ${photoInfo ? row(t.photoTitle, photoInfo.dpi >= 200 ? "God kvalitet til print" : `<span style="color:#a3401f">${esc(photoWarn())}</span>`) : ""}
      </tbody></table>
      <p class="muted" style="margin-top:18px;font-size:.9rem">Bagefter får du printfilen og linket til check-in med det samme. Brug samme browser hele vejen.</p>`;
    }
  }
}

const $ = (s, r = document) => r.querySelector(s);

function render() {
  const s = steps();
  applyColors(T());
  $("#stepLabel").textContent = `Trin ${step + 1} af ${s.length} · ${s[step]}`;
  $("#progress").innerHTML = s.map((_, i) => `<span class="${i <= step ? "on" : ""}"></span>`).join("");
  $("#cancelNote").hidden = !(cancelled && step === 0);
  const last = step === s.length - 1;
  $("#panel").innerHTML = (CONFIG.testMode ? `<div class="notice warn" style="margin-bottom:18px">Testtilstand: du kan springe alle felter over. Tomme felter fyldes med eksempler, når gaven laves.</div>` : "") + stepHtml() + `
    <div class="err" id="err">${esc(error || (step === 5 ? uploadErr : ""))}</div>
    <div class="wiz-nav">
      ${step > 0 ? `<button type="button" class="btn btn-ghost" id="back">Tilbage</button>` : "<span></span>"}
      ${last ? `<button type="button" class="btn btn-primary" id="pay">${CONFIG.paymentLink && !CONFIG.skipPayment ? `Betal ${CONFIG.priceKr} kr.` : `Generér gaven (testtilstand)`}</button>`
        : `<button type="button" class="btn btn-primary" id="next">Næste</button>`}
    </div>`;
  bind();
  previewForStep();
}

function bind() {
  const panel = $("#panel");
  panel.querySelectorAll("[data-k]").forEach((el) => {
    el.addEventListener("input", () => {
      let v = el.value;
      if (el.hasAttribute("data-upper")) { v = v.toUpperCase(); el.value = v; }
      if (el.dataset.k === "recipientAge") { v = v.replace(/\D/g, ""); el.value = v; }
      setK(el.dataset.k, v);
      schedulePreview();
    });
  });
  panel.querySelectorAll("[data-tpl]").forEach((b) => (b.onclick = () => { setTemplate(b.dataset.tpl); render(); }));
  panel.querySelectorAll("[data-chips]").forEach((box) => {
    const k = box.dataset.chips;
    const inp = box.querySelector("[data-chip-input]");
    const add = () => {
      const t = inp.value.trim();
      if (t && !f[k].some((x) => normalize(x) === normalize(t))) { f[k].push(t); save(); }
      render();
      $(`[data-chips="${k}"] [data-chip-input]`)?.focus();
    };
    box.querySelector("[data-chip-add]").onclick = add;
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } });
    box.querySelectorAll("[data-chip-del]").forEach((b) => (b.onclick = () => { f[k].splice(Number(b.dataset.chipDel), 1); save(); render(); }));
  });
  panel.querySelectorAll("[data-confirm]").forEach((c) => (c.onchange = () => { confirmed[c.dataset.confirm] = c.checked; }));
  const pb = $("#photoBox");
  if (pb) {
    pb.onclick = () => $("#photoInput").click();
    $("#photoInput").onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      photo = await downscale(file, 1200, 0.85);
      try { localStorage.setItem(PHOTO_KEY, photo); } catch {}
      await measurePhoto();
      render();
    };
  }
  panel.querySelectorAll("[data-up-add]").forEach((b) => (b.onclick = () => {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/*";
    inp.onchange = () => inp.files?.[0] && uploadImage(b.dataset.upAdd, inp.files[0]);
    inp.click();
  }));
  panel.querySelectorAll("[data-up-del]").forEach((b) => (b.onclick = () => { const [k, i] = b.dataset.upDel.split("."); f[k][Number(i)] = ""; save(); render(); }));
  $("#back") && ($("#back").onclick = () => { error = ""; step--; render(); });
  $("#next") && ($("#next").onclick = next);
  $("#pay") && ($("#pay").onclick = pay);
}

function next() {
  document.querySelectorAll("[data-chips]").forEach((box) => {
    const t = box.querySelector("[data-chip-input]").value.trim();
    const k = box.dataset.chips;
    if (t && !f[k].some((x) => normalize(x) === normalize(t))) f[k].push(t);
  });
  error = validate(step);
  if (error) { render(); return; }
  if (step === 1 && !f.airline && f.giver.trim()) {
    const first = f.giver.trim().split(" ")[0];
    f.airline = `${first}${/[sxz]$/i.test(first) ? "'" : "s"} ${T().providerSuffix}`;
  }
  save();
  step++;
  render();
  scrollTo({ top: 0, behavior: "smooth" });
}

function pay() {
  if (!CONFIG.skipPayment && !(confirmed.photo && confirmed.hints)) {
    error = "Kryds de to punkter om spoilere af ovenfor, før du går videre.";
    render();
    return;
  }
  for (let s = 1; s < 6; s++) {
    const e = validate(s);
    if (e) { step = s; error = e; render(); return; }
  }
  if (CONFIG.testMode) fillExamples();
  save();
  localStorage.removeItem(RESULT_KEY);
  if (CONFIG.paymentLink && !CONFIG.skipPayment) location.href = CONFIG.paymentLink;
  else location.href = "gave.html?test=1";
}

async function downscale(file, max, quality) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", quality);
  } finally { URL.revokeObjectURL(url); }
}

$("#price").textContent = `${CONFIG.priceKr} kr.`;

// Eksempler i tomme felter: bruges i previewet og i testtilstand, når gaven laves.
function withExamples(src, t) {
  const e = structuredClone(src);
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const set = (k, v) => { if (!String(e[k] || "").trim()) e[k] = v; };
  set("recipient", "Sofie"); set("giver", "Emil");
  if (!e.travelWith.length) e.travelWith = [e.giver];
  const first = e.giver.trim().split(" ")[0];
  set("airline", `${first}${/[sxz]$/i.test(first) ? "'" : "s"} ${t.providerSuffix}`);
  set("fromCode", t.fromPh[0] || "CPH"); set("fromCity", t.fromPh[1] || "Hjemme");
  set("outDate", day(30)); set("outTime", "09:40"); set("homeDate", day(32)); set("homeTime", "18:00");
  set("destCode", t.toPh[0] || ""); set("destCity", t.toPh[1]);
  e.hints = e.hints.map((h, i) => h.trim() || t.hintsPh[i]);
  set("hotelName", t.stayPh[0]); set("hotelDesc", t.stayPh[1]);
  set("letter", `Kære ${e.recipient},\n\nGlæd dig. Det her bliver godt.\n\nKærlig hilsen ${e.giver}`);
  set("packing", t.packingPh);
  e.sights = e.sights.map((x, i) => x.trim() || t.highlightsPh[i]);
  return e;
}

// Kun i testtilstand: fyld tomme felter med eksempler, så gaven stadig kan laves og afprøves.
function fillExamples() { f = withExamples(f, T()); }

/* ---------- Live-preview og design-editor ---------- */
const MM = 96 / 25.4;
const PV_TABS = ["billet", "pas", "checkin"];
let pvTab = "billet", pvSide = "inde", pvTimer = 0, pvQr = "", lastStepTab = -1, pvMsg = null;

const SILHOUETTE = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e8ee"/><stop offset="1" stop-color="#c9d5df"/></linearGradient></defs><rect width="120" height="150" fill="url(#g)"/><circle cx="60" cy="58" r="25" fill="#8a9aa8"/><ellipse cx="60" cy="146" rx="46" ry="44" fill="#8a9aa8"/></svg>');

function previewData() {
  const t = T();
  const e = withExamples(f, t);
  const n = derivedNumbers(e);
  const g = {
    recipient: e.recipient.trim(), giver: e.giver.trim(), airline: e.airline.trim(), flightNo: n.flightNo,
    recipientAge: e.recipientAge, passportNumber: n.passportNumber, bookingNumber: n.bookingNumber,
    fromCode: e.fromCode.toUpperCase(), fromCity: e.fromCity.trim(), outDate: e.outDate, outTime: e.outTime,
    homeDate: e.homeDate, homeTime: e.homeTime, seat: n.seat, giverSeat: n.giverSeat, issued: new Date().toISOString().slice(0, 10),
    template: e.template, hints: e.hints, photoTask: e.photoTask || DEFAULT_PHOTO_TASK,
  };
  const reveal = {
    dc: e.destCode.toUpperCase(), dy: e.destCity.trim(), hn: e.hotelName.trim(), hd: e.hotelDesc.trim(), l: e.letter.trim(),
    p: e.packing.split("\n").map((x) => x.replace(/^[-•*]\s*/, "").trim()).filter(Boolean),
    s: e.sights.map((x) => x.trim()),
    hi: e.hotelImages.map(imageRef).filter(Boolean), ci: e.cityImages.map(imageRef).filter(Boolean),
  };
  return { t, g, reveal };
}

async function placeholderQr() {
  if (pvQr || !window.QRCode) return pvQr;
  pvQr = await QRCode.toString(new URL("checkin.html#eksempel", location.href).href, { errorCorrectionLevel: "L", margin: 0, type: "svg", color: { dark: "#1e2a44", light: "#ffffff" } });
  return pvQr;
}

function previewForStep() {
  const want = ["billet", "billet", "billet", "checkin", "checkin", "pas", "billet"][step];
  if (lastStepTab !== step) { lastStepTab = step; pvTab = want; if (want === "pas") pvSide = "inde"; }
  renderPreview();
}

function schedulePreview() {
  clearTimeout(pvTimer);
  pvTimer = setTimeout(renderPreview, 120);
}

const isMobile = () => matchMedia("(max-width: 1100px)").matches;
const isMini = () => isMobile() && !document.body.classList.contains("pv-show");
const fit = (w, h, bw, bh) => Math.max(0.05, Math.min(1, bw / w, bh / h));
const scaled = (inner, w, h, k) => `<div class="pv-scale" style="width:${w * k}px;height:${h * k}px"><div style="width:${w}px;height:${h}px;transform:scale(${k});transform-origin:0 0">${inner}</div></div>`;

const tabLabel = (t, id) => (id === "billet" ? t.ticket : id === "pas" ? t.pass : t.checkin);
const tabsHtml = (t) => PV_TABS.map((id) => `<button type="button" role="tab" aria-selected="${id === pvTab}" class="${id === pvTab ? "on" : ""}" data-pv="${id}">${esc(tabLabel(t, id))}</button>`).join("");
const sideHtml = () => pvTab !== "pas" ? "" : [["inde", "Inderside"], ["ude", "Forside og bagside"]]
  .map(([id, l]) => `<button type="button" class="${id === pvSide ? "on" : ""}" data-side="${id}" aria-pressed="${id === pvSide}">${l}</button>`).join("");

async function sheetHtml(t, g, bw, bh) {
  const tmp = document.createElement("div");
  tmp.innerHTML = sheets(g, photo || SILHOUETTE, await placeholderQr(), t);
  if (pvTab === "billet") { const w = 262 * MM, h = 104 * MM; return scaled(tmp.querySelector(".bpp").outerHTML, w, h, fit(w, h, bw, bh)); }
  const sh = tmp.querySelectorAll(".sheet")[pvSide === "inde" ? 1 : 0];
  sh.querySelector(".sheet-label")?.remove();
  const w = 297 * MM, h = 210 * MM;
  return scaled(sh.outerHTML, w, h, fit(w, h, bw, bh));
}

// Check-in-telefonen indlæses én gang og bliver liggende, så fanen skifter med det samme.
function ensurePhone(host, id) {
  let ph = document.getElementById(id);
  if (!ph) {
    host.insertAdjacentHTML("beforeend", `<div class="pv-phone" id="${id}"><iframe src="checkin.html?preview" title="Check-in-siden" tabindex="-1"></iframe></div>`);
    ph = document.getElementById(id);
  }
  return ph;
}
// skip = antal pixel af check-in-siden, der springes over i toppen (i det lille mobil-preview ses afsløringen direkte)
function sizePhone(ph, k, capH = Infinity, skip = 0) {
  ph.style.width = `${390 * k + 16}px`;
  ph.style.height = `${Math.min((740 - skip) * k + 16, capH)}px`;
  ph.querySelector("iframe").style.transform = `scale(${k}) translateY(${-skip}px)`;
}
const postPreview = (win) => { if (pvMsg && win) win.postMessage(pvMsg, location.origin); };

function noteText(t) {
  if (pvTab === "checkin") return "Sådan ser check-in-siden ud til sidst, når hemmeligheden er afsløret.";
  if (pvTab === "billet") return `${t.ticket} printes på A4 og klippes ud. QR-koden fører til check-in.`;
  return `${t.pass} printes dobbeltsidet på A4 og foldes på midten.${photoWarn() ? " " + photoWarn() : ""}`;
}

async function renderPreview() {
  const stage = $("#pvStage");
  if (!stage) return;
  const { t, g, reveal } = previewData();
  pvMsg = { type: "preview", tpl: f.template, design: f.design, g, reveal, photo: photo || SILHOUETTE };
  $("#pvTabs").innerHTML = tabsHtml(t);
  $("#pvSub").innerHTML = sideHtml();
  $("#pvSub").hidden = pvTab !== "pas";
  const mini = isMini();
  const bw = Math.max(200, stage.clientWidth - 20);
  const bh = mini ? Math.min(190, innerHeight * 0.24) : pvTab === "checkin" ? Math.min(600, innerHeight * 0.62) : Infinity;

  let view = $("#pvView");
  if (!view) { stage.insertAdjacentHTML("afterbegin", `<div class="pv-view" id="pvView"></div>`); view = $("#pvView"); }
  const phone = ensurePhone(stage, "pvPhone");
  if (mini) sizePhone(phone, fit(390, 740, Math.min(bw, 300) - 16, Infinity), bh, 205);
  else sizePhone(phone, fit(390, 740, Math.min(bw, 340) - 16, bh - 16));
  phone.hidden = pvTab !== "checkin";
  view.hidden = pvTab === "checkin";
  postPreview(phone.querySelector("iframe").contentWindow);
  if (pvTab !== "checkin") view.innerHTML = await sheetHtml(t, g, bw, bh);

  $("#pvNote").textContent = noteText(t);
  stage.title = mini ? "Tryk for at se og tilpasse designet" : "Tryk for at forstørre";
  renderEditor(t);
  if (!$("#pvLight").hidden) renderLight();
}

/* Forstørret visning */
async function renderLight() {
  const { t, g } = previewData();
  $("#pvLbTabs").innerHTML = tabsHtml(t);
  $("#pvLbSub").innerHTML = sideHtml();
  const body = $("#pvLbBody");
  const bw = Math.min(innerWidth - 40, 1500), bh = innerHeight - 130;
  let view = $("#pvLbView");
  if (!view) { body.insertAdjacentHTML("afterbegin", `<div class="pv-view" id="pvLbView"></div>`); view = $("#pvLbView"); }
  const phone = ensurePhone(body, "pvLbPhone");
  sizePhone(phone, fit(390, 740, bw - 16, bh - 16));
  phone.hidden = pvTab !== "checkin";
  view.hidden = pvTab === "checkin";
  postPreview(phone.querySelector("iframe").contentWindow);
  if (pvTab !== "checkin") view.innerHTML = await sheetHtml(t, g, bw, bh);
}
function openLight() { $("#pvLight").hidden = false; document.body.classList.add("lb-open"); renderLight(); }
function closeLight() { $("#pvLight").hidden = true; $("#pvLbBody").innerHTML = ""; document.body.classList.remove("lb-open"); }

addEventListener("message", (e) => {
  if (e.origin === location.origin && e.data?.type === "preview-ready") postPreview(e.source);
});
document.addEventListener("click", (e) => {
  const tab = e.target.closest("[data-pv]"), side = e.target.closest("[data-side]");
  if (tab) { pvTab = tab.dataset.pv; renderPreview(); }
  else if (side) { pvSide = side.dataset.side; renderPreview(); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#pvLight").hidden) closeLight(); });

function renderEditor(t) {
  const d = f.design;
  const base = theme(f.template);
  const opt = (i, v, inner, label, extra = "") => `<button type="button" class="pv-opt${d[i] === v ? " on" : ""}" data-d="${i}" data-v="${v}" title="${esc(label)}" aria-label="${esc(label)}" aria-pressed="${d[i] === v}" ${extra}>${inner}</button>`;
  const sw = (c) => `<span class="sw"><i style="background:${c.main}"></i><i style="background:${c.accent}"></i><i style="background:${c.gold}"></i></span>`;
  const icons = [0, ...ICONS.map((_, i) => i + 1).filter((i) => ICONS[i - 1] !== base.icon)];
  $("#pvEditor").innerHTML = `
    <h3>Tilpas designet</h3>
    <div class="pv-row"><label>Farver</label><div class="pv-opts">${PALETTES.map((p, i) => opt(0, i, sw(i ? p : base.colors), p.name)).join("")}</div><small>${esc(PALETTES[d[0]].name)}</small></div>
    <div class="pv-row"><label>Skrifttype</label><div class="pv-opts">${FONTS.map((fo, i) => opt(1, i, `<span style="font-family:${fo.display.replace(/"/g, "'")};font-size:1.15rem">Aa</span><span class="nm">${esc(fo.name)}</span>`, fo.name, 'data-wide')).join("")}</div></div>
    <div class="pv-row"><label>Ikon</label><div class="pv-opts">${icons.map((i) => opt(2, i, `<span class="gl">${i ? ICONS[i - 1] : base.icon}</span>`, i ? ICONS[i - 1] : "Original")).join("")}</div></div>
    <div class="pv-row"><label>Stempler</label><div class="pv-opts">${STAMP_SETS.map((st, i) => opt(3, i, `<span class="gl">${st.syms.join(" ")}</span>`, st.name, 'data-wide')).join("")}</div></div>
    <div class="pv-row"><label>Mønster i passet</label><div class="pv-opts">${PATTERNS.map((pn, i) => opt(4, i, `<span class="nm">${esc(pn)}</span>`, pn, 'data-wide')).join("")}</div></div>`;
  $("#pvEditor").querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => {
    f.design[Number(b.dataset.d)] = Number(b.dataset.v);
    save();
    applyColors(T());
    renderPreview();
  }));
}

FONTS.forEach((fo) => { if (fo.load) { const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.font = fo.sample; l.href = `https://fonts.googleapis.com/css2?family=${fo.load}&display=swap`; document.head.appendChild(l); } });
document.fonts?.ready.then(() => renderPreview());
let pvWidth = 0;
addEventListener("resize", () => {
  const w = innerWidth;
  if (w === pvWidth) return;
  pvWidth = w;
  schedulePreview();
});
$("#pvStage").onclick = () => (isMini() ? openPanel() : openLight());
$("#pvZoom").onclick = openLight;
$("#pvCustom").onclick = openPanel;
$("#pvClose").onclick = () => { document.body.classList.remove("pv-show"); renderPreview(); };
$("#pvLbClose").onclick = closeLight;
$("#pvLight").onclick = (e) => { if (e.target.id === "pvLight") closeLight(); };
function openPanel() { document.body.classList.add("pv-show"); $("#pv").scrollTop = 0; renderPreview(); }

render();
measurePhoto().then(() => photoInfo && render());
