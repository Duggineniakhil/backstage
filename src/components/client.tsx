"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Copy, LoaderCircle, Printer } from "lucide-react";
import type { FormState } from "@/app/actions";

export function Submit({ children, pending: pendingText, className = "btn btn-primary", disabled }: { children: React.ReactNode; pending?: string; className?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || disabled} aria-busy={pending}>
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

/** A form wired to a server action that reports back an error or a short confirmation. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: FormState, f: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, run] = useActionState(action, {});
  return (
    <form action={run} className={className}>
      {children}
      {state.error ? (
        <p role="alert" className="mt-3 rounded-[12px] bg-[#fde8e2] px-3.5 py-2.5 text-sm font-medium text-nonveg">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p role="status" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-veg">
          <Check className="size-4" aria-hidden /> {state.ok}
        </p>
      ) : null}
    </form>
  );
}

/** Re-reads the page from the server on a timer, so counts move without anyone pressing reload. */
export function AutoRefresh({ ms = 4000 }: { ms?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, ms);
    return () => clearInterval(t);
  }, [router, ms]);
  return null;
}

export function CopyButton({ value, label = "Copy link", className = "btn btn-line btn-sm" }: { value: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = value;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {done ? "Copied" : label}
    </button>
  );
}

export function PrintButton({ label = "Print or save as PDF" }: { label?: string }) {
  return (
    <button type="button" className="btn btn-dark no-print" onClick={() => window.print()}>
      <Printer className="size-4" aria-hidden /> {label}
    </button>
  );
}

export function Stars({ name = "rating", initial = 4 }: { name?: string; initial?: number }) {
  const [v, setV] = useState(initial);
  return (
    <div className="flex gap-1.5" role="radiogroup" aria-label="Rate the food">
      <input type="hidden" name={name} value={v} />
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={v === n}
          aria-label={`${n} out of 5`}
          onClick={() => setV(n)}
          className={`grid size-12 place-items-center rounded-[14px] text-xl font-bold transition-colors ${n <= v ? "bg-orange text-white" : "bg-oat text-mute"}`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

/** Keeps a ref'd element scrolled to the bottom when its content grows. */
export function useStickToBottom<T extends HTMLElement>(dep: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [dep]);
  return ref;
}
