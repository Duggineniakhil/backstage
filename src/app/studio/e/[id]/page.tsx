import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { CloseTab } from "@/components/event/close-tab";
import { GuestsTab } from "@/components/event/guests-tab";
import { OrderTab } from "@/components/event/order-tab";
import { PermissionTab } from "@/components/event/permission-tab";
import { PlanTab } from "@/components/event/plan-tab";
import { DietMark, Notice, Stat } from "@/components/ui";
import { day, inr, when } from "@/lib/format";
import { origins } from "@/lib/origin";
import { finalQuantities } from "@/lib/planner";
import * as store from "@/lib/store";
import { mode, realOrdersAllowed, track } from "@/lib/swiggy/gateway";
import type { TrackState } from "@/lib/types";

type Tab = "plan" | "guests" | "permission" | "order" | "close";

export default async function EventPage(props: PageProps<"/studio/e/[id]">) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const ev = store.event(id);
  if (!ev) notFound();

  const club = store.club();

  // Past events that came with the club's history have a summary, not a live workspace.
  if (ev.archived && !ev.planId) {
    const a = ev.archived;
    return (
      <div className="space-y-8">
        <Link href="/studio" className="inline-flex items-center gap-1.5 text-sm font-semibold text-mute hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> All events
        </Link>
        <div>
          <h1 className="display text-5xl">{ev.name}</h1>
          <p className="mt-3 text-lg text-mute">
            {day(ev.startsAt)}, {ev.venue}. Food from {a.restaurant}.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 rounded-[24px] bg-oat p-8 md:grid-cols-4">
          <Stat value={a.rsvps} label="paid RSVPs" />
          <Stat value={a.attended} label="turned up" hint={`${Math.round((a.attended / a.rsvps) * 100)}% of RSVPs`} />
          <Stat value={inr(a.spend)} label="spent" hint={`${inr(a.spend / a.attended)} a head`} />
          <Stat value={`${a.rating.toFixed(1)} / 5`} label="food rating" hint={`${Math.round(a.enough * 100)}% said there was enough`} />
        </div>
        {a.note ? (
          <blockquote className="max-w-2xl border-l-4 border-orange pl-5 text-xl leading-snug">
            {a.note}
            <footer className="mt-2 text-sm text-mute">Note left by the organizer</footer>
          </blockquote>
        ) : null}
      </div>
    );
  }

  const plans = store.plans(ev.id);
  const chosen = ev.planId ? store.plan(ev.planId) : undefined;
  const guests = store.rsvps(ev.id);
  const paid = guests.filter((g) => g.paidAt);
  const money = store.money(ev);
  const memory = store.clubMemory();
  const sponsor = store.campaign(ev.sponsorId);
  const offer = sponsor ? undefined : store.matchCampaign(ev);
  const { phone, isLocal } = await origins();

  const wanted = typeof sp.tab === "string" ? (sp.tab as Tab) : undefined;
  const tab: Tab = wanted && ["plan", "guests", "permission", "order", "close"].includes(wanted) ? wanted : !chosen ? "plan" : ev.closedAt ? "close" : ev.order.status === "placed" || ev.order.status === "delivered" ? "order" : "guests";

  let tracking: TrackState | undefined;
  if (tab === "order" && ev.order.status === "placed" && ev.order.orderId) {
    try {
      tracking = await track(ev.order.orderId, !!ev.order.simulated, { eventId: ev.id });
      if (tracking.step >= 4) {
        ev.order.status = "delivered";
        store.saveEvent(ev);
      }
    } catch {
      tracking = undefined;
    }
  }

  const paidDiet = store.paidByDiet(ev.id);
  const preview = chosen ? finalQuantities(chosen, ev.diet, paid.length ? paidDiet : ev.diet, memory.noShow) : undefined;

  const steps: { key: Tab; label: string; state: string; done: boolean }[] = [
    { key: "plan", label: "Plan", state: chosen ? chosen.restaurantName : `${plans.length} options`, done: !!chosen },
    { key: "guests", label: "Guests", state: `${paid.length} of ${ev.headcount} paid`, done: paid.length > 0 && !ev.rsvpOpen },
    { key: "permission", label: "Permission", state: { none: "Not asked", sent: "Waiting", approved: "Approved", returned: "Sent back" }[ev.approval.status], done: ev.approval.status === "approved" },
    { key: "order", label: "Order", state: { none: "Not built", carted: "Cart ready", placed: "On its way", delivered: "Delivered" }[ev.order.status], done: ev.order.status === "delivered" },
    { key: "close", label: "Wrap up", state: ev.closedAt ? "Closed" : `${paid.filter((g) => g.checkedInAt).length} served`, done: !!ev.closedAt },
  ];

  return (
    <div className="space-y-8">
      <div>
        <Link href="/studio" className="inline-flex items-center gap-1.5 text-sm font-semibold text-mute hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> All events
        </Link>
        <h1 className="display mt-3 text-4xl sm:text-5xl">{ev.name}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="chip">{when(ev.startsAt)}</span>
          <span className="chip">{ev.venue}</span>
          <span className="chip num">{ev.headcount} people</span>
          <span className="chip num">{inr(ev.budgetPerHead)} a head</span>
          <span className="chip num">
            <DietMark diet="nonveg" size={13} /> {ev.diet.nonveg} non-veg
          </span>
          <span className="chip num">
            <DietMark diet="veg" size={13} /> {ev.diet.veg} veg
          </span>
          {ev.diet.jain ? (
            <span className="chip num">
              <DietMark diet="jain" size={13} /> {ev.diet.jain} Jain
            </span>
          ) : null}
        </div>
      </div>

      <nav aria-label="Event steps" className="no-print -mx-5 overflow-x-auto px-5">
        <ol className="flex min-w-[640px] gap-2">
          {steps.map((s, k) => {
            const active = s.key === tab;
            return (
              <li key={s.key} className="flex-1">
                <Link
                  href={`/studio/e/${ev.id}?tab=${s.key}`}
                  aria-current={active ? "step" : undefined}
                  className={`block rounded-[18px] border px-4 py-3 transition-colors ${active ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
                >
                  <span className="flex items-center gap-2 text-[15px] font-bold">
                    <span className={`num grid size-5 place-items-center rounded-full text-[11px] ${s.done ? "bg-veg text-white" : active ? "bg-white text-ink" : "bg-oat text-ink"}`}>{s.done ? <Check className="size-3" aria-hidden /> : k + 1}</span>
                    {s.label}
                  </span>
                  <span className={`mt-0.5 block truncate text-[13px] ${active ? "text-white/70" : "text-mute"}`}>{s.state}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      {mode() === "sample" && tab === "plan" && !chosen ? (
        <Notice>
          You are looking at <b>sample restaurants</b>. Connect a Swiggy account in <Link href="/studio/settings" className="font-bold underline underline-offset-2">Settings</Link> to plan from the real ones near your campus.
        </Notice>
      ) : null}

      {tab === "plan" ? <PlanTab ev={ev} plans={plans} chosen={chosen} offer={offer} sponsor={sponsor} /> : null}
      {tab === "guests" ? <GuestsTab ev={ev} plan={chosen} guests={guests} collected={money.collected} phone={phone} isLocal={isLocal} sponsor={sponsor} /> : null}
      {tab === "permission" ? <PermissionTab ev={ev} club={club} plan={chosen} phone={phone} /> : null}
      {tab === "order" ? (
        <OrderTab
          ev={ev}
          plan={chosen}
          preview={preview}
          paidCount={paid.length}
          noShow={memory.noShow}
          hasHistory={memory.hasHistory}
          collected={money.collected}
          track={tracking}
          mode={mode()}
          realOrders={mode() === "live" && realOrdersAllowed()}
          clubName={club.name}
        />
      ) : null}
      {tab === "close" ? <CloseTab ev={ev} guests={guests} money={money} phone={phone} /> : null}
    </div>
  );
}
