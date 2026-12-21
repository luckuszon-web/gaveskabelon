import { CONFIG } from "./config.js";
import { DEFAULT_PHOTO_TASK, derivedNumbers, normalize, longDate, esc, safeUrl, imageRef, imageSrc, DRAFT_KEY, PHOTO_KEY, RESULT_KEY, STAMP_KEY } from "./core.js";
import { THEMES, theme, applyColors, designed, cleanDesign, PALETTES, FONTS, PATTERNS, EFFECTS } from "./themes.js";
import { sheets, guilloche } from "./sheets.js";
import { withExamples, previewModel, SILHOUETTE } from "./examples.js";
import { MOTIFS, MOTIF_SETS, motifSvg, cleanStamp } from "./motifs.js";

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
    ticketClass: 0, ticketNote: "", passBack: "", revealHead: 0, revealFx: 0, stampArt: ["", "", "", ""], giftDate: "",
  };
}

let f = initial();
let photo = "";
let step = 0;
let stampImgs = [], openStamp = -1; // runde stempelfotos (data-URL) og hvilket stempel, der vælges motiv til
let error = "";
const confirmed = { photo: false, hints: false, terms: false };

try {
  const d = localStorage.getItem(DRAFT_KEY);
  if (d) f = { ...initial(), ...JSON.parse(d) };
  photo = localStorage.getItem(PHOTO_KEY) || "";
  stampImgs = JSON.parse(localStorage.getItem(STAMP_KEY) || "[]");
} catch {}
const qs = new URLSearchParams(location.search);
const cancelled = qs.has("annulleret");
if (THEMES[qs.get("skabelon")]) setTemplate(qs.get("skabelon"));

f.design = cleanDesign(f.design);
f.design[2] = 0; f.design[3] = 0; // ikon og stempler kan ikke længere vælges i editoren
const T = () => designed(theme(f.template), f.design);
const steps = () => ["Skabelon", "Jer to", T().codes ? "Rejsen" : "Tid og sted", T().to, "Afsløring og billeder", "Tjek og betal"];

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
    ["Hilsenen på billetten", f.ticketNote || ""], ["Teksten på passets bagside", f.passBack || ""],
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
    case 1: return need(f.recipient.trim(), "Skriv modtagerens navn.") || need(f.giver.trim(), "Skriv dit navn.");
    case 2: return need(f.airline.trim(), `Giv ${t.g.providerDef} et navn.`) || (t.codes ? need(/^[A-Z]{3}$/i.test(f.fromCode), "Lufthavnskoden skal være 3 bogstaver, fx CPH.") : "") ||
      need(f.fromCity.trim(), `Udfyld “${t.from}”.`) || need(f.outDate && f.outTime, `Udfyld dato og tid for ${t.out.toLowerCase()}.`) ||
      need(f.homeDate && f.homeTime, `Udfyld dato og tid for ${t.home.toLowerCase()}.`) || need(f.homeDate >= f.outDate, `${t.home} ligger før ${t.out.toLowerCase()}.`) ||
      need(!f.giftDate || f.giftDate <= f.outDate, `Gaven gives efter ${t.out.toLowerCase()}. Ret datoen under “Hvornår giver du gaven?”.`);
    case 3: return (t.codes ? need(/^[A-Z]{3}$/i.test(f.destCode), "Destinationens lufthavnskode skal være 3 bogstaver, fx LIS.") : "") ||
      need(f.destCity.trim(), `Udfyld “${t.to}”.`) || need(f.hints.every((h) => h.trim()), "Skriv alle tre hints.");
    case 4: return need(f.hotelName.trim(), `Udfyld “${t.stay}”.`) || need(f.letter.trim().length > 20, "Skriv et brev til modtageren.") ||
      need(f.sights.every((s) => s.trim()), `Skriv ${t.highlights.toLowerCase()} til stemplerne.`) ||
      need(f.letter.length <= 600, "Brevet må højst være 600 tegn, så QR-koden kan scannes.") ||
      need(!uploading.size, "Vent et øjeblik, til billederne er uploadet.") || need(photo, `Tilføj et ${t.portrait} af modtageren.`);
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

