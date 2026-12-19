import { theme, applyColors, designed } from "./themes.js";
import { CONFIG } from "./config.js";
import { DEMO } from "./demo.js";
import { motifSvg, cleanStamp } from "./motifs.js";
import { imageSrc, giftHash, callFunction, DEFAULT_PHOTO_TASK, normalize, unpackGift, openReveal, hashAnswer, shortDate, longDate, boardingTime, esc, safeUrl } from "./core.js";

const $ = (s) => document.querySelector(s);
const ORDER = ["login", "trip", "security", "photo", "seat", "dest", "reveal"];
const stepper = () => [["Log ind", ["login"]], [t.bookingStep, ["trip"]], [t.codes ? "Sikkerhed" : "Foto", ["security", "photo"]], ...(t.codes ? [[t.seat, ["seat"]]] : []), [t.card[0].toUpperCase() + t.card.slice(1), ["dest", "reveal"]]];
const ROMAN = ["I", "II", "III", "IV"];

let g, t, sealed, reveal = null;
const st = { stage: "login", tries: 0, err: "", secQ: 1, manual: false, photo: "", seat: "", hints: 0, busy: false, shareMsg: "" };

function shell() {
  document.title = `${g.airline} · ${t.checkin}`;
  $("#ci").innerHTML = `
    <div class="ci-top"><div class="in"><span>Dansk</span><span>DKK</span><span>${esc(g.airline)} Club</span></div></div>
    <header class="ci-head"><div class="in"><div class="ci-logo"><i>${t.icon}</i>${esc(g.airline)}</div>
      <nav class="ci-menu">${t.menu.map((m) => `<span>${m}</span>`).join("")}</nav></div></header>
    <div class="ci-steps"><div class="in" id="stepper"></div></div>
    <div class="ci-info"><div class="in">${esc(t.checkin)} ${t.codes ? `for ${esc(t.number.toLowerCase())} ${esc(g.flightNo)}` : `hos ${esc(g.airline)}`} den ${longDate(g.outDate)} er nu åben.</div></div>
    <main class="ci-main" id="main"></main>
    <footer class="ci-foot"><div class="in">
      <div><b>${esc(g.airline)}</b>Om os<br>Presse<br>Karriere</div>
      <div><b>${t.footer[0]}</b>${t.footer[1]}</div>
      <div><b>Kundeservice</b>Kontakt<br>Hjælp<br>♡ ${t.icon} ◎</div>
      <div class="copy"><span>© ${new Date().getFullYear()} ${esc(g.airline)}</span><span>${t.footer[2]}</span></div>
    </div></footer>
    <input type="file" accept="image/*" capture="user" hidden id="file">`;
  $("#file").onchange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    st.photo = await fileToDataUrl(file);
    render();
  };
}

// Overgang mellem trinene som på en rigtig flyselskabsside: først en grøn bekræftelse i kortet
// (fx "Booking fundet"), derefter en spinner i selve kortet, mens resten af siden bliver stående.
function wait(msg, next, ms = 1100, okText = "") {
  const card = document.querySelector("#main .ci-card");
  const go = () => {
    Object.assign(st, { tries: 0, err: "", manual: false, stage: next });
    render();
    scrollTo({ top: 0, behavior: "smooth" });
  };
  if (!card) {
    const w = document.createElement("div");
    w.className = "ci-wait";
    w.innerHTML = `<div class="ci-spin"></div>${esc(msg)}`;
    document.body.appendChild(w);
    return setTimeout(() => { w.remove(); go(); }, ms);
  }
  card.querySelectorAll("input, button").forEach((el) => (el.disabled = true));
  card.querySelector(".ci-err")?.remove();
  const load = () => {
    card.style.minHeight = `${Math.min(card.offsetHeight, 320)}px`;
    card.classList.add("ci-loading");
    card.innerHTML = `<div class="ci-spin"></div><div>${esc(msg)}</div>`;
    setTimeout(go, ms);
  };
  if (!okText) return load();
  card.insertAdjacentHTML("beforeend", `<div class="ci-ok ci-done"><span aria-hidden="true">✓</span> ${esc(okText)}</div>`);
  setTimeout(load, 700);
}

