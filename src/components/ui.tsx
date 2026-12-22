import Link from "next/link";
import QRCode from "qrcode";
import type { Diet } from "@/lib/types";

/** The veg / non-veg marks printed on every food packet in India. Jain is the veg mark with a J. */
export function DietMark({ diet, size = 16 }: { diet: Diet | boolean; size?: number }) {
  const d: Diet = diet === true ? "veg" : diet === false ? "nonveg" : diet;
  const color = d === "nonveg" ? "var(--color-nonveg)" : "var(--color-veg)";
  const label = d === "veg" ? "Vegetarian" : d === "nonveg" ? "Non-vegetarian" : "Jain";
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" role="img" aria-label={label} className="shrink-0">
      <rect x="1" y="1" width="14" height="14" rx="2.5" fill="#fff" stroke={color} strokeWidth="1.6" />
      {d === "nonveg" ? (
        <path d="M8 4.4 11.6 11H4.4z" fill={color} />
      ) : d === "jain" ? (
        <path d="M9.6 4.6v4.5a2.2 2.2 0 0 1-4.3.6" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
      ) : (
        <circle cx="8" cy="8" r="3.3" fill={color} />
      )}
    </svg>
  );
}

export function Wordmark({ light = false, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2" aria-label="Backstage home">
      <span className="grid size-8 place-items-center rounded-[10px] bg-orange">
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
          <path d="M3 5.2h12M3 9h8.5M3 12.8h5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
      <span className={`heading text-[1.35rem] ${light ? "text-white" : "text-ink"}`}>backstage</span>
    </Link>
  );
}

export async function Qr({ value, size = 180, className = "" }: { value: string; size?: number; className?: string }) {
  const svg = await QRCode.toString(value, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1c1f2a", light: "#ffffff" } });
  return <div className={className} style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} role="img" aria-label="QR code" />;
}

export function Stat({ value, label, hint }: { value: React.ReactNode; label: string; hint?: string }) {
  return (
    <div>
      <div className="heading num text-3xl">{value}</div>
      <div className="mt-1 text-sm font-semibold">{label}</div>
      {hint ? <div className="text-sm text-mute">{hint}</div> : null}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "good"; children: React.ReactNode }) {
  const cls = tone === "warn" ? "bg-[#fff6d6] text-roast" : tone === "good" ? "bg-leaf text-[#0b5c35]" : "bg-oat text-ink";
  return <div className={`rounded-[14px] px-4 py-3 text-sm leading-relaxed ${cls}`}>{children}</div>;
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="well px-6 py-10 text-center">
      <div className="heading text-xl">{title}</div>
      {children ? <div className="mx-auto mt-2 max-w-md text-mute">{children}</div> : null}
    </div>
  );
}
