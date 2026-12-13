import "server-only";
import { headers } from "next/headers";
import { sha256Hex } from "./crypto";
import type { GiftRecord, PublicGift } from "./types";

export async function baseUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function tokenMatches(gift: GiftRecord, token: string | undefined | null) {
  if (!token) return false;
  return (await sha256Hex(token)) === gift.tokenHash;
}

export function toPublic(g: GiftRecord): PublicGift {
  return {
    id: g.id,
    paid: g.paid,
    recipient: g.recipient,
    giver: g.giver,
    airline: g.airline,
    flightNo: g.flightNo,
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
    passportPhoto: g.passportPhoto,
    hashSalt: g.hashSalt,
    hashes: g.hashes,
    reveal: g.reveal,
  };
}