const flightGrid = (items) => `<div class="g">${items.map(([l, v]) => `<div><small>${l}</small><b>${esc(v)}</b></div>`).join("")}</div>`;

function view() {
  const testSkip = CONFIG.testMode ? `<button type="button" class="ci-btn sec" id="testskip">Spring over (testtilstand)</button>` : "";
  switch (st.stage) {
    case "login": return `
      <form class="ci-card" id="form">
        <h2>${esc(t.checkin)}</h2>${t.codes ? `<p>Log ind med bookingnummeret fra ${esc(t.g.ticketDef)}.</p>
        <div class="ci-field"><label>Bookingnummer</label><input class="code" id="in" autocomplete="off" autocapitalize="characters" placeholder="ABC123"></div>`
        : `<p>Skriv dit fornavn, som det står på ${esc(t.g.ticketDef)}.</p>
        <div class="ci-field"><label>Fornavn</label><input id="in" autocomplete="off" placeholder="Dit fornavn"></div>`}
        <button class="ci-btn">Find min ${t.booking}</button>${testSkip}
        ${st.err ? `<div class="ci-err">${st.err}</div>` : ""}
        ${st.tries >= 3 && t.codes ? `<div class="ci-help"><b>Hjælp:</b> Bookingnummeret står på ${esc(t.g.ticketDef)}, under QR-koden og nederst til højre. Det består af bogstaver og tal.</div>` : ""}
      </form>`;
    case "trip": return `
      <div class="ci-card">
        <h2>Din ${t.booking}</h2><p>Hej ${esc(g.recipient)}. Bekræft venligst, at dette er din ${t.booking}.</p>
        <div class="flight">
          <div class="r"><div><div class="c${t.codes ? "" : " txt"}">${esc(t.codes ? g.fromCode : g.fromCity)}</div><div class="ct">${esc(t.codes ? g.fromCity : t.from)}</div></div>
            <div class="pl"><span>${t.icon}</span></div>
            <div style="text-align:right"><div class="c q">???</div><div class="ct">${esc(t.afterCheckin)}</div></div></div>
          ${flightGrid([t.codes ? [t.number, g.flightNo] : ["Sammen med", g.giver.toUpperCase()], [t.outTime, `${shortDate(g.outDate)} ${g.outTime}`], [t.home, `${shortDate(g.homeDate)} ${g.homeTime}`],
            [t.holder, g.recipient.toUpperCase()], [t.early, boardingTime(g.outTime)], [t.klasse[0], g.tc && t.classes ? t.classes[g.tc - 1] : t.klasse[1]]])}
        </div>
        <button class="ci-btn" id="ok">Ja, det er min ${t.booking}</button>
      </div>`;
    case "security": return `
      <form class="ci-card" id="form">
        <h2>Sikkerhedstjek</h2><p>Af sikkerhedshensyn skal du besvare et spørgsmål.</p>
        ${!st.manual ? `
          <div class="ci-field"><label>Hvad er dit pasnummer?</label>
            <input id="in" class="code" autocomplete="off" placeholder="Står i dit pas"></div>
          <button class="ci-btn">Bekræft</button>${testSkip}
          ${st.err ? `<div class="ci-err">${st.err}</div>` : ""}
          ${st.tries >= 1 ? `<div class="ci-help">Tip: Pasnummeret står på personsiden i dit pas.</div>` : ""}`
        : `<div class="ci-ok"><b>En medarbejder har godkendt dig manuelt.</b> Du kan fortsætte din check-in.</div>
           <button type="button" class="ci-btn" id="cont">Fortsæt</button>`}
      </form>`;
    case "photo": return `
      <div class="ci-card">
        <h2>${t.photoTitle}</h2><p>${esc(g.photoTask)}</p>
        <div class="selfie" data-pick style="cursor:pointer">${st.photo ? `<img src="${st.photo}" alt="Dit foto">` : "📷 Tryk for at tage et foto"}</div>
        <p style="font-size:.8rem;text-align:center">Fotoet bliver på din telefon og bruges kun på ${esc(t.g.cardDef)}.</p>
        ${st.photo ? `<button class="ci-btn" id="use">Brug dette foto</button><button class="ci-btn sec" data-pick>Tag et nyt</button>`
          : `<button class="ci-btn" data-pick>Tag foto</button><button class="ci-btn sec" id="skip">Spring over</button>`}
      </div>`;
    case "seat": {
      const initial = g.giver.charAt(0).toUpperCase();
      let cells = "";
      const start = Math.max(1, (parseInt(g.seat, 10) || 1) - 2);
      for (let r = start; r < start + 6; r++) {
        ["A", "B", "C", "D", "E", "F"].forEach((l, li) => {
          if (li === 3) cells += `<div class="aisle">${r}</div>`;
          const id = `${r}${l}`;
          const free = id === g.seat, giver = id === g.giverSeat;
          const cls = free ? (st.seat === id ? "seat free sel" : "seat free") : giver ? "seat giver" : "seat";
          cells += `<button type="button" class="${cls}" ${free ? `data-seat="${id}"` : "disabled"} ${giver ? `title="Optaget af ${esc(g.giver)}"` : ""}>${giver ? esc(initial) : free ? id : ""}</button>`;
        });
      }
      return `
      <div class="ci-card">
        <h2>${esc(t.seatTitle)}</h2><p>${esc(t.seatIntro)}</p>
        <div class="seatmap">${cells}</div>
        <div class="legend"><span><i style="background:#fff;border:2px solid #2f7d4f"></i>Ledig</span><span><i style="background:#d7d2c7"></i>Optaget</span><span><i style="background:#1e2a44"></i>${esc(g.giver)}</span></div>
        ${st.seat ? `<div class="ci-ok">${esc(t.seat)} ${esc(st.seat)} er valgt. Du sidder ved siden af ${esc(g.giver)} på ${esc(g.giverSeat)}.</div>` : ""}
        <button class="ci-btn" id="ok" ${st.seat ? "" : "disabled"}>Bekræft ${esc(t.seat.toLowerCase())}</button>
      </div>`;
    }
    case "dest": return `
      <form class="ci-card" id="form">
        <h2>${esc(t.guessTitle)}</h2>
        <p>${esc(t.guessText)}</p>
        <div class="ci-field"><label>${esc(t.guessLabel)}</label><input id="in" autocomplete="off" placeholder="${esc(t.guessPh)}"></div>
        <button class="ci-btn" ${st.busy ? "disabled" : ""}>${st.busy ? "Tjekker…" : esc(t.unlock)}</button>
        ${CONFIG.testMode ? `<div class="ci-help">Testtilstand: svaret er krypteret og kan ikke springes over. Brug svaret fra formularen. Lod du feltet stå tomt, er svaret eksemplet “${esc(t.toPh[1])}”.</div>` : ""}
        ${st.err ? `<div class="ci-err">${st.err}</div>` : ""}
        ${g.hints.slice(0, st.hints).map((h, i) => `<div class="hint"><b>HINT ${i + 1}</b>${esc(h)}</div>`).join("")}
        ${st.hints < g.hints.length ? `<button type="button" class="ci-btn sec" id="hint">${st.hints === 0 ? "Giv mig et hint" : "Giv mig et hint mere"}</button>` : ""}
      </form>`;
    case "reveal": {
      const r = reveal;
      const gallery = (list, alt) => list.length ? `<div class="gallery">${list.map((u, i) => `<img src="${esc(imageSrc(u, CONFIG.imageBase))}" alt="${esc(alt)} ${i + 1}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`).join("")}</div>` : "";
      return `
      <div class="reveal-hero"><div class="eyebrow">${esc(eyebrow())}</div><h1>${esc(r.dy)}!</h1>
        <p style="color:#5d6678">${g.outDate === g.homeDate ? `${longDate(g.outDate)} kl. ${esc(g.outTime)}` : `${longDate(g.outDate)} til ${longDate(g.homeDate)}`}</p></div>
      <div class="bcard">
        <div class="bcard-h"><span>${esc(g.airline)}</span><span>${esc(g.tc && t.classes ? t.classes[g.tc - 1].toUpperCase() : t.ticketEn)}</span></div>
        <div class="bcard-b">
          <div>${t.codes ? `<div class="bcard-r"><span class="c">${esc(g.fromCode)}</span><span style="color:var(--t-gold)">${t.icon}</span><span class="c d">${esc(r.dc)}</span></div>` : `<div class="bcard-r"><span class="c d txt">${esc(r.dy)}</span></div>`}
            <div style="font-size:.82rem;color:#5d6678">${t.codes ? `${esc(g.fromCity)} → ${esc(r.dy)}` : esc(r.hn)}</div></div>
          <div class="bcard-photo" ${st.photo ? "" : "data-pick"}>${st.photo ? `<img src="${st.photo}" alt="">` : ""}</div>
        </div>
        <div class="bcard-g">${[[t.holder.toUpperCase(), g.recipient.toUpperCase()], ...(t.codes ? [[t.number.toUpperCase(), g.flightNo]] : [["MED", g.giver.toUpperCase()]]), [t.outTime.toUpperCase(), `${shortDate(g.outDate)} ${g.outTime}`], t.codes ? [t.seat.toUpperCase(), st.seat || g.seat] : [t.home.toUpperCase(), shortDate(g.homeDate)]]
          .map(([l, v]) => `<div><small>${l}</small><b>${esc(v)}</b></div>`).join("")}</div>
      </div>
      ${st.photo ? "" : `<div class="ci-card"><h2>Mangler: dit foto</h2><p>${esc(g.photoTask)} Så kommer det med på ${esc(t.g.cardDef)}.</p><button class="ci-btn" data-pick>Tag foto</button></div>`}
      <div class="ci-card"><button class="ci-btn" style="margin-top:0" id="share">Send ${esc(t.card)} til ${esc(g.giver)}</button>
        ${st.shareMsg ? `<div class="ci-ok">${esc(st.shareMsg)}</div>` : ""}</div>
      <div class="ci-card"><h2>Et brev til dig</h2><div class="letter">${esc(r.l)}</div></div>
      <div class="ci-card"><h2>${esc(t.details)}</h2>
        <div class="flight" style="margin-bottom:0">${flightGrid([[t.out, `${shortDate(g.outDate)} ${g.outTime}`], [t.home, `${shortDate(g.homeDate)} ${g.homeTime}`], ["Med", g.giver.toUpperCase()]]).replace('class="g"', 'class="g" style="margin-top:0;padding-top:0;border-top:0"')}</div>
        <h3 style="font:1.2rem var(--t-display);margin:18px 0 4px">${esc(r.hn)}</h3>
        ${r.hd ? `<p>${esc(r.hd)}</p>` : ""}${gallery(r.hi, r.hn)}
      </div>
      ${r.ci.length ? `<div class="ci-card"><h2>${esc(r.dy)}</h2>${gallery(r.ci, r.dy)}</div>` : ""}
      <div class="ci-card"><h2>${esc(t.stampGuide)}</h2><p>Nu kan du se, hvad de fire stempler står for.</p>
        <div class="stampguide">${r.s.map((s, i) => `<div><b>${ROMAN[i]}</b>${stampArt(i)}<span>${esc(s)}</span></div>`).join("")}</div></div>
      ${r.p.length ? `<div class="ci-card"><h2>Pakkeliste</h2><ul class="packing">${r.p.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>` : ""}`;
    }
  }
}

function render() {
  const idx = ORDER.indexOf(st.stage);
  if (st.stage === "reveal" && !st.fxDone && !new URLSearchParams(location.search).has("preview")) {
    st.fxDone = true;
    setTimeout(() => celebrate(reveal?.fx), 300);
  }
  $("#stepper").innerHTML = stepper().map(([label, stages], i) => {
    const first = ORDER.indexOf(stages[0]), last = ORDER.indexOf(stages[stages.length - 1]);
    const cls = idx > last || st.stage === "reveal" ? "done" : idx >= first ? "on" : "";
    return `<div class="ci-step ${cls}"><div class="dot">${cls === "done" ? "✓" : i + 1}</div>${label}</div>`;
  }).join("");
  const shake = st.shake; st.shake = false;
  $("#main").innerHTML = view() + (st.stage !== "reveal"
    ? `<div class="ci-boxes">${t.infoBoxes.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join("")}</div>` : "");
  if (shake) $("#in")?.classList.add("shake");
  bind();
}

function bind() {
  const form = $("#form");
  if (form) form.onsubmit = (e) => { e.preventDefault(); submit($("#in")?.value || ""); };
  document.querySelectorAll("[data-pick]").forEach((b) => (b.onclick = () => $("#file").click()));
  document.querySelectorAll("[data-seat]").forEach((b) => (b.onclick = () => { st.seat = b.dataset.seat; render(); }));
  const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
  on("#ok", () => st.stage === "trip" ? wait(t.waits[1], t.codes ? "security" : "photo") : wait(t.waits[4], "dest", 1100, `${t.seat} ${st.seat || g.seat} er reserveret`));
  on("#cont", afterManual);
  const afterPhoto = t.codes ? "seat" : "dest";
  on("#use", () => wait("Gemmer foto…", afterPhoto, 900, "Fotoet er godkendt"));
  on("#skip", () => wait(t.codes ? t.waits[3] : "Gør klar til det sidste trin…", afterPhoto, 900));
  on("#hint", () => { st.hints++; render(); });
  on("#testskip", () => st.stage === "login" ? wait(t.waits[0], "trip", 300) : afterManual());
  on("#share", shareCard);
}

const matches = async (answer, hashes) => hashes.includes(await hashAnswer(g.salt, answer));

async function submit(val) {
  if (!val.trim()) return;
  if (st.stage === "login") {
    const ok = t.codes ? await matches(val, [g.hb]) : normalize(val) === normalize(g.recipient);
    if (ok) return wait(t.waits[0], "trip", 1100, `${t.booking[0].toUpperCase() + t.booking.slice(1)} fundet`);
    st.tries++;
    if (!t.codes && st.tries >= 3) return wait(t.waits[0], "trip");
    st.shake = true; st.err = t.codes ? "Vi kan ikke finde en booking med det nummer." : "Vi kan ikke finde en billet i det navn. Tjek stavemåden."; return render();
  }
  if (st.stage === "security") {
    if (await matches(val, [g.hp])) return wait(t.waits[2], "photo", 1100, "Identitet bekræftet");
    st.tries++;
    if (st.tries >= 3) { st.manual = true; st.err = ""; } else { st.shake = true; st.err = "Svaret stemmer ikke med vores oplysninger. Prøv igen."; }
    return render();
  }
  if (st.stage === "dest") {
    st.busy = true; render();
    const r = await openReveal(sealed, val);
    st.busy = false;
    if (r) { reveal = r; return wait(t.issuing, "reveal", 1800, "Rigtigt gættet!"); }
    st.tries++; st.shake = true; st.err = t.guessWrong;
    if (st.tries >= 3) st.hints = Math.max(st.hints, Math.min(g.hints.length, st.tries - 2));
    render();
    $("#in").value = val;
  }
}

function afterManual() { wait(t.waits[2], "photo"); }

async function fileToDataUrl(file, max = 1400) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url);
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85);
  } finally { URL.revokeObjectURL(url); }
}
function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

