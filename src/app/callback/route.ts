import { redirect } from "next/navigation";
import { setMode } from "@/lib/swiggy/gateway";
import { finishLogin } from "@/lib/swiggy/oauth";

export const dynamic = "force-dynamic";

// Swiggy sends the browser back here after the phone + OTP login.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const code = q.get("code");
  const state = q.get("state") ?? "";
  let message = "";
  if (!code) message = q.get("error_description") ?? q.get("error") ?? "Swiggy did not return a login code.";
  else {
    try {
      await finishLogin(code, state);
      setMode("live");
    } catch (e) {
      message = e instanceof Error ? e.message : "Login failed.";
    }
  }
  redirect(message ? `/studio/settings?swiggy=${encodeURIComponent(message)}` : "/studio/settings?swiggy=connected");
}
