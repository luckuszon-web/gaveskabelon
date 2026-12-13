import { CONFIG } from "./config.js";
import { DEFAULT_PHOTO_TASK, normalize, randomCode, longDate, esc, safeUrl, DRAFT_KEY, PHOTO_KEY, RESULT_KEY } from "./core.js";

const STEPS = ["Jer to", "Flyselskab", "Rejsen", "Destinationen", "Afsløringen", "Billeder", "Tjek og betal"];

function initial() {
  return {
    recipient: "", giver: "", recipientAge: "", travelWith: [],
    airline: "",
    bookingNumber: randomCode(2, "ABCDEFGHJKLMNPRSTUVXYZ") + randomCode(4, "0123456789"),
    passportNumber: randomCode(2, "ABCDEFGHJKLMNPRSTUVXYZ") + randomCode(4, "0123456789"),
    flightDigits: randomCode(4, "0123456789"),
    seat: "2A", giverSeat: "2B",
    fromCode: "CPH", fromCity: "København",
    outDate: "", outTime: "", homeDate: "", homeTime: "",
    destCode: "", destCity: "", passwords: [], hints: ["", "", ""],
    hotelName: "", hotelDesc: "", letter: "", packing: "", sights: ["", "", "", ""],
    hotelImages: ["", "", ""], cityImages: ["", "", ""],
    photoTask: DEFAULT_PHOTO_TASK,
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
const cancelled = new URLSearchParams(location.search).has("annulleret");

function save() {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(f)); } catch {}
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

// Små byggeklodser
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
  [f.destCity, f.destCode, f.hotelName, ...f.passwords].forEach((t) => { const n = normalize(t); if (n.length >= 3) terms.add(n); });
  f.sights.forEach((s) => s.split(/[\s,/-]+/).map(normalize).filter((w) => w.length >= 5).forEach((w) => terms.add(w)));
  const visible = [
    ["Flyselskabets navn", f.airline], ["Pasfoto-opgaven", f.photoTask], ["Modtagerens navn", f.recipient],
    ["Giverens navn", f.giver], ["Fra-lufthavn", `${f.fromCode} ${f.fromCity}`],
    ["Bookingnummer", f.bookingNumber], ["Pasnummer", f.passportNumber],
    ...f.hints.map((h, i) => [`Hint ${i + 1}`, h]),
  ];
  const found = [];
  for (const [label, text] of visible) {
    const words = String(text).split(/[\s,.!?/-]+/).map(normalize);
    const joined = normalize(text);
    for (const t of terms) if (words.includes(t) || (t.length >= 5 && joined.includes(t))) found.push(`${label} indeholder “${t}”`);
  }
  return found;
}

function validate(s) {
  const need = (c, m) => (c ? "" : m);
  switch (s) {
    case 0: return need(f.recipient.trim(), "Skriv modtagerens navn.") || need(f.giver.trim(), "Skriv dit navn.") ||
      need(f.travelWith.length, "Tilføj mindst ét svar på “Hvem rejser du med?”.");
    case 1: return need(f.airline.trim(), "Giv flyselskabet et navn.") ||
      need(/^[A-Z0-9]{4,10}$/i.test(f.bookingNumber), "Bookingnummeret skal være 4–10 bogstaver/tal.") ||
      need(/^[A-Z0-9]{4,10}$/i.test(f.passportNumber), "Pasnummeret skal være 4–10 bogstaver/tal.") ||
      need(f.seat && f.giverSeat, "Udfyld begge sæder.");
    case 2: return need(/^[A-Z]{3}$/i.test(f.fromCode), "Lufthavnskoden skal være 3 bogstaver, fx CPH.") ||
      need(f.fromCity.trim(), "Skriv byen, I flyver fra.") || need(f.outDate && f.outTime, "Udfyld dato og tid for udrejse.") ||
      need(f.homeDate && f.homeTime, "Udfyld dato og tid for hjemrejse.") || need(f.homeDate >= f.outDate, "Hjemrejsen ligger før udrejsen.");
    case 3: return need(/^[A-Z]{3}$/i.test(f.destCode), "Destinationens lufthavnskode skal være 3 bogstaver, fx FCO.") ||
      need(f.destCity.trim(), "Skriv destinationens by.") || need(f.hints.every((h) => h.trim()), "Skriv alle tre hints.");
    case 4: return need(f.hotelName.trim(), "Skriv hotellets navn.") || need(f.letter.trim().length > 20, "Skriv et brev til modtageren.") ||
      need(f.sights.every((s) => s.trim()), "Skriv fire seværdigheder til stemplerne.") ||
      need(f.letter.length <= 600, "Brevet må højst være 600 tegn, så QR-koden kan scannes.");
    case 5: return need(photo, "Tilføj et pasfoto af modtageren.") ||
      need([...f.hotelImages, ...f.cityImages].every((u) => !u.trim() || safeUrl(u.trim())), "Billedlinks skal starte med https://");
    default: return "";
  }
}

