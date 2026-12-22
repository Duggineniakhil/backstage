import { createHash, randomBytes } from "node:crypto";
import { kvDel, kvGet, kvSet } from "../db";

// Swiggy MCP login: OAuth 2.1 with PKCE. The user signs in on Swiggy's own page (phone + OTP);
// this app only ever sees the resulting tokens, which stay in .data/ on this machine.

const BASE = "https://mcp.swiggy.com";
export const REDIRECT = process.env.SWIGGY_REDIRECT_URI || "http://localhost:3000/callback";

interface ClientReg {
  client_id: string;
  redirect: string;
}
interface Tokens {
  access_token: string;
  refresh_token?: string;
  expires_at: number;
}
interface Pending {
  verifier: string;
  state: string;
  at: number;
}

const b64url = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function ensureClient(): Promise<ClientReg> {
  const cached = kvGet<ClientReg>("swiggy.client");
  if (cached && cached.redirect === REDIRECT) return cached;
  const res = await fetch(`${BASE}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      client_name: "Backstage (campus prototype)",
      redirect_uris: [REDIRECT],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: "mcp:tools",
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Swiggy refused to register this app (${res.status}): ${text.slice(0, 300)}`);
  const json = JSON.parse(text) as { client_id?: string };
  if (!json.client_id) throw new Error("Swiggy's registration reply had no client_id.");
  const reg = { client_id: json.client_id, redirect: REDIRECT };
  kvSet("swiggy.client", reg);
  return reg;
}

export async function beginLogin(): Promise<string> {
  const client = await ensureClient();
  const verifier = b64url(randomBytes(48));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  const state = b64url(randomBytes(16));
  kvSet("swiggy.pending", { verifier, state, at: Date.now() } satisfies Pending);
  const u = new URL(`${BASE}/auth/authorize`);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", client.client_id);
  u.searchParams.set("redirect_uri", REDIRECT);
  u.searchParams.set("code_challenge", challenge);
  u.searchParams.set("code_challenge_method", "S256");
  u.searchParams.set("state", state);
  u.searchParams.set("scope", "mcp:tools");
  return u.toString();
}

function store(json: { access_token: string; refresh_token?: string; expires_in?: number }, prev?: Tokens) {
  const t: Tokens = {
    access_token: json.access_token,
    refresh_token: json.refresh_token ?? prev?.refresh_token,
    expires_at: Date.now() + (json.expires_in ?? 432000) * 1000,
  };
  kvSet("swiggy.tokens", t);
  return t;
}

export async function finishLogin(code: string, state: string) {
  const pending = kvGet<Pending>("swiggy.pending");
  const client = kvGet<ClientReg>("swiggy.client");
  if (!pending || !client) throw new Error("No login in progress. Start again from the connection page.");
  if (pending.state !== state) throw new Error("Login reply did not match the request. Start again.");
  const res = await fetch(`${BASE}/auth/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      code,
      code_verifier: pending.verifier,
      redirect_uri: REDIRECT,
      client_id: client.client_id,
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Swiggy did not issue a token (${res.status}): ${text.slice(0, 300)}`);
  store(JSON.parse(text));
  kvDel("swiggy.pending");
}

export async function accessToken(): Promise<string | undefined> {
  const t = kvGet<Tokens>("swiggy.tokens");
  if (!t) return undefined;
  if (t.expires_at - Date.now() > 60_000) return t.access_token;
  const client = kvGet<ClientReg>("swiggy.client");
  if (!t.refresh_token || !client) return undefined;
  const res = await fetch(`${BASE}/auth/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ grant_type: "refresh_token", refresh_token: t.refresh_token, client_id: client.client_id }),
  });
  if (!res.ok) {
    kvDel("swiggy.tokens");
    return undefined;
  }
  return store(await res.json(), t).access_token;
}

export function connection() {
  const t = kvGet<Tokens>("swiggy.tokens");
  return { connected: !!t, expiresAt: t?.expires_at, redirect: REDIRECT };
}

export function disconnect() {
  kvDel("swiggy.tokens");
}
