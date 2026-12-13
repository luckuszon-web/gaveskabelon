// Eksempeldata: fylder tomme felter, så forsiden og live-previewet altid viser en hel gave.
import { cleanStamp } from "./motifs.js";
import { derivedNumbers, DEFAULT_PHOTO_TASK, imageRef, extrasOf } from "./core.js";

export const SILHOUETTE = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e8ee"/><stop offset="1" stop-color="#c9d5df"/></linearGradient></defs><rect width="120" height="150" fill="url(#g)"/><circle cx="60" cy="58" r="25" fill="#8a9aa8"/><ellipse cx="60" cy="146" rx="46" ry="44" fill="#8a9aa8"/></svg>');

// Eksempler i tomme felter: bruges i previewet og i testtilstand, når gaven laves.
export function withExamples(src, t) {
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


// Gør formularens data klar til at tegne billet, pas og check-in.
export function previewModel(e) {
  const n = derivedNumbers(e);
  const g = {
    recipient: e.recipient.trim(), giver: e.giver.trim(), airline: e.airline.trim(), flightNo: n.flightNo,
    recipientAge: e.recipientAge, passportNumber: n.passportNumber, bookingNumber: n.bookingNumber,
    fromCode: e.fromCode.toUpperCase(), fromCity: e.fromCity.trim(), outDate: e.outDate, outTime: e.outTime,
    homeDate: e.homeDate, homeTime: e.homeTime, seat: n.seat, giverSeat: n.giverSeat, issued: e.giftDate || new Date().toISOString().slice(0, 10),
    template: e.template, hints: e.hints, photoTask: e.photoTask || DEFAULT_PHOTO_TASK, ...extrasOf(e),
    stampArt: (e.stampArt || []).map(cleanStamp),
  };
  const reveal = {
    dc: e.destCode.toUpperCase(), dy: e.destCity.trim(), hn: e.hotelName.trim(), hd: e.hotelDesc.trim(), l: e.letter.trim(),
    p: e.packing.split("\n").map((x) => x.replace(/^[-•*]\s*/, "").trim()).filter(Boolean),
    s: e.sights.map((x) => x.trim()),
    hi: e.hotelImages.map(imageRef).filter(Boolean), ci: e.cityImages.map(imageRef).filter(Boolean),
    e: Number(e.revealHead) || 0, fx: Number(e.revealFx) || 0,
    st: (e.stampArt || []).map(cleanStamp),
  };
  return { g, reveal };
}

export function blankDraft(template = "fly") {
  return {
    template, recipient: "", giver: "", recipientAge: "", travelWith: [], airline: "",
    fromCode: "", fromCity: "", outDate: "", outTime: "", homeDate: "", homeTime: "",
    destCode: "", destCity: "", passwords: [], hints: ["", "", ""],
    hotelName: "", hotelDesc: "", letter: "", packing: "", sights: ["", "", "", ""],
    hotelImages: ["", "", ""], cityImages: ["", "", ""], photoTask: DEFAULT_PHOTO_TASK, design: [0, 0, 0, 0, 0],
    ticketClass: 0, ticketNote: "", passBack: "", revealHead: 0, revealFx: 0, stampArt: ["", "", "", ""],
  };
}
