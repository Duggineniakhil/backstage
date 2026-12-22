import { mcpCount, mcpLog, mode } from "@/lib/swiggy/gateway";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const after = Number(new URL(req.url).searchParams.get("after") ?? 0) || 0;
  return Response.json({ calls: mcpLog(after), total: mcpCount(), mode: mode() });
}
