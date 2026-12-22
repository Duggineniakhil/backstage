import { BadgeCheck, Ban } from "lucide-react";
import { AutoRefresh } from "@/components/client";
import { deliveryWindow } from "@/components/event/letter";
import { Phone } from "@/components/phone";
import { clock, day } from "@/lib/format";
import * as store from "@/lib/store";
import { track } from "@/lib/swiggy/gateway";
import type { TrackState } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function GateSlip(props: PageProps<"/g/[code]">) {
  const { code } = await props.params;
  const ev = store.eventByCode("approvalCode", code);
  const club = store.club();
  if (!ev) {
    return (
      <Phone>
        <h1 className="display text-4xl">No gate slip here</h1>
      </Phone>
    );
  }
  const plan = ev.planId ? store.plan(ev.planId) : undefined;
  const approved = ev.approval.status === "approved";
  const w = deliveryWindow(ev);

  let t: TrackState | undefined;
  if (approved && ev.order.status === "placed" && ev.order.orderId) {
    try {
      t = await track(ev.order.orderId, !!ev.order.simulated, { eventId: ev.id });
      if (t.step >= 4) {
        ev.order.status = "delivered";
        store.saveEvent(ev);
      }
    } catch {}
  }
  const rider = ev.order.status === "delivered" ? "Delivered. This slip is now closed." : t ? `${t.title}${t.eta ? `, about ${t.eta} away` : ""}` : ev.order.status === "placed" ? "Order placed" : "Order not placed yet";

  const rows: [string, string][] = [
    ["Vendor", plan ? `${plan.restaurantName}, via Swiggy` : "To be confirmed"],
    ["Allow between", `${clock(w.from)} and ${clock(w.to)}`],
    ["Date", day(ev.startsAt)],
    ["Deliver to", ev.venue],
    ["Meet at the gate", `${club.organizerName}, ${club.organizerPhone}`],
    ["Order", ev.order.orderId ?? "Number appears when the order is placed"],
  ];

  return (
    <Phone tone="roast">
      <AutoRefresh ms={5000} />
      <div className="pass print-flat overflow-hidden">
        <div className={`px-6 pb-5 pt-4 text-white ${approved ? "bg-veg" : "bg-nonveg"}`}>
          <div className="pass-slot" />
          <p className="mt-4 text-sm font-semibold text-white/80">Gate slip, {club.gate}</p>
          <h1 className="display mt-0.5 flex items-center gap-2.5 text-[2.2rem]">
            {approved ? <BadgeCheck className="size-8 shrink-0" aria-hidden /> : <Ban className="size-8 shrink-0" aria-hidden />}
            {approved ? "Allow one delivery" : "Do not allow entry"}
          </h1>
          <p className="mt-2 text-[15px] font-medium text-white/90">{approved ? `Approved by ${club.coordinatorName}${ev.approval.decidedAt ? ` at ${clock(ev.approval.decidedAt)}` : ""}` : "This delivery has not been approved."}</p>
        </div>
        <dl className="divide-y divide-line px-6">
          {rows.map(([k, v]) => (
            <div key={k} className="py-3">
              <dt className="text-[13px] font-semibold text-mute">{k}</dt>
              <dd className="text-[17px] font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="pass-tear" />
        <div className="px-6 py-5">
          <div className="text-[13px] font-semibold text-mute">Rider status</div>
          <div className="mt-1 flex items-center gap-2.5 text-lg font-bold">
            {ev.order.status === "placed" ? <span className="live-dot size-2.5 rounded-full bg-orange" aria-hidden /> : null}
            {rider}
          </div>
          <p className="mt-1 text-sm text-mute">
            For {ev.name}, {club.name}. {ev.headcount} students.
          </p>
        </div>
      </div>
    </Phone>
  );
}
