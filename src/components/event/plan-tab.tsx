/* eslint-disable @next/next/no-img-element */
import { Clock, MapPin, Star, TicketPercent, TriangleAlert } from "lucide-react";
import { changePlan, choosePlan, setSponsor, updateEvent } from "@/app/actions";
import { ActionForm, Submit } from "@/components/client";
import { DietMark, Empty, Notice } from "@/components/ui";
import { dietLabel, inr } from "@/lib/format";
import type { Campaign, Diet, EventDoc, Plan, PlanItem } from "@/lib/types";

const GROUPS: (Diet | "all")[] = ["nonveg", "veg", "jain", "all"];

function Lines({ items, counts }: { items: PlanItem[]; counts: EventDoc["diet"] }) {
  return (
    <div className="space-y-4">
      {GROUPS.map((g) => {
        const rows = items.filter((i) => i.for === g);
        if (!rows.length) return null;
        return (
          <div key={g}>
            <div className="flex items-center gap-2 text-[13px] font-bold text-mute">
              {g === "all" ? null : <DietMark diet={g} size={14} />}
              {g === "all" ? "For everyone" : `${counts[g]} ${g === "jain" ? "Jain" : dietLabel(g).toLowerCase()}`}
            </div>
            <ul className="mt-1.5 space-y-1.5">
              {rows.map((i) => (
                <li key={i.itemId + i.people} className="flex items-baseline justify-between gap-3 text-[15px]">
                  <span>
                    <span className="num font-bold">{i.qty} ×</span> {i.name}
                    {i.serves > 1 ? <span className="text-mute"> (feeds {i.serves})</span> : null}
                    {i.jain === "ask" ? <span className="ml-1.5 rounded bg-[#fff6d6] px-1.5 py-0.5 text-[11px] font-bold text-roast">confirm Jain</span> : null}
                  </span>
                  <span className="num shrink-0 text-mute">{inr(i.qty * i.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export function PlanCard({ plan, ev, action }: { plan: Plan; ev: EventDoc; action?: React.ReactNode }) {
  const spare = ev.budgetPerHead - plan.perHead;
  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="relative h-36 bg-oat">
        {plan.image ? <img src={plan.image} alt="" className="size-full object-cover" /> : null}
        <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[13px] font-bold shadow-pop">{plan.label}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="heading text-[1.4rem]">{plan.restaurantName}</h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mute">
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <Star className="size-3.5 fill-orange text-orange" aria-hidden /> {plan.rating.toFixed(1)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" aria-hidden /> {plan.etaMin} min
          </span>
          {plan.restaurantArea ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden /> {plan.restaurantArea}
            </span>
          ) : null}
        </div>
        <p className="mt-3 text-[15px] leading-snug">{plan.why}</p>

        <div className="mt-4 flex-1 border-t border-line pt-4">
          <Lines items={plan.items} counts={ev.diet} />
        </div>

        {plan.warnings.map((w) => (
          <p key={w} className="mt-4 flex gap-2 rounded-[12px] bg-[#fff6d6] px-3 py-2.5 text-[13px] leading-snug text-roast">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {w}
          </p>
        ))}

        <div className="mt-4 rounded-[16px] bg-oat p-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="heading num text-3xl">{inr(plan.perHead)}</div>
              <div className="text-sm text-mute">a head, all in</div>
            </div>
            <div className="num text-right text-sm">
              <div className="font-semibold">{inr(plan.estimate.toPay)} total</div>
              <div className={spare >= 0 ? "text-veg" : "text-nonveg"}>{spare >= 0 ? `${inr(spare)} under budget` : `${inr(-spare)} over budget`}</div>
            </div>
          </div>
          {plan.couponNote ? (
            <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-[13px]">
              <TicketPercent className="size-4 text-orange" aria-hidden />
              <span>
                Counts <b>{inr(plan.estimate.discount)}</b> off with {plan.couponNote.split(":")[0]}
              </span>
            </div>
          ) : null}
        </div>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </article>
  );
}

function localInput(iso: string) {
  return new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(0, 16);
}

function EditDetails({ ev, open }: { ev: EventDoc; open?: boolean }) {
  return (
    <details className="group card" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4">
        <span>
          <span className="font-bold">Change the details</span>
          <span className="ml-2 text-sm text-mute">Wrong headcount or budget? Fix it and the plans are rebuilt.</span>
        </span>
        <span className="btn btn-line btn-sm group-open:hidden">Edit</span>
      </summary>
      <ActionForm action={updateEvent} className="border-t border-line p-5">
        <input type="hidden" name="eventId" value={ev.id} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">
              Event name
            </label>
            <input id="name" name="name" className="field" defaultValue={ev.name} />
          </div>
          <div>
            <label className="label" htmlFor="when">
              Starts
            </label>
            <input id="when" name="when" type="datetime-local" className="field" defaultValue={localInput(ev.startsAt)} />
          </div>
          <div>
            <label className="label" htmlFor="venue">
              Venue
            </label>
            <input id="venue" name="venue" className="field" defaultValue={ev.venue} />
          </div>
          <div>
            <label className="label" htmlFor="headcount">
              People
            </label>
            <input id="headcount" name="headcount" type="number" min={2} max={600} className="field num" defaultValue={ev.headcount} />
          </div>
          <div>
            <label className="label" htmlFor="budget">
              Budget per head (₹)
            </label>
            <input id="budget" name="budget" type="number" min={20} className="field num" defaultValue={ev.budgetPerHead} />
          </div>
          <div>
            <label className="label" htmlFor="veg">
              Veg
            </label>
            <input id="veg" name="veg" type="number" min={0} className="field num" defaultValue={ev.diet.veg} />
          </div>
          <div>
            <label className="label" htmlFor="jain">
              Jain
            </label>
            <input id="jain" name="jain" type="number" min={0} className="field num" defaultValue={ev.diet.jain} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="cuisine">
              Craving anything? (optional)
            </label>
            <input id="cuisine" name="cuisine" className="field" placeholder="biryani, pizza, dosa…" defaultValue={ev.cuisine ?? ""} />
          </div>
        </div>
        <p className="mt-3 text-sm text-mute">Everyone who is not veg or Jain is counted as non-veg.</p>
        <div className="mt-4">
          <Submit pending="Rebuilding plans">Rebuild plans</Submit>
        </div>
      </ActionForm>
    </details>
  );
}

function SponsorOffer({ ev, offer, sponsor }: { ev: EventDoc; offer?: Campaign; sponsor?: Campaign }) {
  const c = sponsor ?? offer;
  if (!c) return null;
  const locked = ev.order.status === "placed" || ev.order.status === "delivered";
  return (
    <section className="overflow-hidden rounded-[18px] text-white" style={{ background: c.color }}>
      <div className="flex flex-wrap items-center gap-5 p-6">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-white/75">{sponsor ? "Sponsoring this event" : "A sponsor wants in"}</div>
          <h3 className="heading mt-1 text-2xl">
            {c.brand} will pay {inr(c.perHead)} of every plate
          </h3>
          <p className="mt-2 max-w-xl text-[15px] leading-snug text-white/85">
            {c.brand} backs {ev.kind === "tech" ? "tech" : ev.kind} events with {c.minHeadcount} or more people.
            {c.samplePer > 0 ? ` In return, each guest gets a ${c.sampleName} with their meal and the brand shows on the invite.` : ` In return, the brand shows on the invite and the meal token.`}
          </p>
        </div>
        {locked ? null : (
          <form action={setSponsor}>
            <input type="hidden" name="eventId" value={ev.id} />
            <input type="hidden" name="campaignId" value={sponsor ? "" : c.id} />
            <Submit className="btn bg-white text-ink">{sponsor ? "Remove sponsor" : `Take ${inr(c.perHead * ev.headcount)} off the bill`}</Submit>
          </form>
        )}
      </div>
      <div className="bg-black/15 px-6 py-2.5 text-[13px] text-white/80">Sponsor matching is a preview of phase two. {c.brand} is a sample brand.</div>
    </section>
  );
}

export function PlanTab({ ev, plans, chosen, offer, sponsor }: { ev: EventDoc; plans: Plan[]; chosen?: Plan; offer?: Campaign; sponsor?: Campaign }) {
  const locked = ev.order.status === "placed" || ev.order.status === "delivered";
  const guessed = ev.assumed.filter((a) => ["headcount", "budget", "time", "diet", "venue"].includes(a));
  const reader = ev.parsedBy === "rules" ? "Backstage" : ev.parsedBy === "gemini" ? "Gemini" : "Groq";

  if (chosen) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
        <PlanCard
          plan={chosen}
          ev={ev}
          action={
            locked ? null : (
              <form action={changePlan}>
                <input type="hidden" name="eventId" value={ev.id} />
                <Submit className="btn btn-line w-full">Pick a different plan</Submit>
              </form>
            )
          }
        />
        <div className="space-y-6">
          <div>
            <h2 className="heading text-3xl">This is the plan</h2>
            <p className="mt-2 max-w-lg text-mute">
              Guests pay <b className="text-ink">{inr(ev.sharePerHead)}</b> each. Quantities here are for {ev.headcount} people; they are recalculated from real RSVPs before anything is ordered.
            </p>
          </div>
          <SponsorOffer ev={ev} offer={offer} sponsor={sponsor} />
          <Notice>Prices are a close estimate. The exact bill comes from Swiggy when the cart is built on the Order step.</Notice>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="heading text-3xl">
            Three ways to feed {ev.headcount} people for {inr(ev.budgetPerHead)} a head
          </h2>
          <p className="mt-2 text-mute">
            {reader} read your brief{guessed.length ? `, and guessed the ${guessed.join(", ").replace(/, ([^,]*)$/, " and $1")}` : ""}. Each plan is one restaurant, so it is one delivery at the gate.
          </p>
        </div>
      </div>

      {plans.length === 0 ? (
        <Empty title="Nothing fits that budget">No restaurant nearby can feed {ev.headcount} people at {inr(ev.budgetPerHead)} a head. Raise the budget a little or ask for something lighter, like snacks.</Empty>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {plans.map((p) => (
            <PlanCard
              key={p.id}
              plan={p}
              ev={ev}
              action={
                <form action={choosePlan}>
                  <input type="hidden" name="eventId" value={ev.id} />
                  <input type="hidden" name="planId" value={p.id} />
                  <Submit className="btn btn-primary w-full">Go with this plan</Submit>
                </form>
              }
            />
          ))}
        </div>
      )}
      <EditDetails ev={ev} open={plans.length === 0} />
    </div>
  );
}