async function shareCard() {
  const r = reveal;
  const W = 1080, H = st.photo ? 1350 : 900, cx = 70, cy = 120, cw = W - 140, ch = H - 240;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#f4f1ea"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#fff"; x.beginPath(); x.roundRect(cx, cy, cw, ch, 40); x.fill();
  x.save(); x.beginPath(); x.roundRect(cx, cy, cw, 170, [40, 40, 0, 0]); x.clip(); x.fillStyle = t.colors.main; x.fillRect(cx, cy, cw, 170); x.restore();
  x.fillStyle = "#fff"; x.font = `56px ${t.font.display}`; x.fillText(g.airline, cx + 50, cy + 105);
  x.fillStyle = t.colors.gold; x.font = "bold 26px 'Space Mono', monospace"; x.textAlign = "right"; x.fillText(t.ticketEn, cx + cw - 50, cy + 100); x.textAlign = "left";
  if (t.codes) {
    x.fillStyle = t.colors.main; x.font = "bold 120px 'Space Mono', monospace"; x.fillText(g.fromCode, cx + 50, cy + 340);
    x.fillStyle = t.colors.accent; x.textAlign = "right"; x.fillText(r.dc, cx + cw - 50, cy + 340);
    x.fillStyle = "#5d6678"; x.font = "32px Inter, sans-serif"; x.fillText(r.dy, cx + cw - 50, cy + 390); x.textAlign = "left"; x.fillText(g.fromCity, cx + 50, cy + 390);
    x.fillStyle = t.colors.gold; x.font = "60px sans-serif"; x.textAlign = "center"; x.fillText(t.icon, W / 2, cy + 320); x.textAlign = "left";
  } else {
    x.textAlign = "center";
    x.fillStyle = "#5d6678"; x.font = "bold 26px 'Space Mono', monospace"; x.fillText(eyebrow(), W / 2, cy + 270);
    x.fillStyle = t.colors.accent; let size = 84; x.font = `${size}px ${t.font.display}`;
    while (x.measureText(r.dy).width > cw - 100 && size > 40) { size -= 4; x.font = `${size}px ${t.font.display}`; }
    x.fillText(r.dy, W / 2, cy + 370);
    x.textAlign = "left";
  }
  const py = cy + 450;
  if (st.photo) {
    try {
      const img = await loadImg(st.photo);
      const pw = 420, ph = 520, s = Math.max(pw / img.width, ph / img.height), sw = pw / s, sh = ph / s;
      x.save(); x.beginPath(); x.roundRect(W / 2 - pw / 2, py, pw, ph, 28); x.clip();
      x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, W / 2 - pw / 2, py, pw, ph); x.restore();
    } catch {}
  }
  const fy = st.photo ? py + 600 : py + 40;
  [[t.holder.toUpperCase(), g.recipient.toUpperCase()], ["DATO", shortDate(g.outDate)], [t.outTime.toUpperCase(), g.outTime], t.codes ? [t.seat.toUpperCase(), st.seat || g.seat] : ["MED", g.giver.toUpperCase()]].forEach(([l, v], i) => {
    const fx = cx + 50 + i * ((cw - 100) / 4);
    x.fillStyle = "#8a92a3"; x.font = "22px 'Space Mono', monospace"; x.fillText(l, fx, fy);
    x.fillStyle = "#1e2a44"; x.font = "bold 34px 'Space Mono', monospace"; x.fillText(v, fx, fy + 46);
  });
  x.fillStyle = "#2f7d4f"; x.font = "bold 30px Inter, sans-serif"; x.textAlign = "center"; x.fillText(`✓ ${t.done}`, W / 2, cy + ch - 50);
  const blob = await new Promise((res) => c.toBlob(res, "image/png"));
  if (!blob) return;
  const file = new File([blob], `${t.card}.png`, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: `Min ${t.card}`, text: `${t.doneShare} ${t.icon} ${r.dy}` }); st.shareMsg = "Sendt!"; } catch {}
  } else {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `${t.card}.png`; a.click();
    st.shareMsg = `Billedet er gemt. Send det til ${g.giver}.`;
  }
  render();
}

