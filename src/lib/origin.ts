import { headers } from "next/headers";
import os from "node:os";

function lanIp(): string | undefined {
  const all = Object.values(os.networkInterfaces())
    .flat()
    .filter((n) => n && n.family === "IPv4" && !n.internal && !n.address.startsWith("169.254."))
    .map((n) => n!.address);
  // Prefer a home or campus Wi-Fi range over virtual adapters.
  return all.find((a) => a.startsWith("192.168.")) ?? all.find((a) => a.startsWith("10.")) ?? all[0];
}

/** `origin` is how this browser reached the app; `phone` is the address other devices on the same Wi-Fi should use. */
export async function origins() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const [name, port] = host.split(":");
  const lan = lanIp();
  const local = name === "localhost" || name.startsWith("127.");
  return {
    origin: `${proto}://${host}`,
    phone: local && lan ? `http://${lan}${port ? ":" + port : ""}` : `${proto}://${host}`,
    isLocal: local,
  };
}
