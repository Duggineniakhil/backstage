import { connectSwiggy, disconnectSwiggy, resetEverything, saveClub, switchMode, testSwiggy } from "@/app/actions";
import { ActionForm, Submit } from "@/components/client";
import { Notice } from "@/components/ui";
import { day } from "@/lib/format";
import { llmStatus } from "@/lib/llm";
import * as store from "@/lib/store";
import { mode, realOrdersAllowed } from "@/lib/swiggy/gateway";
import { recordingCount } from "@/lib/swiggy/live";
import { connection } from "@/lib/swiggy/oauth";
import type { Mode } from "@/lib/types";

const MODES: { key: Mode; title: string; text: string }[] = [
  { key: "sample", title: "Sample data", text: "Built-in restaurants and prices. Works offline, needs no login." },
  { key: "replay", title: "Replay", text: "Real Swiggy answers recorded from an earlier live session. Good for filming." },
  { key: "live", title: "Live", text: "Every search, menu and cart is a real call to Swiggy for your address." },
];

export default async function Settings(props: PageProps<"/studio/settings">) {
  const sp = await props.searchParams;
  const club = store.club();
  const conn = connection();
  const m = mode();
  const llm = llmStatus();
  const recs = recordingCount();
  const today = new Date().toISOString().slice(0, 10);
  const swiggyMsg = typeof sp.swiggy === "string" ? sp.swiggy : undefined;

  const fields: [keyof typeof club, string][] = [
    ["name", "Club name"],
    ["short", "What the club is"],
    ["college", "College"],
    ["city", "City"],
    ["gate", "Gate deliveries come through"],
    ["organizerName", "Your name"],
    ["organizerPhone", "Your phone"],
    ["coordinatorName", "Who approves events"],
    ["coordinatorTitle", "Their title"],
  ];

  return (
    <div className="space-y-12">
      <h1 className="display text-4xl sm:text-5xl">Settings</h1>

      <section className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div>
          <h2 className="heading text-2xl">Swiggy</h2>
          <p className="mt-2 text-[15px] text-mute">Backstage talks to Swiggy through its MCP servers. You log in on Swiggy&apos;s own page with your phone and OTP; this app never sees them.</p>
        </div>
        <div className="space-y-5">
          {swiggyMsg === "connected" ? <Notice tone="good">Swiggy is connected. Backstage switched to live mode.</Notice> : swiggyMsg ? <Notice tone="warn">Swiggy login did not finish: {swiggyMsg}</Notice> : null}

          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 text-lg font-bold">
                  <span className={`size-2.5 rounded-full ${conn.connected ? "bg-veg" : "bg-mute"}`} aria-hidden />
                  {conn.connected ? "Connected to Swiggy" : "Not connected"}
                </div>
                <p className="mt-1 text-sm text-mute">{conn.connected && conn.expiresAt ? `Login lasts until ${day(conn.expiresAt)}.` : `Swiggy sends you back to ${conn.redirect} after login.`}</p>
              </div>
              {conn.connected ? (
                <div className="flex flex-wrap gap-2">
                  <ActionForm action={testSwiggy}>
                    <Submit className="btn btn-line" pending="Checking">
                      Test the connection
                    </Submit>
                  </ActionForm>
                  <form action={disconnectSwiggy}>
                    <Submit className="btn btn-line">Disconnect</Submit>
                  </form>
                </div>
              ) : (
                <ActionForm action={connectSwiggy}>
                  <Submit className="btn btn-primary" pending="Opening Swiggy">
                    Log in to Swiggy
                  </Submit>
                </ActionForm>
              )}
            </div>
            {conn.connected ? null : <p className="mt-4 border-t border-line pt-4 text-sm text-mute">Before logging in: save a delivery address at your college gate in the Swiggy app, then close the app. Swiggy asks that the app stays closed while MCP is in use.</p>}
          </div>

          <form action={switchMode} className="grid gap-3 md:grid-cols-3">
            {MODES.map((x) => {
              const blocked = (x.key === "live" && !conn.connected) || (x.key === "replay" && recs === 0);
              return (
                <button key={x.key} type="submit" name="mode" value={x.key} disabled={blocked} className={`rounded-[18px] border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${m === x.key ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>
                  <span className="block font-bold">{x.title}</span>
                  <span className={`mt-1 block text-sm leading-snug ${m === x.key ? "text-white/70" : "text-mute"}`}>{x.text}</span>
                  {blocked ? <span className="mt-2 block text-xs font-semibold">{x.key === "live" ? "Log in first" : "Nothing recorded yet"}</span> : null}
                </button>
              );
            })}
          </form>

          <Notice tone={realOrdersAllowed() ? "warn" : "info"}>
            {realOrdersAllowed() ? (
              <>
                <b>Real ordering is on.</b> In live mode, pressing Place order sends a real, paid-on-delivery order that cannot be cancelled.
              </>
            ) : (
              <>
                <b>Real ordering is off.</b> Backstage builds the real cart and shows Swiggy&apos;s real bill, but placing the order is simulated. To change this, set ALLOW_REAL_ORDERS=true in .env.local and restart.
              </>
            )}
          </Notice>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div>
          <h2 className="heading text-2xl">Reading the brief</h2>
          <p className="mt-2 text-[15px] text-mute">A free model reads your one-line brief and sorts dishes into mains, sides and drinks. Without a key, built-in rules do the same job.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {(
            [
              ["Gemini", llm.gemini, llm.geminiModel, llm.calls[`gemini:${today}`] ?? 0, "GEMINI_API_KEY"],
              ["Groq", llm.groq, llm.groqModel, llm.calls[`groq:${today}`] ?? 0, "GROQ_API_KEY"],
            ] as const
          ).map(([name, on, model, calls, key]) => (
            <div key={name} className="card p-5">
              <div className="flex items-center gap-2.5 font-bold">
                <span className={`size-2.5 rounded-full ${on ? "bg-veg" : "bg-mute"}`} aria-hidden />
                {name}
              </div>
              <p className="mt-1 text-sm text-mute">{on ? `Using ${model}. ${calls} ${calls === 1 ? "request" : "requests"} today.` : `No key yet. Add ${key} to .env.local and restart.`}</p>
            </div>
          ))}
          {llm.lastError ? <p className="text-sm text-mute md:col-span-2">Last model error: {llm.lastError}</p> : null}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div>
          <h2 className="heading text-2xl">Your club</h2>
          <p className="mt-2 text-[15px] text-mute">These names go on the permission request, the gate slip and the reimbursement pack.</p>
        </div>
        <ActionForm action={saveClub} className="card p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(([k, label]) => (
              <div key={k}>
                <label className="label" htmlFor={k}>
                  {label}
                </label>
                <input id={k} name={k} className="field" defaultValue={String(club[k])} />
              </div>
            ))}
          </div>
          <div className="mt-5">
            <Submit>Save club details</Submit>
          </div>
        </ActionForm>
      </section>

      <section className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div>
          <h2 className="heading text-2xl">Start over</h2>
          <p className="mt-2 text-[15px] text-mute">For a clean take when recording.</p>
        </div>
        <form action={resetEverything} className="card flex flex-wrap items-center justify-between gap-4 p-6">
          <p className="max-w-md text-[15px]">Deletes every event, RSVP and payment, and restores the sample club history. Your Swiggy login is kept.</p>
          <Submit className="btn btn-dark" pending="Resetting">
            Reset the demo
          </Submit>
        </form>
      </section>
    </div>
  );
}
