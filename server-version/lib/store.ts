import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { put, get } from "@vercel/blob";
import type { GiftRecord } from "./types";

const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN;
const dataDir = path.join(process.cwd(), ".data", "gifts");

function validId(id: string) {
  return /^[A-Za-z0-9]{8,32}$/.test(id);
}

export async function saveGift(gift: GiftRecord): Promise<void> {
  const body = JSON.stringify(gift);
  if (useBlob) {
    await put(`gifts/${gift.id}.json`, body, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
    return;
  }
  if (process.env.VERCEL) {
    throw new Error("Lagring er ikke sat op: tilføj Vercel Blob til projektet (BLOB_READ_WRITE_TOKEN).");
  }
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, `${gift.id}.json`), body);
}

export async function loadGift(id: string): Promise<GiftRecord | null> {
  if (!validId(id)) return null;
  if (useBlob) {
    try {
      const res = await get(`gifts/${id}.json`, { access: "private", useCache: false });
      if (!res || res.statusCode !== 200) return null;
      return JSON.parse(await new Response(res.stream).text()) as GiftRecord;
    } catch {
      return null;
    }
  }
  try {
    return JSON.parse(await fs.readFile(path.join(dataDir, `${id}.json`), "utf8")) as GiftRecord;
  } catch {
    return null;
  }
}
