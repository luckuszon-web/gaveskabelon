// Fælles for browser og server (WebCrypto findes begge steder).

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/æ/g, "\u0001")
    .replace(/ø/g, "\u0002")
    .replace(/å/g, "\u0003")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\u0001/g, "æ")
    .replace(/\u0002/g, "ø")
    .replace(/\u0003/g, "å")
    .replace(/[^a-z0-9æøå]/g, "");
}

const enc = new TextEncoder();
const dec = new TextDecoder();

export function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

export function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export async function sha256Hex(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return Array.from(new Uint8Array(d))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashAnswer(salt: string, answer: string): Promise<string> {
  return sha256Hex(`${salt}:${normalize(answer)}`);
}

export function randomCode(len: number, alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

async function deriveKek(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", enc.encode(normalize(password)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 150_000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptReveal(content: unknown, passwords: string[]) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(content)));
  const uniq = Array.from(new Set(passwords.map(normalize).filter(Boolean)));
  const wrapped = [];
  for (const p of uniq) {
    const kek = await deriveKek(p, salt);
    const wiv = crypto.getRandomValues(new Uint8Array(12));
    const wct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: wiv }, kek, rawKey);
    wrapped.push({ iv: toB64(wiv), ct: toB64(wct) });
  }
  return { salt: toB64(salt), iv: toB64(iv), ct: toB64(ct), wrapped };
}

// Returnerer indholdet, eller null ved forkert kodeord.
export async function decryptReveal<T>(
  r: { salt: string; iv: string; ct: string; wrapped: { iv: string; ct: string }[] },
  password: string,
): Promise<T | null> {
  if (!normalize(password)) return null;
  const kek = await deriveKek(password, fromB64(r.salt));
  for (const w of r.wrapped) {
    try {
      const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(w.iv) }, kek, fromB64(w.ct));
      const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(r.iv) }, key, fromB64(r.ct));
      return JSON.parse(dec.decode(pt)) as T;
    } catch {
      // prøv næste variant
    }
  }
  return null;
}
