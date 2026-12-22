"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowUp, LoaderCircle } from "lucide-react";
import { planFromBrief } from "@/app/actions";
import { McpRow, useMcpFeed } from "./mcp";
import { useStickToBottom } from "./client";

const EXAMPLES = [
  "Coding club meetup, Friday 6 pm, 45 people, ₹120 a head, half veg, 3 Jain",
  "Robotics workshop lunch on Saturday for 60 students, ₹150 per head, mostly non-veg, biryani",
  "Alumni talk snacks, tomorrow 4 pm, 80 people, ₹60 each, all veg",
];

function Working() {
  const { calls } = useMcpFeed(450, true);
  const ref = useStickToBottom<HTMLUListElement>(calls.length);
  return (
    <div className="rounded-[16px] bg-roast p-6 text-white">
      <div className="flex items-center gap-3">
        <LoaderCircle className="size-5 animate-spin text-orange" aria-hidden />
        <p className="heading text-xl">Reading your brief and asking Swiggy</p>
      </div>
      <ul ref={ref} className="quiet-scroll mt-3 max-h-56 divide-y divide-white/10 overflow-y-auto" aria-live="polite">
        {calls.length === 0 ? <li className="py-3 text-sm text-white/50">Working out who is coming and what they eat…</li> : calls.map((c) => <McpRow key={c.id} c={c} />)}
      </ul>
    </div>
  );
}

function Inner({ value, setValue, tone, error }: { value: string; setValue: (v: string) => void; tone: "light" | "hero"; error?: string }) {
  const { pending } = useFormStatus();
  const ta = useRef<HTMLTextAreaElement>(null);
  if (pending) return <Working />;
  return (
    <>
      <div className={`rounded-[16px] bg-white p-2 ${tone === "hero" ? "shadow-lift" : "border border-line focus-within:border-orange focus-within:shadow-[0_0_0_4px_var(--color-peel)]"}`}>
        <label htmlFor="brief" className="sr-only">
          Describe your event
        </label>
        <textarea
          ref={ta}
          id="brief"
          name="brief"
          rows={2}
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Coding club meetup, Friday 6 pm, 45 people, ₹120 a head, half veg, 3 Jain"
          className="block w-full resize-none rounded-[16px] px-4 pt-3.5 text-lg leading-snug text-ink placeholder:text-mute/70 focus:outline-none"
        />
        <div className="flex items-center justify-between gap-3 px-2 pb-1.5 pt-1">
          <span className="hidden pl-2 text-sm text-mute sm:block">What, when, how many, budget per head, who eats what.</span>
          <button type="submit" className="btn btn-primary ml-auto" disabled={value.trim().length < 12}>
            Plan the food <ArrowUp className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      {error ? (
        <p role="alert" className="mt-3 rounded-[12px] bg-[#fde8e2] px-3.5 py-2.5 text-sm font-medium text-nonveg">
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => {
              setValue(ex);
              ta.current?.focus();
            }}
            className={`rounded-full px-3 py-1.5 text-left text-[13px] font-medium transition-colors ${tone === "hero" ? "bg-white/15 text-white backdrop-blur hover:bg-white/25" : "bg-oat text-ink hover:bg-line"}`}
          >
            {ex.length > 52 ? ex.slice(0, 50) + "…" : ex}
          </button>
        ))}
      </div>
    </>
  );
}

/** The one text box. Type the event in a line; get three costed plans back. */
export function BriefBox({ tone = "light" }: { tone?: "light" | "hero" }) {
  const [state, run] = useActionState(planFromBrief, {});
  const [value, setValue] = useState("");
  return (
    <form action={run}>
      <Inner value={value} setValue={setValue} tone={tone} error={state.error} />
    </form>
  );
}