// Live-preview i formularen: siden får data fra formularen og viser afsløringen.
let lastFx = 0;
function previewMode() {
  document.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); }, true);
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.data?.type !== "preview") return;
    const d = e.data;
    const y = scrollY;
    t = designed(theme(d.tpl), d.design);
    applyColors(t);
    g = d.g; reveal = d.reveal;
    Object.assign(st, { stage: "reveal", photo: d.photo || "", seat: g.seat });
    shell(); render();
    scrollTo(0, y);
    if (d.reveal.fx !== lastFx) { lastFx = d.reveal.fx; if (lastFx) celebrate(lastFx); }
    parent.postMessage({ type: "preview-rendered" }, location.origin);
  });
  parent.postMessage({ type: "preview-ready" }, location.origin);
}

(async () => {
  if (new URLSearchParams(location.search).has("preview")) return previewMode();
  try {
    let data = location.hash.slice(1);
    if (!data) throw new Error("tom");
    const demo = data === "eksempel" || data === DEMO.gift;
    if (demo) data = DEMO.gift;
    if (!demo && !CONFIG.skipPayment && !(await registered(location.href))) {
      $("#ci").innerHTML = `<div style="padding:80px 24px;text-align:center"><h2 style="font-family:'DM Serif Display',serif">Gaven er ikke aktiveret</h2>
        <p style="color:#5d6678">Denne check-in er ikke registreret som betalt. Kontakt den, der gav dig gaven.</p></div>`;
      return;
    }
    const { pub: p, sealed: s } = await unpackGift(data);
    sealed = s;
    const [recipient, giver, airline, flightNo, fromCode, fromCity, outDate, outTime, homeDate, homeTime, seat, giverSeat, hints, task, salt, hb, hp, hw, tpl, design, ex] = p;
    t = designed(theme(tpl), design);
    applyColors(t);
    g = { recipient, giver, airline, flightNo, fromCode, fromCity, outDate, outTime, homeDate, homeTime, seat, giverSeat, hints,
      photoTask: task || DEFAULT_PHOTO_TASK, salt, hb, hp, hw, tc: ex?.[0] || 0, tn: ex?.[1] || "", pb: ex?.[2] || "" };
    shell();
    if (demo) $("#ci").insertAdjacentHTML("afterbegin", `<div class="ci-demo">Eksempel · bookingnummer <b>${DEMO.booking}</b> · pasnummer <b>${DEMO.pass}</b> · <a href="lav.html">Lav din egen gave</a></div>`);
    render();
  } catch {
    $("#ci").innerHTML = `<div style="padding:80px 24px;text-align:center"><h2 style="font-family:'DM Serif Display',serif">Check-in kunne ikke åbnes</h2>
      <p style="color:#5d6678">Linket er ufuldstændigt. Scan QR-koden igen.</p></div>`;
  }
})();