// De fire højdepunkter er stempler i passet: navnet afsløres efter check-in, motivet kan vælges eller uploades.
const ROMAN = ["I", "II", "III", "IV"];
function stampFace(i, t) {
  const v = cleanStamp(f.stampArt?.[i]);
  const busy = uploading.get(`stampArt.${i}`);
  if (busy || v.startsWith("i:")) return `<img src="${esc(busy || stampImgs[i] || imageSrc(v.slice(2), CONFIG.imageBase))}" alt="" referrerpolicy="no-referrer">${busy ? `<em>…</em>` : ""}`;
  if (v.startsWith("m:")) return motifSvg(v.slice(2));
  return `<span class="st-sym">${esc(i === 0 ? t.icon : t.stampSyms[i - 1])}</span>`;
}
function stampField(t) {
  const set = MOTIF_SETS[f.template] || MOTIF_SETS.fly;
  const cur = openStamp >= 0 ? cleanStamp(f.stampArt[openStamp]) : "";
  const picker = openStamp < 0 ? "" : `
    <div class="st-pick">
      <div class="st-pick-h"><b>Stempel ${ROMAN[openStamp]}: vælg motiv</b><button type="button" class="pv-link" data-st-close>Luk</button></div>
      <div class="st-grid">
        <button type="button" class="st-m${cur === "" ? " on" : ""}" data-st-set=""><span class="st-sym">${esc(openStamp === 0 ? t.icon : t.stampSyms[openStamp - 1])}</span><small>Standard</small></button>
        ${set.map((id) => `<button type="button" class="st-m${cur === `m:${id}` ? " on" : ""}" data-st-set="m:${id}">${motifSvg(id)}<small>${MOTIFS[id][0]}</small></button>`).join("")}
      </div>
      <button type="button" class="btn btn-ghost st-up" data-st-up="${openStamp}">${cur.startsWith("i:") ? "Skift foto" : "Upload dit eget foto"}</button>
      <span class="help" style="display:inline-block;margin-left:10px">Fotoet beskæres rundt automatisk.</span>
    </div>`;
  return `<div class="field"><label>${t.highlights} (stempler I–IV)</label>
    <div class="st-rows">${[0, 1, 2, 3].map((i) => `
      <div class="st-row"><button type="button" class="st-face${openStamp === i ? " open" : ""}" data-st-open="${i}" title="Vælg motiv til stempel ${ROMAN[i]}" aria-label="Vælg motiv til stempel ${ROMAN[i]}">${stampFace(i, t)}<b>${ROMAN[i]}</b></button>
      ${input(`sights.${i}`, { ph: t.highlightsPh[i] })}</div>`).join("")}</div>
    ${picker}
    <div class="help">Tryk på et stempel for at vælge en tegning eller uploade et foto. Navnene afsløres først efter check-in, men motiverne kan ses i passet fra start, så vælg nogen, der ikke afslører for meget.</div></div>`;
}

