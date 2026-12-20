import { motifSvg, cleanStamp } from "./motifs.js";
// Printarkene (pas og billet). Bruges både af gave-siden og af live-previewet i formularen.
import { shortDate, longDate, boardingTime, esc } from "./core.js";

function mrzClean(s) {
  return String(s).toUpperCase().replace(/Æ/g, "AE").replace(/Ø/g, "OE").replace(/Å/g, "AA").normalize("NFD").replace(/[^A-Z0-9]/g, "<");
}
const pad = (s, n) => (s + "<".repeat(n)).slice(0, n);

// Baggrundsmønster på passets indersider: 0 bølger, 1 prikker, 2 striber, 3 rosetter, 4 intet
export function guilloche(pattern = 0, tint = "#c9a96a") {
  let out = "";
  const rosette = (cx, cy, rx, ry, n) => { for (let i = 0; i < n; i++) out += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#d8bfc4" stroke-width="0.3" transform="rotate(${(i * 180) / n} ${cx} ${cy})"/>`; };
  if (pattern === 0) {
    for (let i = 0; i < 26; i++) {
      const y = 8 + i * 8, a = 3 + (i % 4);
      let d = `M0 ${y}`;
      for (let x = 0; x <= 150; x += 5) d += ` L${x} ${(y + Math.sin(x / 9 + i * 0.6) * a).toFixed(2)}`;
      out += `<path d="${d}" fill="none" stroke="${tint}" stroke-width="0.35"/>`;
    }
    rosette(110, 150, 28, 9, 24);
  } else if (pattern === 1) {
    for (let y = 4; y < 210; y += 6) for (let x = (y / 6) % 2 ? 3 : 6; x < 150; x += 6) out += `<circle cx="${x}" cy="${y}" r="0.55" fill="${tint}"/>`;
  } else if (pattern === 2) {
    for (let k = -210; k < 150; k += 5) out += `<path d="M${k} 210 L${k + 210} 0" stroke="${tint}" stroke-width="0.3"/>`;
  } else if (pattern === 3) {
    for (const [cx, cy] of [[37, 52], [111, 52], [37, 158], [111, 158]]) rosette(cx, cy, 26, 8, 20);
  }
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

export function sheets(g, photo, qrSvg, t) {
  const route = (code, city) => t.codes ? `<div class="bpp-code">${esc(code)}</div><div class="bpp-city">${esc(city)}</div>` : `<div class="bpp-code txt">${esc(city)}</div><div class="bpp-city">${esc(t.from)}</div>`;
  const issued = longDate(g.issued);
  const mrzCode = mrzClean(t.codes ? g.flightNo.replace(/\s/g, "").slice(0, 2) : g.airline).replace(/</g, "").slice(0, 3) || "XX";
  const mrz1 = pad(`${t.codes ? "P" : "V"}<${mrzCode}${mrzClean(g.recipient)}<<${mrzClean(g.giver)}`, 44);
  const mrz2 = pad(`${mrzClean(t.codes ? g.passportNumber : serialOf(g))}<${g.outDate.replace(/-/g, "").slice(2)}<${mrzClean(g.fromCode || g.fromCity).slice(0, 3)}<<<${g.homeDate.replace(/-/g, "").slice(2)}`, 44);
  const img = photo ? `<div class="photo-img" style="background-image:url(&quot;${photo.replace(/"/g, "%22")}&quot;)"></div>` : "";
  const pf = (l, v, mono) => `<div class="pf"><label>${esc(l)}</label><b${mono ? ' class="mono"' : ""}>${esc(v)}</b></div>`;
  const fly = t.codes;
  const docNo = fly ? g.passportNumber : serialOf(g);
  const code = mrzClean(fly ? g.flightNo.replace(/\s/g, "").slice(0, 2) : g.airline).replace(/</g, "").slice(0, 3) || "XX";
  const docEn = { PAS: "PASSPORT" }[t.coverTitle] || `${t.coverTitle} PASS`;
  const pdate = (iso) => `${shortDate(iso)} ${String(iso).slice(0, 4)}`;
  const micro = `${g.airline.toUpperCase()} · ${docNo} · `.repeat(14);
  const bf = (l, v) => `<div><label>${l}</label><b>${esc(v)}</b></div>`;
  return `
  <div class="sheet" data-label="Ark 1 · forside (yderside af passet)" data-note="✂ Klip passet ud ved hjørnemærkerne, og fold det ved de midterste mærker">
    <div class="spread spread-out"><i class="crop c-tl"></i><i class="crop c-tr"></i><i class="crop c-bl"></i><i class="crop c-br"></i><i class="crop f-t"></i><i class="crop f-b"></i><div class="spread-in">
    <div class="pp pp-cover"><div class="frame"></div><div class="frame2"></div>
      <p class="back-text">${esc(g.pb || t.passText)}</p>
      <div class="back-small">UDSTEDT ${esc(issued.toUpperCase())}</div>
    </div>
    <div class="pp pp-cover"><div class="frame"></div><div class="frame2"></div>
      <div class="corner c1"></div><div class="corner c2"></div><div class="corner c3"></div><div class="corner c4"></div>
      <div class="airline">${esc(g.airline)}</div>${emblem(g)}
      <div class="title">${esc(t.coverTitle)}</div><div class="sub">${esc(t.coverSub)}</div><div class="name">${esc(g.recipient)}</div>
      <svg class="pp-chip" viewBox="0 0 30 20" aria-hidden="true"><rect x=".6" y=".6" width="28.8" height="18.8" rx="1.6"/><path d="M.6 6.2h28.8M.6 13.8h28.8"/><circle cx="15" cy="10" r="4.2"/></svg>
    </div>
    </div></div>
  </div>
  <div class="sheet" data-label="Ark 1 · bagside (inderside af passet)">
    <div class="spread spread-inner"><div class="spread-in">
    <div class="pp pp-inner">${guilloche(t.pattern, t.colors.foil)}<span class="pno">2</span>
      <div class="content">
        <div class="pp-head"><b>${esc(t.coverTitle)}<small>${esc(docEn)}</small></b><span>${esc(g.airline.toUpperCase())}</span></div>
        <div class="micro">${esc(micro)}</div>
        <div class="pp-top">${pf("Type / Type", fly ? "P" : "V")}${pf("Kode / Code", code)}${pf(fly ? "Pasnr. / Passport No." : "Nr. / No.", docNo, "mono")}</div>
        <div class="person"><div class="photo">${img}</div><div>
          ${pf("Navn / Name", g.recipient.toUpperCase())}${pf(`${t.companion} / Companion`, g.giver.toUpperCase())}
          ${g.recipientAge ? pf("Alder / Age", `${g.recipientAge}`) : ""}
          ${pf("Udstedt / Date of issue", pdate(g.issued))}${pf("Gyldig til / Date of expiry", pdate(g.homeDate))}
          ${pf("Myndighed / Authority", g.airline.toUpperCase())}
        </div></div>
        <div class="signature">${esc(g.recipient)}</div><div class="signature-label">Underskrift / Signature</div>
      </div>
      <div class="ghost">${img}</div><div class="seal">✦</div>
      <div class="mrz">${esc(mrz1)}\n${esc(mrz2)}</div>
    </div>
    <div class="pp pp-inner">${guilloche(t.pattern, t.colors.foil)}
<span class="pno r">3</span>
      <div class="content stamp-page">
        <div class="pp-head"><b>${esc(t.stampTitle)}<small>${esc({ fly: "VISAS", oplevelse: "ADMISSION", spa: "TREATMENTS" }[t.id] || t.stampSub)}</small></b><span>${esc(g.airline.toUpperCase())}</span></div>
        <div class="micro">${esc(micro)}</div>
        <div class="stamps">${STAMPS.map((s, i) => {
          const color = i === 0 ? t.colors.main : i === 1 ? t.colors.accent : i === 2 ? t.colors.cover : s.color;
          const art = cleanStamp(g.stampArt?.[i]);
          const pos = `left:${s.x}mm;top:${s.y}mm;transform:rotate(${s.rot}deg)`;
          const src = art.startsWith("i:") ? g.stampImgs?.[i] : "";
          if (src) return `
          <div class="stamp photo" style="color:${color};${pos}"><img src="${esc(src)}" alt="" crossorigin="anonymous" referrerpolicy="no-referrer"><div class="pnum"><span>${s.num}</span></div></div>`;
          const sym = art.startsWith("m:") ? motifSvg(art.slice(2)) : esc(i === 0 ? t.icon : (t.stampSyms || [])[i - 1] || s.sym);
          return `
          <div class="stamp${s.rect ? " rect" : ""}" style="color:${color};${pos}">
            <div class="t">${esc(t.stampWord)}</div><div class="num">${s.num}</div><div class="sym">${sym}</div>
            <div class="d">${i === 0 ? shortDate(g.outDate) : t.codes ? esc(g.flightNo) : i === 3 ? shortDate(g.homeDate) : i === 2 ? esc(g.homeTime) : esc(g.outTime)}</div>
          </div>`;
        }).join("")}</div>
      </div>
    </div>
    </div></div>
  </div>
  <div class="sheet single" data-label="Ark 2 · billet" data-note="✂ Klip billetten ud langs den stiplede linje">
    <div class="ticket-fit">${ticket(g, qrSvg, t)}</div>
  </div>`;
}

// Lille deterministisk tilfældighed ud fra gavens data, så stregkode og billetnummer altid er ens for samme gave.
function seeded(str) {
  let h = 2166136261;
  for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const serialOf = (g) => `${Math.floor(seeded(`${g.recipient}|${g.giver}|${g.outDate}`)() * 900000) + 100000}`;
const addMin = (t, d) => {
  const [h, m] = String(t).split(":").map(Number);
  if (isNaN(h)) return t;
  const x = (h * 60 + m + d + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
};

// Pynt: ligner en PDF417-kode på et rigtigt boardingkort, men indeholder intet. QR-koden er den, der virker.
function barcode(seed) {
  const r = seeded(seed), rows = 5, cols = 46;
  let d = "";
  const bar = (x, y, w) => { d += `M${x} ${y}h${w}v1h-${w}z`; };
  for (let y = 0; y < rows; y++) {
    for (const [x, w] of [[0, 1.6], [2.4, .5], [3.4, .5], [4.4, 1]]) bar(x, y, w);
    for (let x = 6.4; x < cols - 6; x += .5) if (r() > .5) bar(x.toFixed(1), y, .5);
    for (const [x, w] of [[cols - 5.2, 1], [cols - 3.6, .5], [cols - 2.6, .5], [cols - 1.6, 1.6]]) bar(x, y, w);
  }
  return `<svg class="bpp-bar" viewBox="0 0 ${cols} ${rows}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
}

// Sikkerhedsmønster i baggrunden, som på rigtige billetter.
function waves() {
  let out = "";
  for (let i = 0; i < 14; i++) {
    let d = `M0 ${6 + i * 7}`;
    for (let x = 0; x <= 180; x += 4) d += ` L${x} ${(6 + i * 7 + Math.sin(x / 11 + i * .7) * 2.4).toFixed(2)}`;
    out += `<path d="${d}"/>`;
  }
  return `<svg class="bpp-wm" viewBox="0 0 180 104" preserveAspectRatio="none" aria-hidden="true">${out}</svg>`;
}

function ticket(g, qrSvg, t) {
  const f = (l, v, cls = "") => `<div class="${cls}"><label>${l}</label><b>${esc(v)}</b></div>`;
  const fly = t.codes;
  const cls = g.tc && t.classes ? t.classes[g.tc - 1] : "";
  const serial = serialOf(g);
  const from = fly
    ? `<div class="bpp-code">${esc(g.fromCode)}</div><div class="bpp-city">${esc(g.fromCity)}</div>`
    : `<div class="bpp-code txt">${esc(g.fromCity)}</div><div class="bpp-city">${esc(t.from)}</div>`;
  const grid = fly
    ? `${f(t.holder, g.recipient.toUpperCase(), "w2")}${f(t.number, g.flightNo)}${f("Dato", shortDate(g.outDate))}
       ${f(t.outTime, g.outTime)}${f(t.home, `${shortDate(g.homeDate)} ${g.homeTime}`, "w2")}${cls ? f("Klasse", cls) : f(t.companion, g.giver.toUpperCase())}`
    : `${f(t.holder, g.recipient.toUpperCase(), "w2")}${f("Sammen med", g.giver.toUpperCase(), "w2")}
       ${f(t.home, `${shortDate(g.homeDate)} ${g.homeTime}`, "w2")}${f("Udstedt", shortDate(g.issued))}${f("Billet nr.", serial)}`;
  const band = fly
    ? `${f(t.early, boardingTime(g.outTime))}${f("Gate lukker", addMin(g.outTime, -20))}${f(t.seat, g.seat, "hi")}${f("Booking", g.bookingNumber)}`
    : `${f(t.early, boardingTime(g.outTime))}${f(t.outTime, g.outTime, "hi")}${f("Dato", shortDate(g.outDate))}${f("Adgang", "2 personer")}`;
  const stub = fly
    ? `${f(t.holder, g.recipient.toUpperCase())}${f(t.number, g.flightNo)}${f(t.seat, g.seat)}`
    : `${f(t.holder, g.recipient.toUpperCase())}${f("Dato", shortDate(g.outDate))}${f("Nr.", serial)}`;
  return `<div class="bpp">
      <div class="bpp-main">${waves()}
        <div class="bpp-head"><span class="logo">${t.icon}</span><span class="a">${esc(g.airline)}</span>
          <span class="t">${cls ? `${esc(cls.toUpperCase())} · ` : ""}${esc(t.ticketEn)}<small>${esc(t.ticket.toUpperCase())}</small></span></div>
        <div class="bpp-route">
          <div>${from}</div>
          <div class="bpp-line"><i></i><span>${t.icon}<small>${esc(fly ? g.flightNo : t.ticket)}</small></span><i></i></div>
          <div class="to"><div class="bpp-code q">???</div><div class="bpp-city">${esc(t.secret)}</div></div>
        </div>
        <div class="bpp-grid">${grid}</div>
        <div class="bpp-band">${band}</div>
        <div class="bpp-foot">
          <span>${g.tn ? `<b class="bpp-note">${esc(g.tn)}</b>` : `${esc(t.checkin.toUpperCase())} PÅKRÆVET · SCAN QR-KODEN`}</span>
          ${barcode(`${g.bookingNumber}|${g.recipient}|${g.outDate}`)}
        </div>
      </div>
      <div class="bpp-stub">
        <div class="bpp-shead"><span>${esc(g.airline)}</span><span>${esc(t.ticketEn)}</span></div>
        <div class="bpp-sgrid">${stub}</div>
        <div class="qr">${qrSvg}</div>
        <div class="bpp-scan">Scan for ${esc(t.checkin.toLowerCase())}</div>
      </div>
    </div>`;
}