// Tjek at gaven er registreret efter betaling. Svarer serveren ikke efter tre forsøg,
// lukkes modtageren ind alligevel, så en driftsforstyrrelse aldrig ødelægger selve afsløringen.
async function registered(url) {
  const gift_hash = await giftHash(url);
  for (let i = 0; i < 3; i++) {
    try {
      const r = await callFunction(CONFIG.supabaseFunctions, "check-gift", { gift_hash });
      if (r.valid === true) return true;
      if (r.valid === false) return false;
    } catch {}
    await new Promise((res) => setTimeout(res, 800 * (i + 1)));
  }
  return true;
}

// Den valgte overskrift over afsløringen (0 = skabelonens standard)
function eyebrow() { return (reveal?.e && t.eyebrows?.[reveal.e]) || t.revealEyebrow; }

// Effekt ved afsløringen: konfetti, hjerter eller guldstjerner, der falder over skærmen.
function celebrate(kind) {
  if (!kind || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelector(".fx")?.remove();
  const c = t.colors, box = document.createElement("div");
  box.className = "fx"; box.setAttribute("aria-hidden", "true");
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  for (let i = 0; i < 70; i++) {
    const el = document.createElement("i");
    el.className = kind === 1 ? "fx-c" : "fx-s";
    if (kind === 1) el.style.background = pick([c.main, c.accent, c.gold, c.foil, "#ffffff"]);
    else { el.textContent = kind === 2 ? "♥" : "★"; el.style.color = kind === 2 ? pick([c.accent, "#e0607e", c.gold]) : pick([c.gold, c.foil, "#f5d77a"]); el.style.fontSize = `${10 + Math.random() * 14}px`; }
    el.style.left = `${Math.random() * 100}%`;
    el.style.animationDelay = `${Math.random() * 1.2}s`;
    el.style.animationDuration = `${2.4 + Math.random() * 1.8}s`;
    el.style.setProperty("--x", `${(Math.random() - 0.5) * 120}px`);
    el.style.setProperty("--r", `${(Math.random() - 0.5) * 720}deg`);
    box.appendChild(el);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 5000);
}

// Stemplets motiv i stempelguiden: uploadet foto, valgt stregtegning eller skabelonens symbol.
function stampArt(i) {
  const v = cleanStamp(reveal?.st?.[i]);
  if (v.startsWith("i:")) return `<img class="sg-img" src="${esc(imageSrc(v.slice(2), CONFIG.imageBase))}" alt="" referrerpolicy="no-referrer">`;
  if (v.startsWith("m:")) return `<i class="sg-ic">${motifSvg(v.slice(2))}</i>`;
  return `<i class="sg-ic">${esc(i === 0 ? t.icon : t.stampSyms[i - 1])}</i>`;
}
