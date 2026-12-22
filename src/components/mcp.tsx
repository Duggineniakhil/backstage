"use client";

import { useEffect, useState } from "react";
import { Activity, X } from "lucide-react";
import type { McpCall, Mode } from "@/lib/types";
import { useStickToBottom } from "./client";

const SERVER: Record<McpCall["server"], string> = { food: "Food", instamart: "Instamart", dineout: "Dineout" };
const MODE: Record<Mode, { label: string; cls: string }> = {
  live: { label: "Live", cls: "bg-veg text-white" },
  replay: { label: "Replay", cls: "bg-marigold text-roast" },
  sample: { label: "Sample", cls: "bg-white/15 text-white/80" },
};

export function useMcpFeed(intervalMs: number, fromNow = false) {
  const [calls, setCalls] = useState<McpCall[]>([]);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    let last = 0;
    let first = true;
    let dead = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/mcp?after=${last}`, { cache: "no-store" });
        const json = (await res.json()) as { calls: McpCall[]; total: number };
        if (dead) return;
        if (json.calls.length) last = json.calls[json.calls.length - 1].id;
        if (first && fromNow) {
          first = false;
          return;
        }
        first = false;
        setTotal(json.total);
        if (json.calls.length) setCalls((c) => [...c, ...json.calls].slice(-120));
      } catch {
        // The feed is a convenience; a missed poll just shows up on the next one.
      }
    };
    tick();
    const t = setInterval(tick, intervalMs);
    return () => {
      dead = true;
      clearInterval(t);
    };
  }, [intervalMs, fromNow]);
  return { calls, total };
}

export function McpRow({ c }: { c: McpCall }) {
  return (
    <li className="feed-in flex items-start gap-3 py-2.5">
      <span className={`mt-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${c.server === "instamart" ? "bg-[#f3e8ff] text-[#6b21a8]" : "bg-orange text-white"}`}>{SERVER[c.server]}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-mono text-[13px] text-white">{c.tool}</span>
        <span className="block truncate text-[13px] text-white/60">{c.summary}</span>
      </span>
      <span className="num shrink-0 text-right text-[12px] text-white/50">
        {c.ok ? `${c.ms} ms` : "failed"}
        <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${MODE[c.mode].cls}`}>{MODE[c.mode].label}</span>
      </span>
    </li>
  );
}

/** Floating button and drawer that list every Swiggy MCP call the app makes, as it makes them. */
export function McpPanel() {
  const [open, setOpen] = useState(false);
  const { calls, total } = useMcpFeed(open ? 1500 : 4000);
  const ref = useStickToBottom<HTMLDivElement>(calls.length + (open ? 1 : 0));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-roast py-2.5 pl-3.5 pr-4 text-sm font-semibold text-white shadow-lift"
        aria-haspopup="dialog"
      >
        <span className="relative grid size-6 place-items-center rounded-full bg-orange">
          <Activity className="size-3.5" aria-hidden />
        </span>
        Swiggy MCP
        <span className="num rounded-full bg-white/15 px-2 py-0.5 text-xs">{total}</span>
      </button>

      {open ? (
        <div className="no-print fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Swiggy MCP activity">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-roast/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-roast text-white shadow-lift">
            <header className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div>
                <h2 className="heading text-2xl">Swiggy MCP activity</h2>
                <p className="mt-1 text-sm text-white/60">Every call Backstage makes to Swiggy, in order. {total} so far.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full bg-white/10" aria-label="Close">
                <X className="size-4" />
              </button>
            </header>
            <div ref={ref} className="flex-1 overflow-y-auto px-6">
              {calls.length === 0 ? (
                <p className="py-10 text-center text-sm text-white/50">No calls yet. Plan an event and they appear here.</p>
              ) : (
                <ul className="divide-y divide-white/10">
                  {calls.map((c) => (
                    <McpRow key={c.id} c={c} />
                  ))}
                </ul>
              )}
            </div>
            <footer className="border-t border-white/10 px-6 py-4 text-[13px] leading-relaxed text-white/60">
              <b className="text-white">Live</b> is a real call to Swiggy. <b className="text-white">Replay</b> is a real answer recorded earlier. <b className="text-white">Sample</b> is built-in demo data.
            </footer>
          </aside>
        </div>
      ) : null}
    </>
  );
}
