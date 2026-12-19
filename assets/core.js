// Fælles kode: normalisering, hashing, kryptering og pakning af gaven i et link.

export function normalize(s) {
  return String(s)
    .toLowerCase()
    .replace(/æ/g, "\u0001").replace(/ø/g, "\u0002").replace(/å/g, "\u0003")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/\u0001/g, "æ").replace(/\u0002/g, "ø").replace(/\u0003/g, "å")
    .replace(/[^a-z0-9æøå]/g, "");
}

const enc = new TextEncoder();
const dec = new TextDecoder();

export function randomCode(len, alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789") {
  const b = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(b, (x) => alphabet[x % alphabet.length]).join("");
}

export async function sha256Hex(text) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Kort hash (40 bit) for at holde QR-koden lille
export async function hashAnswer(salt, answer) {
  return (await sha256Hex(`${salt}:${normalize(answer)}`)).slice(0, 10);
}

async function streamBytes(bytes, transform) {
  const s = new Blob([bytes]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(s).arrayBuffer());
}
const deflate = (b) => streamBytes(b, new CompressionStream("deflate-raw"));
const inflate = (b) => streamBytes(b, new DecompressionStream("deflate-raw"));

// Linket kodes med QR-kodens alfanumeriske tegn (41 tegn uden mellemrum og %),
// som fylder ca. 25 % mindre i QR-koden end base64.
const ALNUM = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-./:";
function toAlnum(bytes) {
  let n = BigInt("0x" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""));
  let out = "";
  const base = BigInt(ALNUM.length);
  while (n > 0n) { out = ALNUM[Number(n % base)] + out; n /= base; }
  return out;
}
function fromAlnum(str) {
  let n = 0n;
  const base = BigInt(ALNUM.length);
  for (const ch of str) {
    const v = ALNUM.indexOf(ch);
    if (v < 0) throw new Error("Ugyldigt tegn");
    n = n * base + BigInt(v);
  }
  let hex = n.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  return Uint8Array.from(hex.match(/../g), (h) => parseInt(h, 16));
}

async function deriveBits(password, salt) {
  const base = await crypto.subtle.importKey("raw", enc.encode(normalize(password)), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, base, 128));
}
const xor = (a, b) => a.map((v, i) => v ^ b[i]);

// Format: [2][2 længde][offentlig del, deflate][12 salt][12 iv][1 antal][antal × 16 indpakket nøgle][krypteret afsløring]
export async function packGift(pub, reveal, passwords) {
  const pubBytes = await deflate(enc.encode(JSON.stringify(pub)));
  const salt = crypto.getRandomValues(new Uint8Array(12));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const raw = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, await deflate(enc.encode(JSON.stringify(reveal)))));
  const uniq = [...new Set(passwords.map(normalize).filter(Boolean))].slice(0, 8);
  const wrapped = [];
  for (const p of uniq) wrapped.push(xor(raw, await deriveBits(p, salt)));
  const parts = [new Uint8Array([2, pubBytes.length >> 8, pubBytes.length & 255]), pubBytes, salt, iv, new Uint8Array([uniq.length]), ...wrapped, ct];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return toAlnum(out);
}

// VIGTIGT: Gaver, der allerede er printet, skal altid kunne åbnes. Ændr aldrig det eksisterende format.
// Nye felter tilføjes til sidst og skal være valgfrie. tests/gamle-gaver.js tjekker det ved hver ændring.
export async function unpackGift(str) {
  const b = fromAlnum(decodeURIComponent(str));
  if (b[0] !== 2) throw new Error("Ukendt format");
  let o = 3;
  const len = (b[1] << 8) | b[2];
  const pub = JSON.parse(dec.decode(await inflate(b.slice(o, o + len))));
  o += len;
  const salt = b.slice(o, o + 12); o += 12;
  const iv = b.slice(o, o + 12); o += 12;
  const n = b[o]; o += 1;
  const wrapped = [];
  for (let i = 0; i < n; i++) { wrapped.push(b.slice(o, o + 16)); o += 16; }
  return { pub, sealed: { salt, iv, wrapped, ct: b.slice(o) } };
}

// Returnerer afsløringen eller null ved forkert kodeord
export async function openReveal(sealed, password) {
  if (!normalize(password)) return null;
  const bits = await deriveBits(password, sealed.salt);
  for (const w of sealed.wrapped) {
    try {
      const key = await crypto.subtle.importKey("raw", xor(w, bits), "AES-GCM", false, ["decrypt"]);
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: sealed.iv }, key, sealed.ct);
      return JSON.parse(dec.decode(await inflate(new Uint8Array(pt))));
    } catch { /* næste variant */ }
  }
  return null;
}

