"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Top-bar link that shows which section you are in. Events owns every event page too. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const active = href === "/studio" ? path === "/studio" || path.startsWith("/studio/e/") : path.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative flex h-16 items-center px-3 transition-colors ${active ? "text-ink" : "text-mute hover:text-ink"}`}
    >
      {children}
      {active ? <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-orange" aria-hidden /> : null}
    </Link>
  );
}
