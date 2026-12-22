import { clock, day, inr, when } from "@/lib/format";
import type { Club, EventDoc, Plan } from "@/lib/types";

export function deliveryWindow(ev: EventDoc) {
  const start = Date.parse(ev.startsAt);
  return { from: start - 40 * 60_000, to: start - 10 * 60_000 };
}

/** The one-page request a faculty coordinator signs off, and security reads at the gate. */
export function Letter({ ev, club, plan, amount }: { ev: EventDoc; club: Club; plan?: Plan; amount: number }) {
  const w = deliveryWindow(ev);
  const rows: [string, React.ReactNode][] = [
    ["Event", ev.name],
    ["When", when(ev.startsAt)],
    ["Where", ev.venue],
    ["Organised by", `${club.name}. ${club.organizerName}, ${club.organizerPhone}`],
    ["People expected", `${ev.headcount} students (${ev.diet.veg} veg, ${ev.diet.nonveg} non-veg${ev.diet.jain ? `, ${ev.diet.jain} Jain` : ""})`],
    ["Food from", plan ? `${plan.restaurantName}${plan.restaurantArea ? `, ${plan.restaurantArea}` : ""}, ordered through Swiggy` : "To be confirmed"],
    ["Delivery window", `${clock(w.from)} to ${clock(w.to)} on ${day(ev.startsAt)}`],
    ["Entry point", club.gate],
    ["Vehicle", "One Swiggy delivery partner on a two-wheeler. Security sees the live delivery status on the gate slip once the order is placed."],
    ["Cost", `About ${inr(amount)}, paid from shares collected from attendees before the order is placed.`],
    ["Clean-up", "Club volunteers clear the venue and carry all waste to the bins within an hour of the event ending."],
  ];
  return (
    <div className="text-[15px] leading-relaxed">
      <p className="text-sm text-mute">{day(ev.approval.sentAt ?? ev.createdAt)}</p>
      <p className="mt-3">
        To
        <br />
        <b>{club.coordinatorName}</b>
        <br />
        {club.coordinatorTitle}
        <br />
        {club.college}
      </p>
      <p className="mt-4 font-bold">Request to allow one food delivery on campus for {ev.name}</p>
      <p className="mt-3">
        {club.name} is hosting the event below and would like food delivered to the venue. We request permission for a single delivery to enter through {club.gate} during the window stated.
      </p>
      <dl className="mt-4 divide-y divide-line border-y border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[130px_1fr] gap-4 py-2.5">
            <dt className="text-sm font-semibold text-mute">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4">
        Yours sincerely,
        <br />
        <b>{club.organizerName}</b>, for {club.name}
      </p>
    </div>
  );
}