function stepHtml() {
  switch (step) {
    case 0: return `
      <h2>Hvem er gaven til?</h2>
      <p class="muted">Navnene står på boardingpas, pas og check-in-siden. Skriv dem præcis, som de skal stå.</p>
      <div class="row2">${field("Modtagerens fornavn", input("recipient", { ph: "Celina" }))}${field("Dit fornavn", input("giver", { ph: "Lucas" }))}</div>
      ${field("Modtagerens alder (valgfri)", input("recipientAge", { ph: "29", max: 3, style: "max-width:140px" }), "Står på passets personside.")}
      ${field("Svar på sikkerhedsspørgsmålet “Hvem rejser du med?”", chips("travelWith", "Fx dit navn eller kælenavn"), "Tilføj alle de svar, der skal godkendes, fx “Lucas” og “Luke”. Store/små bogstaver er ligegyldige.")}`;
    case 1: return `
      <h2>Dit flyselskab</h2>
      <p class="muted">Flyselskabet er fiktivt og personligt. Brug aldrig et rigtigt flyselskabs navn.</p>
      ${field("Flyselskabets navn", input("airline", { ph: "Lukes Airways" }))}
      <div class="row2">
        ${field("Bookingnummer", input("bookingNumber", { cls: "mono", upper: 1 }), "Står på boardingpasset. Bruges til at logge ind.")}
        ${field("Pasnummer", input("passportNumber", { cls: "mono", upper: 1 }), "Står kun i passet. Er et sikkerhedsspørgsmål, så passet skal gives samtidig.")}
      </div>
      <div class="row2">
        ${field("Modtagerens sæde", input("seat", { cls: "mono", upper: 1, max: 4 }))}
        ${field("Dit sæde", input("giverSeat", { cls: "mono", upper: 1, max: 4 }), "Ved sædevalget er kun sædet ved siden af dig ledigt.")}
      </div>`;
    case 2: return `
      <h2>Rejsens detaljer</h2>
      <p class="muted">Det her står på boardingpasset. Destinationen kommer i næste trin og holdes hemmelig.</p>
      <div class="row3">${field("Fra (kode)", input("fromCode", { cls: "mono", upper: 1, max: 3 }))}${field("Fra (by)", input("fromCity"), "", "grid-column:span 2")}</div>
      <div class="row2">${field("Udrejse, dato", input("outDate", { type: "date" }))}${field("Udrejse, afgang", input("outTime", { type: "time" }))}</div>
      <div class="row2">${field("Hjemrejse, dato", input("homeDate", { type: "date" }))}${field("Hjemrejse, afgang", input("homeTime", { type: "time" }))}</div>`;
    case 3: return `
      <h2>Den hemmelige destination</h2>
      <div class="notice">🔒 Alt fra nu af krypteres i din browser med kodeordet. Ingen andre kan se destinationen.</div>
      <div class="row3">${field("Destination (kode)", input("destCode", { cls: "mono", upper: 1, max: 3, ph: "FCO" }))}${field("Destination (by)", input("destCity", { ph: "Rom" }), "", "grid-column:span 2")}</div>
      ${field("Ekstra stavemåder, der også skal godkendes", chips("passwords", "Fx Roma, Rome"), "Byens navn fra feltet ovenfor godkendes altid. Tilføj andre stavemåder her.")}
      ${field("Hint 1 (sværest)", input("hints.0", { ph: "Byen blev ikke bygget på én dag" }))}
      ${field("Hint 2", input("hints.1", { ph: "Alle veje fører hertil" }))}
      ${field("Hint 3 (nemmest)", input("hints.2", { ph: "Læs “amor” baglæns" }))}
      <div class="help">Hints vises ét ad gangen, så modtageren aldrig sidder fast.</div>`;
    case 4: return `
      <h2>Afsløringen</h2>
      <p class="muted">Det her ser modtageren først, når destinationen er gættet.</p>
      <div class="row2">${field("Hotellets navn", input("hotelName", { ph: "Palazzo Baj" }))}${field("Kort om hotellet", input("hotelDesc", { ph: "Boutiquehotel i Trastevere" }))}</div>
      ${field("Dit brev", `<textarea data-k="letter" maxlength="600" style="min-height:180px" placeholder="Kære ${esc(f.recipient || "…")},">${esc(f.letter)}</textarea>`, "Dine egne ord, højst 600 tegn. Hele gaven gemmes i QR-koden, så kort er bedst.")}
      ${field("Pakkeliste (én ting pr. linje)", `<textarea data-k="packing" placeholder="Gode sko&#10;Varm jakke&#10;En mønt til fontænen">${esc(f.packing)}</textarea>`)}
      ${field("Fire seværdigheder (passets stempler I–IV)", `<div class="row2">${[0, 1, 2, 3].map((i) => input(`sights.${i}`, { ph: ["Trevi-fontænen", "Colosseum", "Pantheon", "Vatikanet"][i] })).join("")}</div>`, "Stemplerne viser kun romertal og neutrale symboler. Navnene afsløres efter check-in.")}`;
    case 5: return `
      <h2>Billeder</h2>
      <div class="field"><label>Pasfoto af modtageren</label>
        <div class="photo-pick">
          <div class="ph" id="photoBox" style="cursor:pointer">${photo ? `<img src="${photo}" alt="Pasfoto">` : "+ Vælg foto"}</div>
          <div class="help" style="margin-top:0">Bruges kun i det printede pas og forlader aldrig din computer. Et portræt, hvor ansigtet fylder godt, virker bedst. Billedet må ikke afsløre destinationen.</div>
        </div>
        <input type="file" accept="image/*" id="photoInput" hidden>
      </div>
      ${field("Billeder af hotellet (valgfri, links)", [0, 1, 2].map((i) => input(`hotelImages.${i}`, { ph: "https://…/billede.jpg", style: "margin-bottom:8px" })).join(""), "Indsæt links til billeder, fx fra hotellets hjemmeside eller en fri billedbank. Højreklik på et billede og vælg “Kopiér billedadresse”.")}
      ${field("Billeder af byen (valgfri, links)", [0, 1, 2].map((i) => input(`cityImages.${i}`, { ph: "https://…/billede.jpg", style: "margin-bottom:8px" })).join(""))}
      ${field("Pasfoto-opgaven under check-in", input("photoTask"), "Modtageren tager et foto under check-in. Det kommer med på boardingkortet og bliver på telefonen.")}`;
    case 6: {
      const sp = spoilers();
      const row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
      const imgs = [...f.hotelImages, ...f.cityImages].filter((u) => u.trim()).length;
      return `
      <h2>Tjek og betal</h2>
      ${sp.length ? `<div class="notice warn"><b>Mulige spoilere.</b> Det her ser modtageren før afsløringen:<ul style="margin:8px 0 0;padding-left:20px">${sp.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>`
        : `<div class="notice ok">Automatisk spoiler-tjek: ingen tekster før afsløringen nævner destinationen.</div>`}
      <div class="field">
        <label style="font-weight:400;display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-confirm="photo" style="width:auto;margin-top:4px" ${confirmed.photo ? "checked" : ""}> Pasfotoet viser intet, der afslører destinationen.</label>
        <label style="font-weight:400;display:flex;gap:10px;align-items:flex-start;margin-top:8px"><input type="checkbox" data-confirm="hints" style="width:auto;margin-top:4px" ${confirmed.hints ? "checked" : ""}> Det første hint er svært nok til, at det ikke afslører destinationen med det samme.</label>
      </div>
      <table class="summary"><tbody>
        ${row("Modtager", esc(f.recipient) + (f.recipientAge ? `, ${esc(f.recipientAge)} år` : ""))}
        ${row("Giver", esc(f.giver))}
        ${row("Flyselskab", esc(f.airline))}
        ${row("Booking / pas", `<span class="mono">${esc(f.bookingNumber)} / ${esc(f.passportNumber)}</span>`)}
        ${row("Rute", `${esc(f.fromCode)} ${esc(f.fromCity)} → ${esc(f.destCode)} ${esc(f.destCity)} <span class="muted">(hemmelig)</span>`)}
        ${row("Udrejse", `${longDate(f.outDate)} kl. ${esc(f.outTime)}`)}
        ${row("Hjemrejse", `${longDate(f.homeDate)} kl. ${esc(f.homeTime)}`)}
        ${row("Sæder", `${esc(f.seat)} (modtager), ${esc(f.giverSeat)} (dig)`)}
        ${row("Godkendte svar", esc([f.destCity, ...f.passwords].join(", ")))}
        ${row("Hotel", esc(f.hotelName))}
        ${row("Billedlinks", String(imgs))}
      </tbody></table>
      <p class="muted" style="margin-top:18px;font-size:.9rem">Efter betaling bliver du sendt tilbage hertil og får printfilen og linket til check-in med det samme. Brug samme browser hele vejen.</p>`;
    }
  }
}

const $ = (s, r = document) => r.querySelector(s);

function render() {
  $("#stepLabel").textContent = `Trin ${step + 1} af ${STEPS.length} · ${STEPS[step]}`;
  $("#progress").innerHTML = STEPS.map((_, i) => `<span class="${i <= step ? "on" : ""}"></span>`).join("");
  $("#cancelNote").hidden = !(cancelled && step === 0);
  const last = step === STEPS.length - 1;
  $("#panel").innerHTML = stepHtml() + `
    <div class="err" id="err">${esc(error)}</div>
    <div class="wiz-nav">
      ${step > 0 ? `<button type="button" class="btn btn-ghost" id="back">Tilbage</button>` : "<span></span>"}
      ${last ? `<button type="button" class="btn btn-primary" id="pay">${CONFIG.paymentLink && !CONFIG.skipPayment ? `Betal ${CONFIG.priceKr} kr.` : `Generér gaven (testtilstand)`}</button>`
        : `<button type="button" class="btn btn-primary" id="next">Næste</button>`}
    </div>`;
  bind();
}

function bind() {
  const panel = $("#panel");
  panel.querySelectorAll("[data-k]").forEach((el) => {
    el.addEventListener("input", () => {
      let v = el.value;
      if (el.hasAttribute("data-upper")) { v = v.toUpperCase(); el.value = v; }
      if (el.dataset.k === "recipientAge") { v = v.replace(/\D/g, ""); el.value = v; }
      setK(el.dataset.k, v);
    });
  });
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
      photo = await downscale(file, 800, 0.85);
      try { localStorage.setItem(PHOTO_KEY, photo); } catch {}
      render();
    };
  }
  $("#back") && ($("#back").onclick = () => { error = ""; step--; render(); });
  $("#next") && ($("#next").onclick = next);
  $("#pay") && ($("#pay").onclick = pay);
}

function next() {
  // Fang tekst skrevet i et chip-felt uden at trykke "Tilføj"
  document.querySelectorAll("[data-chips]").forEach((box) => {
    const t = box.querySelector("[data-chip-input]").value.trim();
    const k = box.dataset.chips;
    if (t && !f[k].some((x) => normalize(x) === normalize(t))) f[k].push(t);
  });
  error = validate(step);
  if (error) { render(); return; }
  if (step === 0 && !f.airline) {
    const first = f.giver.trim().split(" ")[0];
    f.airline = `${first}${/[sxz]$/i.test(first) ? "'" : "s"} Airways`;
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
  for (let s = 0; s < 6; s++) {
    const e = validate(s);
    if (e) { step = s; error = e; render(); return; }
  }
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
render();
