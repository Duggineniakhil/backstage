import Link from "next/link";
import { McpPanel } from "@/components/mcp";
import { NavLink } from "@/components/nav-link";
import { Wordmark } from "@/components/ui";
import { club } from "@/lib/store";
import { mode } from "@/lib/swiggy/gateway";

export const dynamic = "force-dynamic";

const MODE_TEXT = {
  sample: { label: "Sample data", dot: "bg-mute" },
  replay: { label: "Replaying Swiggy", dot: "bg-marigold" },
  live: { label: "Live on Swiggy", dot: "bg-veg live-dot" },
} as const;

export default function StudioLayout({ children }: LayoutProps<"/studio">) {
  const c = club();
  const m = MODE_TEXT[mode()];
  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Wordmark href="/studio" />
          <nav className="flex items-center text-[15px] font-bold" aria-label="Main">
            <NavLink href="/studio">Events</NavLink>
            <NavLink href="/studio/sponsors">Sponsors</NavLink>
            <NavLink href="/studio/settings">Settings</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/studio/settings" className="hidden items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold sm:inline-flex">
              <span className={`size-2 rounded-full ${m.dot}`} aria-hidden />
              {m.label}
            </Link>
            <div className="hidden text-right leading-tight md:block">
              <div className="text-sm font-bold">{c.name}</div>
              <div className="text-xs text-mute">{c.college}</div>
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-28 pt-8">{children}</main>
      <McpPanel />
    </>
  );
}
