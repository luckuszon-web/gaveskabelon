// Fælles CORS og svar. ALLOWED_ORIGINS er en kommasepareret liste, fx
// "https://luckuszon-web.github.io,https://www.nexter.dk".
const allowed = (Deno.env.get("ALLOWED_ORIGINS") ?? "https://luckuszon-web.github.io,https://www.nexter.dk,https://nexter.dk")
  .split(",").map((s) => s.trim()).filter(Boolean);

export function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin",
  };
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), "content-type": "application/json" } });
}

export const HASH_RE = /^[0-9a-f]{64}$/;
export const SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]+$/;

// Lille REST-klient til databasen med service role-nøglen, som Supabase selv sætter i funktionerne.
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
export async function db(path: string, init: RequestInit = {}): Promise<Response> {
  return await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "content-type": "application/json", ...(init.headers ?? {}) },
  });
}

export async function storage(path: string, init: RequestInit = {}): Promise<Response> {
  return await fetch(`${SB_URL}/storage/v1/${path}`, {
    ...init,
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "content-type": "application/json", ...(init.headers ?? {}) },
  });
}

export const IMAGE_ID_RE = /^[a-z0-9]{16}$/;