export const DEFAULT_PHOTO_TASK = "Tag et billede af dig selv, gerne et sted der betyder noget for dig.";

const MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const MONTHS_LONG = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
export function shortDate(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return y && m && d ? `${String(d).padStart(2, "0")} ${MONTHS[m - 1].toUpperCase()}` : iso;
}
export function longDate(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return y && m && d ? `${d}. ${MONTHS_LONG[m - 1]} ${y}` : iso;
}
export function boardingTime(t) {
  const [h, m] = String(t).split(":").map(Number);
  if (isNaN(h)) return t;
  const x = (h * 60 + m - 30 + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
}
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
// Kun http(s)-billedlinks
export function safeUrl(u) {
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; }
}

// Billeder i gaven er enten et id fra upload (nyt) eller et link (gamle gaver).
// Personlige tilvalg (valgfrie): billetklasse, hilsen på billetten, tekst på passets bagside
export function extrasOf(e) {
  return { tc: Number(e.ticketClass) || 0, tn: String(e.ticketNote || "").trim(), pb: String(e.passBack || "").trim() };
}
export const IMAGE_ID_RE = /^[a-z0-9]{16}$/;
// Demogaven bruger sidens egne billeder (fx "demo/lissabon-bue.webp" i assets/img/).
const DEMO_IMG_RE = /^demo\/[a-z-]+\.webp$/;
export const imageRef = (x) => { const v = String(x).trim(); return IMAGE_ID_RE.test(v) || DEMO_IMG_RE.test(v) ? v : safeUrl(v); };
export const imageSrc = (x, base) => (IMAGE_ID_RE.test(x) ? `${base}/${x}.jpg` : DEMO_IMG_RE.test(x) ? `assets/img/${x}` : safeUrl(x));

export const DRAFT_KEY = "gave-kladde-v2";
export const PHOTO_KEY = "gave-pasfoto-v2";
export const STAMP_KEY = "gave-stempelfotos-v1"; // runde stempelfotos som data-URL til print og preview
export const RESULT_KEY = "gave-resultat-v2";

// Numre dannes automatisk ud fra navne og dato, så kunden ikke skal tænke på dem.
// Fx Sofie og Emil, 14. marts 2027: booking SE1403, pas SO2714, nummer EA 1403.
function letters(s) {
  return String(s).toUpperCase().replace(/Æ/g, "AE").replace(/Ø/g, "OE").replace(/Å/g, "AA")
    .normalize("NFD").replace(/[^A-Z]/g, "");
}
export function derivedNumbers(f) {
  // Kun flyrejsen har booking, pas, flynummer og sæde. De andre skabeloner bruger dem ikke.
  if ((f.template || "fly") !== "fly") return { bookingNumber: "", passportNumber: "", flightNo: "", seat: "", giverSeat: "" };
  const r = letters(f.recipient).padEnd(2, "X");
  const g = letters(f.giver).padEnd(1, "X");
  const [y = "2000", m = "01", d = "01"] = String(f.outDate || "").split("-");
  const prov = (String(f.airline).match(/\b\p{L}/gu) || []).map(letters).join("").padEnd(2, "X").slice(0, 2);
  // "Tilfældigt" sæde, men det samme hver gang for de samme navne og den samme dato
  let h = 2166136261;
  for (const ch of `${f.recipient}|${f.giver}|${f.outDate}`.toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const row = 3 + (h % 27);
  const [a, b] = [["A", "B"], ["B", "C"], ["D", "E"], ["E", "F"]][(h >>> 8) % 4];
  return {
    bookingNumber: `${r[0]}${g[0]}${d}${m}`,
    passportNumber: `${r.slice(0, 2)}${y.slice(2)}${d}`,
    flightNo: `${prov} ${d}${m}`,
    seat: `${row}${a}`,
    giverSeat: `${row}${b}`,
  };
}

// Supabase: registrér en betalt gave og tjek ved check-in, at den er registreret.
export const giftHash = (url) => sha256Hex(String(url).slice(String(url).indexOf("#") + 1));
export async function callFunction(base, name, body) {
  const r = await fetch(`${base}/${name}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  let data = {};
  try { data = await r.json(); } catch {}
  return { status: r.status, ...data };
}