// Beskær et foto til et kvadrat (vises rundt i stemplet).
async function squareJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const side = Math.min(img.width, img.height), out = Math.min(700, side);
    const c = document.createElement("canvas");
    c.width = c.height = out;
    c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out);
    const data = c.toDataURL("image/jpeg", 0.85);
    return { blob: await (await fetch(data)).blob(), url: data };
  } finally { URL.revokeObjectURL(url); }
}
async function uploadStamp(i, file) {
  const key = `stampArt.${i}`;
  uploadErr = "";
  try {
    const { blob, url } = await squareJpeg(file);
    uploading.set(key, url); render();
    const r = await fetch(`${CONFIG.supabaseFunctions}/upload-image`, { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.id) throw new Error(data.reason === "rate" ? "Du har uploadet mange billeder på kort tid. Vent lidt, og prøv igen." : "Fotoet kunne ikke uploades. Prøv igen.");
    f.stampArt[i] = `i:${data.id}`;
    stampImgs[i] = url;
    try { localStorage.setItem(STAMP_KEY, JSON.stringify(stampImgs)); } catch {}
    save();
  } catch (e) {
    uploadErr = e.message || "Fotoet kunne ikke uploades. Prøv igen.";
  } finally {
    uploading.delete(key); render();
  }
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
      <p class="muted">Alle skabeloner har samme forløb: en printet gavebillet og et pas til indpakningen, og en online check-in med quiz, hvor overraskelsen først afsløres til sidst.</p>
      <div class="templates">${Object.values(THEMES).map((x) => `
        <button type="button" class="tpl ${x.id === f.template ? "on" : ""}" data-tpl="${x.id}" style="--c:${x.colors.main};--a:${x.colors.accent}">
          <span class="tpl-ic">${x.icon}</span><b>${x.name}</b><span>${x.pitch}</span>
        </button>`).join("")}</div>
      <p class="help" style="margin-top:16px">Se, hvordan gaven ser ud, og tilpas farver og skrift i forhåndsvisningen. Den følger dig hele vejen, og du kan ændre designet når som helst.</p>`;
    case 1: return `
      <h2>Hvem er gaven til?</h2>
      <p class="muted">Navnene står på ${t.g.ticketDef}, ${t.g.passDef} og check-in-siden. Skriv dem præcis, som de skal stå.</p>
      <div class="row2">${field("Modtagerens fornavn", input("recipient", { ph: "Sofie" }))}${field("Dit fornavn", input("giver", { ph: "Emil" }))}</div>
      <div class="row2">${field("Modtagerens alder (valgfri)", input("recipientAge", { ph: "29", max: 3 }), `Står på ${t.g.passDef}s personside.`)}${field("Hvornår giver du gaven?", input("giftDate", { type: "date" }), `Står som udstedelsesdato på ${t.g.passDef}. Tomt felt giver dagens dato.`)}</div>`;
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
      <h2>Afsløring og billeder</h2>
      <p class="muted">Det her ser modtageren først, når gåden er løst. Billedet af modtageren bruges i passet.</p>
      <div class="row2">${field(t.stay, input("hotelName", { ph: t.stayPh[0] }))}${field(`Kort om ${t.g.stayDef}`, input("hotelDesc", { ph: t.stayPh[1] }))}</div>
      ${field("Dit brev", `<textarea data-k="letter" maxlength="600" style="min-height:180px" placeholder="Kære ${esc(f.recipient || "…")},">${esc(f.letter)}</textarea>`, "Dine egne ord, højst 600 tegn. Hele gaven gemmes i QR-koden, så kort er bedst.")}
      ${field("Pakkeliste (én ting pr. linje)", `<textarea data-k="packing" placeholder="${esc(t.packingPh).replace(/\n/g, "&#10;")}">${esc(f.packing)}</textarea>`)}
      ${stampField(t)}
      <h3 class="form-sub">Billeder</h3>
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
    case 5: {
      const sp = spoilers();
      const row = (a, b) => `<tr><td>${a}</td><td>${String(b).trim() ? b : '<span class="muted">–</span>'}</td></tr>`;
      const when = (d, tm) => [d ? longDate(d) : "", tm ? `kl. ${esc(tm)}` : ""].filter(Boolean).join(" ");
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
        ${row(t.out, when(f.outDate, f.outTime))}
        ${row(t.home, when(f.homeDate, f.homeTime))}
        ${row("Godkendte svar", esc([f.destCity, ...f.passwords].filter((x) => String(x).trim()).join(", ")))}
        ${row(t.stay, esc(f.hotelName))}
        ${row("Billeder", String(imgs))}
        ${photoInfo ? row(t.photoTitle, photoInfo.dpi >= 200 ? "God kvalitet til print" : `<span style="color:#a3401f">${esc(photoWarn())}</span>`) : ""}
      </tbody></table>
      <p class="muted" style="margin-top:18px;font-size:.9rem">Bagefter får du printfilen og linket til check-in med det samme. Brug samme browser hele vejen.</p>
      <label class="terms-check"><input type="checkbox" data-confirm="terms" ${confirmed.terms ? "checked" : ""}> <span>Jeg accepterer <a href="handelsbetingelser.html" target="_blank" rel="noopener">handelsbetingelserne</a> og har læst <a href="privatliv.html" target="_blank" rel="noopener">privatlivspolitikken</a>. Jeg ønsker, at gaven leveres straks, og er indforstået med, at fortrydelsesretten dermed bortfalder, når gaven er leveret.</span></label>`;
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
    <div class="err" id="err">${esc(error || (step === 4 ? uploadErr : ""))}</div>
    <div class="wiz-nav">
      ${step > 0 ? `<button type="button" class="btn btn-ghost" id="back">Tilbage</button>` : "<span></span>"}
      ${last ? `<button type="button" class="btn btn-primary" id="pay">${CONFIG.paymentLink && !CONFIG.skipPayment ? `Betal ${CONFIG.priceKr} kr.` : `Generér gaven`}</button>`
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
      // Pasfotoet skal gemmes, ellers mangler det i printfilen. Er browserens lager fuldt, gemmes en mindre udgave.
      photo = "";
      for (const [max, q] of [[1200, 0.85], [800, 0.8], [600, 0.75]]) {
        const url = await downscale(file, max, q);
        try { localStorage.setItem(PHOTO_KEY, url); photo = url; break; } catch {}
      }
      if (!photo) { error = "Fotoet kunne ikke gemmes i browseren. Fjern nogle stempelfotos, eller prøv et andet billede."; render(); return; }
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
  const showStamps = () => { pvTab = "pas"; pvSide = "inde"; };
  panel.querySelectorAll("[data-st-open]").forEach((b) => (b.onclick = () => { const i = Number(b.dataset.stOpen); openStamp = openStamp === i ? -1 : i; showStamps(); render(); }));
  panel.querySelector("[data-st-close]")?.addEventListener("click", () => { openStamp = -1; render(); });
  panel.querySelectorAll("[data-st-set]").forEach((b) => (b.onclick = () => { f.stampArt[openStamp] = b.dataset.stSet; save(); showStamps(); render(); }));
  panel.querySelectorAll("[data-st-up]").forEach((b) => (b.onclick = () => {
    const i = Number(b.dataset.stUp), inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/*";
    inp.onchange = () => { if (inp.files?.[0]) { showStamps(); uploadStamp(i, inp.files[0]); } };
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
  if (!CONFIG.skipPayment && !confirmed.terms) {
    error = "Accepter handelsbetingelserne, før du betaler.";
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
  // ?betaltest i adressen: brug den rigtige betaling, selv om skipPayment er slået til (til ejerens prøvekøb).
  const payTest = new URLSearchParams(location.search).has("betaltest") && CONFIG.stripePublishableKey;
  if (CONFIG.skipPayment && !payTest) location.href = "gave.html?test=1";
  else if (CONFIG.stripePublishableKey) payInForm();
  else if (CONFIG.paymentLink && linkOk()) location.href = CONFIG.paymentLink;
  else location.href = "gave.html?test=1";
}

// Betaling i en formular på siden (Stripe Checkout, ui_mode "form"). Stripe.js hentes først her, direkte fra Stripe.
// Efter betaling sender Stripe kunden til gave.html?betalt=<session>. Fejler noget, bruges betalingslinket.
const STRIPE_JS = "https://js.stripe.com/dahlia/stripe.js";
const APPEARANCE = {
  theme: "stripe", labels: "auto", inputs: "spaced",
  variables: { borderRadius: "4px", colorBackground: "#ffffff", colorDanger: "#df1b41", colorPrimary: "#0570de", colorSuccess: "#00c853",
    colorText: "#30313d", fontFamily: "default", fontSizeBase: "16px", spacingUnit: "4px" },
};
function loadStripeJs() {
  if (window.Stripe) return Promise.resolve();
  return new Promise((res, rej) => {
    const el = document.createElement("script");
    el.src = STRIPE_JS; el.onload = res; el.onerror = () => rej(new Error("Stripe.js kunne ikke hentes"));
    document.head.appendChild(el);
  });
}
// Betalingslinket har sin egen pris i Stripe. Passer den ikke med priceKr, bruges det ikke, så ingen betaler forkert beløb.
const linkOk = () => !CONFIG.paymentLinkKr || CONFIG.paymentLinkKr === CONFIG.priceKr;
async function payInForm() {
  document.querySelector(".pay-modal")?.remove();
  document.body.insertAdjacentHTML("beforeend", `
    <div class="pay-modal" role="dialog" aria-modal="true" aria-labelledby="payTitle">
      <div class="pay-box">
        <button type="button" class="pay-x" aria-label="Luk betalingen">×</button>
        <h2 id="payTitle">Betal ${CONFIG.priceKr} kr.</h2>
        <p class="muted">Betalingen håndteres sikkert af Stripe. Bagefter laves gaven med det samme.</p>
        <div id="checkout-form"><p class="muted pay-wait">Henter betalingsformularen…</p></div>
      </div>
    </div>`);
  const modal = document.querySelector(".pay-modal");
  const close = () => { modal.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => e.key === "Escape" && close();
  modal.querySelector(".pay-x").onclick = close;
  document.addEventListener("keydown", onKey);
  modal.querySelector(".pay-x").focus();
  try {
    const clientSecret = fetch(`${CONFIG.supabaseFunctions}/create-checkout-session`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })
      .then((r) => r.json())
      .then((j) => { if (!j.client_secret) throw new Error(j.error || "Ingen betaling"); return j.client_secret; });
    await loadStripeJs();
    await clientSecret;
    const stripe = window.Stripe(CONFIG.stripePublishableKey);
    const checkout = stripe.initCheckoutFormSdk({ clientSecret, appearance: APPEARANCE });
    modal.querySelector(".pay-wait")?.remove();
    const form = checkout.createForm({ layout: "expanded" });
    form.mount("#checkout-form");
    const loadActionsResult = await checkout.loadActions();
    if (loadActionsResult.type === "success") {
      form.on("confirm", async (event) => {
        try {
          await loadActionsResult.actions.confirm({ formConfirmEvent: event });
        } catch (err) {
          console.error("Payment confirmation error:", err);
        }
      });
    } else throw new Error("Betalingen kunne ikke startes");
  } catch (e) {
    console.error(e);
    // Reserve: Stripes egen betalingsside via betalingslinket
    if (CONFIG.paymentLink && linkOk()) location.href = CONFIG.paymentLink;
    else modal.querySelector("#checkout-form").innerHTML = `<p class="err">Betalingen kunne ikke indlæses. Prøv igen om lidt.</p>`;
  }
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

// Kun i testtilstand: fyld tomme felter med eksempler, så gaven stadig kan laves og afprøves.
function fillExamples() { f = withExamples(f, T()); }

/* ---------- Live-preview og design-editor ---------- */
const MM = 96 / 25.4;
const PV_TABS = ["billet", "pas", "checkin"];
let pvTab = "billet", pvSide = "inde", pvTimer = 0, pvQr = "", lastStepTab = -1, pvMsg = null;


function previewData() {
  const t = T();
  const m = previewModel(withExamples(f, t));
  m.g.stampImgs = stampSources();
  return { t, ...m };
}
function stampSources() {
  return (f.stampArt || []).map((x, i) => {
    const v = cleanStamp(x);
    return uploading.get(`stampArt.${i}`) || (v.startsWith("i:") ? stampImgs[i] || imageSrc(v.slice(2), CONFIG.imageBase) : "");
  });
}

async function placeholderQr() {
  if (pvQr || !window.QRCode) return pvQr;
  pvQr = await QRCode.toString(new URL("checkin.html#eksempel", location.href).href, { errorCorrectionLevel: "L", margin: 0, type: "svg", color: { dark: "#1e2a44", light: "#ffffff" } });
  return pvQr;
}

function previewForStep() {
  const want = ["billet", "pas", "billet", "checkin", "checkin", "billet"][step];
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
  // Editoren viser passets opslag i designstørrelse; på arket skaleres det til ægte pasformat
  const sh = tmp.querySelectorAll(".spread-in")[pvSide === "inde" ? 1 : 0];
  sh.style.cssText = "position:static;transform:none";
  const w = 1123, h = 794;
  return scaled(sh.outerHTML, w, h, fit(w, h, bw, bh));
}

// Check-in-telefonen indlæses én gang og bliver liggende, så fanen skifter med det samme.
function ensurePhone(host, id) {
  let ph = document.getElementById(id);
  if (!ph) {
    host.insertAdjacentHTML("beforeend", `<div class="pv-phone" id="${id}"><iframe src="checkin.html?preview" title="Check-in-siden" tabindex="-1"></iframe><div class="pv-scroll" aria-hidden="true">Scroll for at se hele siden <span>↓</span></div></div>`);
    ph = document.getElementById(id);
    // Hintet forsvinder, når man har scrollet lidt i telefonen, og kommer igen øverst.
    const fr = ph.querySelector("iframe");
    fr.addEventListener("load", () => {
      const w = fr.contentWindow;
      const upd = () => {
        const d = w.document.documentElement;
        ph.classList.toggle("scrolled", w.scrollY > 60 || d.scrollHeight - w.innerHeight - w.scrollY < 40);
      };
      w.addEventListener("scroll", upd, { passive: true });
    });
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
  if (pvTab === "billet") return `${t.ticket} printes i ægte størrelse (ca. 20 × 8 cm) og klippes ud. QR-koden fører til check-in.`;
  return `${t.pass} printes dobbeltsidet i ægte pasformat (12,5 × 8,8 cm), klippes ud og foldes på midten.${photoWarn() ? " " + photoWarn() : ""}`;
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

// Editoren følger det, der vises i previewet: kun valg, man kan se effekten af, vises.
// Farveprøverne er ægte miniaturer: billet og pas tegnes med sheets(), check-in kopieres fra telefonen.
const cssVars = (t) => {
  const c = t.colors, q = (x) => x.replace(/"/g, "'");
  return `--t-main:${c.main};--t-accent:${c.accent};--t-cover:${c.cover};--t-gold:${c.gold};--t-foil:${c.foil};--navy:${c.main};--terra:${c.accent};--t-display:${q(t.font.display)};--t-serif:${q(t.font.serif)}`;
};
const NATIVE = { billet: [262 * MM, 104 * MM], pas: [148.5 * MM, 210 * MM], checkin: [390, 560] };

function miniThumb(tt, tab, g) {
  const [w, h] = NATIVE[tab];
  let inner = "";
  if (tab !== "checkin") {
    const tmp = document.createElement("div");
    tmp.innerHTML = sheets(g, SILHOUETTE, pvQr, tt);
    inner = tab === "pas" ? tmp.querySelectorAll(".pp-cover")[1].outerHTML : tmp.querySelector(".bpp").outerHTML;
  }
  return `<span class="mt-real mt-${tab}" data-w="${w}" data-h="${h}" style="${cssVars(tt)}"><span class="mt-in" style="width:${w}px;height:${h}px">${inner}</span></span>`;
}

let ciSheet = null;
async function checkinSheet() {
  if (ciSheet) return ciSheet;
  const css = await (await fetch("assets/checkin.css")).text();
  ciSheet = new CSSStyleSheet();
  ciSheet.replaceSync(css + ".ci{min-height:0!important;width:390px}.ci-menu{display:none!important}.ci-boxes{grid-template-columns:1fr!important}");
  return ciSheet;
}
// Kopierer den viste check-in-side ind i hver farveprøve (isoleret i shadow DOM, så stylesne ikke blander sig).
async function fillCheckinThumbs() {
  const hosts = document.querySelectorAll("#pvEditor .mt-checkin .mt-in");
  const src = document.querySelector("#pvPhone iframe")?.contentDocument?.getElementById("ci");
  if (!hosts.length || !src?.innerHTML) return;
  const sheet = await checkinSheet();
  const html = src.innerHTML;
  hosts.forEach((el) => {
    const root = el.shadowRoot || el.attachShadow({ mode: "open" });
    root.adoptedStyleSheets = [sheet];
    root.innerHTML = `<div class="ci">${html}</div>`;
  });
}
function sizeThumbs() {
  document.querySelectorAll("#pvEditor .mt-real").forEach((el) => {
    const k = el.clientWidth / Number(el.dataset.w);
    el.style.height = `${Number(el.dataset.h) * k}px`;
    el.firstElementChild.style.transform = `scale(${k})`;
  });
}
addEventListener("message", (e) => {
  if (e.origin === location.origin && e.data?.type === "preview-rendered" && pvTab === "checkin") fillCheckinThumbs();
});

// Editoren skifter efter trinnet: design på første side, personlige tilvalg på resten.
const ED_TAB = { 1: "pas", 2: "billet", 3: "checkin", 4: "checkin" };
function renderEditor(t) {
  const ed = $("#pvEditor");
  // Skriver kunden i et felt i editoren, må den ikke tegnes om (så mister feltet fokus).
  if (ed.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const d = f.design;
  const base = theme(f.template);
  const tab = pvTab;
  const { g, reveal } = previewData();
  const opt = (i, v, inner, label, cls = "") => `<button type="button" class="pv-opt ${cls}${d[i] === v ? " on" : ""}" data-d="${i}" data-v="${v}" title="${esc(label)}" aria-label="${esc(label)}" aria-pressed="${d[i] === v}">${inner}</button>`;
  const pick = (k, v, inner, label, cls = "") => `<button type="button" class="pv-opt ${cls}${Number(f[k]) === v ? " on" : ""}" data-k="${k}" data-v="${v}" aria-pressed="${Number(f[k]) === v}" title="${esc(label)}">${inner}</button>`;
  const row = (label, inner, help = "") => `<div class="pv-row"><label>${label}</label>${inner}${help ? `<small>${help}</small>` : ""}</div>`;
  let html = "";

  if (step === 0) {
    const sample = tab === "pas" ? g.recipient : tab === "checkin" ? `${reveal.dy || reveal.hn}!` : g.airline;
    const fonts = FONTS.map((fo, i) => opt(1, i, `<span class="fs" style="font-family:${fo.display.replace(/"/g, "'")}">${esc(sample)}</span><span class="nm">${esc(fo.name)}</span>`, fo.name, "pv-font")).join("");
    const pals = PALETTES.map((p, i) => opt(0, i, `${miniThumb(designed(base, [i, d[1], 0, 0, d[4]]), tab, g)}<span class="nm">${esc(p.name)}</span>`, p.name, "pv-pal")).join("");
    html = `<h3>Vælg farver og skrift</h3>
      <p class="pv-hint">Gælder hele gaven. Skift fane ovenfor for at se billet, pas og check-in.</p>
      ${row("Farver", `<div class="pv-opts ${tab === "billet" ? "pv-grid2" : "pv-grid"}">${pals}</div>`)}
      ${row("Skrifttype", `<div class="pv-opts pv-grid2">${fonts}</div>`)}`;
  } else if (step === 1) {
    html = `<h3>Gør ${esc(t.g.passDef)} personligt</h3>
      ${row("Mønster på indersiden", `<div class="pv-opts pv-grid pv-grid5">${PATTERNS.map((pn, i) => opt(4, i, `<span class="mt mt-pat">${guilloche(i, t.colors.foil)}</span><span class="nm">${esc(pn)}</span>`, pn, "pv-pal")).join("")}</div>`)}
      ${row("Tekst på bagsiden", `<textarea class="pv-in" data-text="passBack" maxlength="160" rows="3" placeholder="${esc(t.passText)}">${esc(f.passBack)}</textarea>`, "Skriv en personlig tekst, eller lad standardteksten stå. Højst 160 tegn.")}`;
  } else if (step === 2) {
    html = `<h3>Gør ${esc(t.g.ticketDef)} personlig${/et$/.test(t.g.ticketDef) ? "t" : ""}</h3>
      ${row(`Klasse på ${esc(t.g.ticketDef)}`, `<div class="pv-opts">${pick("ticketClass", 0, `<span class="nm">Ingen</span>`, "Ingen")}${t.classes.map((c, i) => pick("ticketClass", i + 1, `<span class="nm">${esc(c)}</span>`, c)).join("")}</div>`, "Står øverst på billetten og på check-in-siden.")}
      ${row("Hilsen på billetten", `<input class="pv-in" data-text="ticketNote" maxlength="40" value="${esc(f.ticketNote)}" placeholder="Fx God tur, skat!">`, "Står i bunden af billetten. Højst 40 tegn, og den må ikke afsløre noget.")}`;
  } else if (step === 3 || step === 4) {
    html = `<h3>Gør afsløringen personlig</h3>
      ${row("Overskrift", `<div class="pv-list">${t.eyebrows.map((e, i) => pick("revealHead", i, `<span class="pv-eb">${esc(e)}</span><span class="pv-dest">${esc(reveal.dy || "…")}!</span>`, e, "pv-line")).join("")}</div>`)}
      ${row("Effekt, når hemmeligheden afsløres", `<div class="pv-opts">${EFFECTS.map((e, i) => pick("revealFx", i, `<span class="nm">${["", "🎉 ", "♥ ", "★ "][i]}${esc(e)}</span>`, e)).join("")}</div>`, "Vælg en effekt for at se den i telefonen.")}`;
  } else {
    const fx = Number(f.revealFx) || 0, cls = Number(f.ticketClass) || 0;
    const recap = [
      ["Farver", PALETTES[d[0]].name, 0], ["Skrift", FONTS[d[1]].name, 0],
      ["Klasse", cls ? t.classes[cls - 1] : "Ingen", 2], ["Hilsen", f.ticketNote.trim() || "Ingen", 2],
      ["Overskrift", t.eyebrows[Number(f.revealHead) || 0], 3], ["Effekt", EFFECTS[fx], 3],
      ["Mønster", PATTERNS[d[4]], 1], ["Bagside", f.passBack.trim() ? "Egen tekst" : "Standard", 1],
    ];
    html = `<h3>Dit design</h3>
      <table class="pv-recap">${recap.map(([a, v, s]) => `<tr><td>${a}</td><td>${esc(v)}</td><td><button type="button" class="pv-link" data-goto="${s}">Ret</button></td></tr>`).join("")}</table>`;
  }

  ed.innerHTML = html;
  sizeThumbs();
  if (step === 0 && tab === "checkin") fillCheckinThumbs();
  const show = (want, side) => { if (want && pvTab !== want) pvTab = want; if (side) pvSide = side; };
  ed.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => {
    const i = Number(b.dataset.d);
    f.design[i] = Number(b.dataset.v);
    if (i === 4) show("pas", "inde"); // mønsteret ses kun på indersiden
    save(); applyColors(T()); renderPreview();
  }));
  ed.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => {
    f[b.dataset.k] = Number(b.dataset.v);
    show(ED_TAB[step]);
    save(); renderPreview();
  }));
  ed.querySelectorAll("[data-text]").forEach((el) => (el.oninput = () => {
    f[el.dataset.text] = el.value;
    show(ED_TAB[step], el.dataset.text === "passBack" ? "ude" : "");
    save(); schedulePreview();
  }));
  ed.querySelectorAll("[data-goto]").forEach((b) => (b.onclick = () => { step = Number(b.dataset.goto); render(); scrollTo(0, 0); }));
}

FONTS.forEach((fo) => { if (fo.load) { const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.font = fo.sample; l.href = `assets/fonts/${fo.load}.css`; document.head.appendChild(l); } });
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
