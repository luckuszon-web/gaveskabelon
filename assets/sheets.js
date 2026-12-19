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
  const mrz1 = pad(`P<${mrzClean(g.flightNo.replace(/\s/g, "").slice(0, 2))}A${mrzClean(g.recipient)}<<${mrzClean(g.giver)}`, 44);
  const mrz2 = pad(`${mrzClean(g.passportNumber)}<${g.outDate.replace(/-/g, "").slice(2)}<${mrzClean(g.fromCode || g.fromCity).slice(0, 3)}<<<${g.homeDate.replace(/-/g, "").slice(2)}`, 44);
  const img = photo ? `<div class="photo-img" style="background-image:url(&quot;${photo.replace(/"/g, "%22")}&quot;)"></div>` : "";
  const pf = (l, v, mono) => `<div class="pf"><label>${l}</label><b${mono ? ' class="mono"' : ""}>${esc(v)}</b></div>`;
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
    </div>
    </div></div>
  </div>
  <div class="sheet" data-label="Ark 1 · bagside (inderside af passet)">
    <div class="spread spread-inner"><div class="spread-in">
    <div class="pp pp-inner">${guilloche(t.pattern, t.colors.foil)}
      <div class="content">
        <div class="pp-head"><b>${esc(t.coverTitle)}</b><span>${esc(g.airline.toUpperCase())}</span></div>
        <div class="person"><div class="photo">${img}</div><div>
          ${pf("Navn", g.recipient)}${pf(t.companion, g.giver)}
          ${g.recipientAge ? pf("Alder", `${g.recipientAge} år`) : ""}
          ${t.codes ? pf("Pasnr.", g.passportNumber, true) : ""}${pf("Udstedt", issued)}${pf("Gyldig til", longDate(g.homeDate))}
        </div></div>
        <div class="signature">${esc(g.recipient)}</div><div class="signature-label">Underskrift</div>
      </div>
      <div class="ghost">${img}</div><div class="seal">✦</div>
      ${t.codes ? `<div class="mrz">${esc(mrz1)}\n${esc(mrz2)}</div>` : ""}
    </div>
    <div class="pp pp-inner">${guilloche(t.pattern, t.colors.foil)}
      <div class="content stamp-page">
        <div class="pp-head"><b>${esc(t.stampTitle)}</b><span>${esc(t.stampSub)}</span></div>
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
    <div class="ticket-fit"><div class="bpp">
      <div class="bpp-main">
        <div class="bpp-head"><span class="a">${esc(g.airline)}</span><span class="t">${g.tc && t.classes ? `${esc(t.classes[g.tc - 1].toUpperCase())} · ` : ""}${esc(t.ticketEn)}</span></div>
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
        <div class="bpp-foot"><span>${g.tn ? `<b class="bpp-note">${esc(g.tn)}</b>` : `${esc(t.checkin.toUpperCase())} PÅKRÆVET · SCAN QR-KODEN`}</span><span>${esc(t.codes ? g.bookingNumber : shortDate(g.outDate))}</span></div>
      </div>
      <div class="bpp-stub">
        <div><label>${esc(t.checkin)}</label><b>Scan mig</b></div>
        <div class="qr">${qrSvg}</div>
        ${t.codes ? `<div><label>Booking</label><b>${esc(g.bookingNumber)}</b></div>` : `<div><label>${esc(t.holder)}</label><b>${esc(g.recipient.toUpperCase())}</b></div>`}
      </div>
    </div></div>
  </div>`;
}

