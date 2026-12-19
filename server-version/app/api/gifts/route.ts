import { NextResponse } from "next/server";
import { hashAnswer, randomCode, sha256Hex } from "@/lib/crypto";
import { saveGift } from "@/lib/store";
import { createCheckout, paymentsEnabled } from "@/lib/stripe";
import { baseUrl } from "@/lib/server-utils";
import type { GiftInput, GiftRecord } from "@/lib/types";

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const strArr = (v: unknown, n: number, max = 200) =>
  Array.isArray(v) ? v.slice(0, n).map((x) => str(x, max)).filter(Boolean) : [];
const isDataImg = (v: unknown) => typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(v) && v.length < 1_500_000;

export async function POST(req: Request) {
  let body: GiftInput;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ugyldig forespørgsel" }, { status: 400 });
  }

  const g = {
    recipient: str(body.recipient, 40),
    giver: str(body.giver, 40),
    airline: str(body.airline, 40),
    bookingNumber: str(body.bookingNumber, 12).toUpperCase(),
    passportNumber: str(body.passportNumber, 12).toUpperCase(),
    recipientAge: str(body.recipientAge, 3),
    fromCode: str(body.fromCode, 4).toUpperCase(),
    fromCity: str(body.fromCity, 40),
    outDate: str(body.outDate, 10),
    outTime: str(body.outTime, 5),
    homeDate: str(body.homeDate, 10),
    homeTime: str(body.homeTime, 5),
    seat: str(body.seat, 4).toUpperCase(),
    giverSeat: str(body.giverSeat, 4).toUpperCase(),
    travelWith: strArr(body.travelWith, 6, 40),
    hints: strArr(body.hints, 3, 200),
    photoTask: str(body.photoTask, 200),
    email: str(body.email, 120),
  };

  const missing = Object.entries(g)
    .filter(([k, v]) => !["recipientAge", "email"].includes(k) && (Array.isArray(v) ? v.length === 0 : !v))
    .map(([k]) => k);
  if (missing.length) {
    return NextResponse.json({ error: `Mangler felter: ${missing.join(", ")}` }, { status: 400 });
  }

  const r = body.reveal;
  if (!r || typeof r.ct !== "string" || !Array.isArray(r.wrapped) || r.wrapped.length === 0 || r.ct.length > 3_500_000) {
    return NextResponse.json({ error: "Afsløringen mangler eller er for stor" }, { status: 400 });
  }
  const passportPhoto = isDataImg(body.passportPhoto) ? body.passportPhoto : "";

  const id = randomCode(12, "abcdefghijkmnpqrstuvwxyz23456789");
  const token = randomCode(24, "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789");
  const hashSalt = randomCode(16);
  const initials = (g.airline.match(/\b\p{L}/gu) || ["X", "X"]).join("").slice(0, 2).toUpperCase().padEnd(2, "X");

  const record: GiftRecord = {
    id,
    paid: false,
    createdAt: new Date().toISOString(),
    recipient: g.recipient,
    giver: g.giver,
    airline: g.airline,
    flightNo: `${initials} ${randomCode(4, "0123456789")}`,
    fromCode: g.fromCode,
    fromCity: g.fromCity,
    outDate: g.outDate,
    outTime: g.outTime,
    homeDate: g.homeDate,
    homeTime: g.homeTime,
    seat: g.seat,
    giverSeat: g.giverSeat,
    hints: g.hints,
    photoTask: g.photoTask,
    passportPhoto,
    hashSalt,
    hashes: {
      booking: await hashAnswer(hashSalt, g.bookingNumber),
      passport: await hashAnswer(hashSalt, g.passportNumber),
      travelWith: await Promise.all(g.travelWith.map((a) => hashAnswer(hashSalt, a))),
    },
    reveal: { salt: str(r.salt, 64), iv: str(r.iv, 64), ct: r.ct, wrapped: r.wrapped.slice(0, 8).map((w) => ({ iv: str(w.iv, 64), ct: str(w.ct, 128) })) },
    bookingNumber: g.bookingNumber,
    passportNumber: g.passportNumber,
    recipientAge: g.recipientAge,
    email: g.email,
    tokenHash: await sha256Hex(token),
  };

  try {
    const base = await baseUrl();
    if (!paymentsEnabled) {
      // Testtilstand: ingen betaling sat op, gaven aktiveres med det samme.
      record.paid = true;
      await saveGift(record);
      return NextResponse.json({ redirect: `/bestilling/${id}?k=${token}` });
    }
    const session = await createCheckout({ giftId: id, token, email: g.email, recipient: g.recipient, baseUrl: base });
    record.stripeSessionId = session.id;
    await saveGift(record);
    return NextResponse.json({ client_secret: session.clientSecret });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
