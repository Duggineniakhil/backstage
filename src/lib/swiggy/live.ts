import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { accessToken } from "./oauth";

// Talks to the real Swiggy MCP servers. Every reply is also saved to .data/recordings/
// so the same journey can be replayed later without a network connection.

export type Server = "food" | "instamart" | "dineout";
const URLS: Record<Server, string> = {
  food: "https://mcp.swiggy.com/food",
  instamart: "https://mcp.swiggy.com/im",
  dineout: "https://mcp.swiggy.com/dineout",
};

const REC_DIR = path.join(process.cwd(), ".data", "recordings");

type G = typeof globalThis & { __mcp?: Map<string, { token: string; client: Client }> };

async function client(server: Server): Promise<Client> {
  const token = await accessToken();
  if (!token) throw new Error("Swiggy is not connected. Log in from the Swiggy connection page.");
  const g = globalThis as G;
  g.__mcp ??= new Map();
  const hit = g.__mcp.get(server);
  if (hit && hit.token === token) return hit.client;
  const transport = new StreamableHTTPClientTransport(new URL(URLS[server]), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  });
  const c = new Client({ name: "backstage", version: "0.1.0" });
  await c.connect(transport);
  g.__mcp.set(server, { token, client: c });
  return c;
}

function recPath(server: Server, tool: string, args: unknown) {
  const h = createHash("sha1").update(JSON.stringify(args)).digest("hex").slice(0, 10);
  return path.join(REC_DIR, `${server}.${tool}.${h}.json`);
}

type Json = Record<string, unknown>;

/** Unwraps Swiggy's { success, data, message } envelope and returns the payload. */
function unwrap(result: { structuredContent?: unknown; content?: unknown; isError?: boolean }): Json {
  let body: unknown = result.structuredContent;
  if (!body && Array.isArray(result.content)) {
    const text = (result.content as { type: string; text?: string }[]).find((c) => c.type === "text")?.text ?? "";
    try {
      body = JSON.parse(text);
    } catch {
      body = { message: text };
    }
  }
  const b = (body ?? {}) as Json;
  if (result.isError || b.success === false) {
    const err = (b.error as Json | undefined)?.message ?? b.message ?? "Swiggy returned an error.";
    throw new Error(String(err));
  }
  return (b.data as Json) ?? b;
}

export async function liveCall(server: Server, tool: string, args: Json): Promise<Json> {
  const c = await client(server);
  const result = await c.callTool({ name: tool, arguments: args });
  const data = unwrap(result as never);
  try {
    fs.mkdirSync(REC_DIR, { recursive: true });
    fs.writeFileSync(recPath(server, tool, args), JSON.stringify({ args, data }, null, 2));
  } catch {
    // Recording is a convenience; never fail a call because of it.
  }
  return data;
}

export function replayCall(server: Server, tool: string, args: Json): Json | undefined {
  try {
    return JSON.parse(fs.readFileSync(recPath(server, tool, args), "utf8")).data as Json;
  } catch {
    return undefined;
  }
}

export function recordingCount(): number {
  try {
    return fs.readdirSync(REC_DIR).length;
  } catch {
    return 0;
  }
}

/** Lists the tools a server offers, with their input schemas. Used by the connection page to prove the link works. */
export async function liveTools(server: Server): Promise<string[]> {
  const c = await client(server);
  const res = await c.listTools();
  try {
    fs.mkdirSync(REC_DIR, { recursive: true });
    fs.writeFileSync(path.join(REC_DIR, `${server}._tools.json`), JSON.stringify(res.tools, null, 2));
  } catch {}
  return res.tools.map((t) => t.name);
}
