import { randomBytes } from "node:crypto";

const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";

export function id(len = 10): string {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHA[bytes[i] % ALPHA.length];
  return out;
}

export function shortCode(len = 4): string {
  return id(len).toUpperCase();
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
