import Link from "next/link";
import { Check, ShieldAlert, ShieldCheck } from "lucide-react";
import { buildCart, buildSupplies, dropSupplies, placeFoodOrder } from "@/app/actions";
import { ActionForm, AutoRefresh, Submit } from "@/components/client";
import { DietMark, Empty, Notice } from "@/components/ui";
import { clock, inr } from "@/lib/format";
import { estimateBill, type FinalLine } from "@/lib/planner";
import type { Bill, EventDoc, Mode, Plan, TrackState } from "@/lib/types";
import { deliveryWindow } from "./letter";

function BillCard({ bill, title, note }: { bill: Bill; title: string; note?: string }) {
  const rows: [string, number][] = [
    ["Item total", bill.itemTotal],
    ["Delivery", bill.delivery],
    ["Taxes and charges", bill.taxes],
  ];
  return (
    <div className="rounded-[18px] bg-oat p-5">
      <div className="text-sm font-bold text-mute">{title}</div>
      <dl className="num mt-2 space-y-1.5 text-[15px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <dt>{k}</dt>
            <dd>{inr(v)}</dd>
          </div>
        ))}
        {bill.discount > 0 ? (
          <div className="flex justify-between font-semibold text-veg">
            <dt>Coupon {bill.couponCode}</dt>
            <dd>−{inr(bill.discount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between border-t border-line pt-2 text-lg font-bold">
          <dt>To pay</dt>
          <dd>{inr(bill.toPay)}</dd>
        </div>
      </dl>
      {note ? <p className="mt-3 text-sm text-mute">{note}</p> : null}
    </div>
  );
}

const TRACK = ["Order confirmed", "Being prepared", "Picked up", "At the gate", "Delivered"];

function Tracker({ ev, track }: { ev: EventDoc; track?: TrackState }) {
  const step = ev.order.status === "delivered" ? 4 : (track?.step ?? 0);
  return (
    <section className="rounded-[16px] bg-roast p-7 text-white">
      {ev.order.status === "placed" ? <AutoRefresh ms={4000} /> : null}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="heading text-3xl">{ev.order.status === "delivered" ? "Food is here" : (track?.title ?? "Order placed")}</h2>
          <p className="mt-1.5 text-white/70">{ev.order.status === "delivered" ? `Delivered from ${ev.order.restaurantName}. Hand out meals from the check-in page.` : track?.subtitle}</p>
        </div>
        <div className="text-right text-sm">
          {track?.eta && ev.order.status === "placed" ? <div className="heading num text-3xl">{track.eta}</div> : null}
          <div className="num text-white/60">Order {ev.order.orderId}</div>
          {ev.order.simulated ? <div className="mt-1 inline-block rounded bg-white/15 px-2 py-0.5 text-xs font-bold">Simulated order</div> : null}
        </div>
      </div>
      <ol className="mt-7 grid grid-cols-5 gap-2">
        {TRACK.map((t, k) => (
          <li key={t}>
            <div className={`h-2 rounded-full ${k <= step ? "bg-orange" : "bg-white/15"}`} />
            <div className={`mt-2.5 flex items-center gap-1.5 text-[13px] font-semibold ${k <= step ? "text-white" : "text-white/40"}`}>
              {k < step || step === 4 ? <Check className="size-3.5 text-orange" aria-hidden /> : k === step ? <span className="live-dot size-2 rounded-full bg-orange" aria-hidden /> : null}
              {t}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function OrderTab({
  ev,
  plan,
  preview,
  paidCount,
  noShow,
  hasHistory,
  collected,
  track,
  mode,
  realOrders,
  clubName,
}: {
  ev: EventDoc;
  plan?: Plan;
  preview?: { lines: FinalLine[]; orderFor: number; paid: number };
  paidCount: number;
  noShow: number;
  hasHistory: boolean;
  collected: number;
  track?: TrackState;
  mode: Mode;
  realOrders: boolean;
  clubName: string;
}) {
  if (!plan || !preview) return <Empty title="Pick a plan first">There is nothing to order until a plan is chosen.</Empty>;
  const o = ev.order;
  const placed = o.status === "placed" || o.status === "delivered";
  const lines = placed || o.status === "carted" ? (o.lines ?? []) : preview.lines;
  const w = deliveryWindow(ev);
  const placeBy = w.from - (plan.etaMin + 15) * 60_000;
  const approved = ev.approval.status === "approved";
  const supplies = ev.supplies;
  const total = (o.bill?.toPay ?? 0) + (supplies.status !== "none" ? (supplies.bill?.toPay ?? 0) : 0);
  const gap = total - collected;

  return (
    <div className="space-y-6">
      {placed ? <Tracker ev={ev} track={track} /> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card p-6">
          <h2 className="heading text-2xl">{placed ? "What was ordered" : "1. Lock the quantities"}</h2>
          {placed ? null : (
            <p className="mt-2 max-w-2xl text-[15px] text-mute">
              {paidCount > 0 ? (
                <>
                  <b className="text-ink">{paidCount} people have paid.</b>{" "}
                  {preview.orderFor < paidCount ? (
                    <>
                      {hasHistory ? `${clubName} loses about ${Math.round(noShow * 100)}% of paid guests to no-shows` : `With no history yet, Backstage assumes ${Math.round(noShow * 100)}% no-shows`}, so this orders food for <b className="text-ink">{preview.orderFor}</b>. Groups of five or fewer are never trimmed.
                    </>
                  ) : (
                    <>The group is small enough that nobody is trimmed, so this orders food for all {preview.orderFor}.</>
                  )}
                </>
              ) : (
                <>Nobody has paid yet, so these quantities use your planned headcount of {ev.headcount}. They update as RSVPs come in.</>
              )}
            </p>
          )}
          <table className="mt-5 w-full text-left text-[15px]">
            <thead className="text-sm text-mute">
              <tr className="border-b border-line">
                <th className="py-2.5 font-semibold">Dish</th>
                <th className="py-2.5 text-right font-semibold">Each</th>
                <th className="py-2.5 text-right font-semibold">Qty</th>
                <th className="py-2.5 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="num">
              {lines.map((l, k) => (
                <tr key={l.itemId + k} className="border-b border-line">
                  <td className="py-3">
                    <span className="flex items-center gap-2 font-semibold">
                      <DietMark diet={l.isVeg} size={14} /> {l.name}
                    </span>
                  </td>
                  <td className="py-3 text-right text-mute">{inr(l.price)}</td>
                  <td className="py-3 text-right font-bold">{l.qty}</td>
                  <td className="py-3 text-right">{inr(l.qty * l.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {placed ? null : (
            <ActionForm action={buildCart} className="mt-5">
              <input type="hidden" name="eventId" value={ev.id} />
              <Submit pending="Sending to Swiggy" className={o.status === "carted" ? "btn btn-line" : "btn btn-primary"}>
                {o.status === "carted" ? "Rebuild the cart with today's numbers" : "Send this cart to Swiggy"}
              </Submit>
            </ActionForm>
          )}
        </section>

        <aside className="space-y-5">
          {o.bill ? (
            <BillCard
              bill={o.bill}
              title={mode === "sample" ? "Bill from Swiggy (sample)" : "Bill from Swiggy"}
              note={`Backstage estimated ${inr(o.estimate ?? 0)}. That is ${inr(Math.ceil(o.bill.toPay / Math.max(1, o.orderFor ?? ev.headcount)))} a head for ${o.orderFor ?? ev.headcount} meals.`}
            />
          ) : (
            <BillCard bill={estimateBill(lines)} title="Estimate for these quantities" note="Before coupons. Swiggy's own bill replaces this once the cart is built." />
          )}
        </aside>
      </div>

      {o.status === "none" ? null : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section className="card p-6">
            <h2 className="heading text-2xl">{placed ? "Supplies" : "2. Add plates and water"}</h2>
            {supplies.status === "none" ? (
              <>
                <p className="mt-2 max-w-2xl text-[15px] text-mute">Restaurants send food, not forty-five plates. Backstage builds a second cart on Instamart sized to the same headcount. Skip this if the club already has supplies.</p>
                {placed ? null : (
                  <ActionForm action={buildSupplies} className="mt-4">
                    <input type="hidden" name="eventId" value={ev.id} />
                    <Submit pending="Asking Instamart" className="btn btn-line">
                      Add supplies from Instamart
                    </Submit>
                  </ActionForm>
                )}
              </>
            ) : (
              <>
                <ul className="num mt-4 divide-y divide-line text-[15px]">
                  {supplies.lines.map((l) => (
                    <li key={l.productId} className="flex items-baseline justify-between gap-3 py-2.5">
                      <span>
                        <b>{l.qty} ×</b> {l.name} <span className="text-mute">{l.pack}</span>
                      </span>
                      <span className={l.sponsored ? "font-semibold text-veg" : ""}>{l.sponsored ? "Free" : inr(l.qty * l.price)}</span>
                    </li>
                  ))}
                </ul>
                {placed ? null : (
                  <form action={dropSupplies} className="mt-4">
                    <input type="hidden" name="eventId" value={ev.id} />
                    <Submit className="btn btn-line btn-sm">Remove supplies</Submit>
                  </form>
                )}
              </>
            )}
          </section>
          <aside>{supplies.bill ? <BillCard bill={supplies.bill} title={mode === "sample" ? "Instamart bill (sample)" : "Instamart bill"} /> : null}</aside>
        </div>
      )}

      {o.status === "carted" ? (
        <section className="rounded-[16px] border border-ink p-6 sm:p-7">
          <h2 className="heading text-2xl">3. Place the order</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-[16px] bg-oat p-4">
              <div className="text-sm font-bold text-mute">When to press</div>
              <div className="heading num mt-1 text-2xl">{clock(placeBy)}</div>
              <p className="mt-1 text-sm text-mute">
                For food at the gate by {clock(w.from)}. Swiggy cannot schedule a bulk order ahead, so Backstage tells you when.
              </p>
            </div>
            <div className={`rounded-[16px] p-4 ${approved ? "bg-leaf text-[#0b5c35]" : "bg-[#fff6d6] text-roast"}`}>
              <div className="flex items-center gap-2 text-sm font-bold">
                {approved ? <ShieldCheck className="size-4" aria-hidden /> : <ShieldAlert className="size-4" aria-hidden />} Gate permission
              </div>
              <div className="heading mt-1 text-2xl">{approved ? "Approved" : ev.approval.status === "sent" ? "Waiting" : "Not asked yet"}</div>
              {approved ? (
                <p className="mt-1 text-sm">Security has the gate slip.</p>
              ) : (
                <p className="mt-1 text-sm">
                  <Link href={`/studio/e/${ev.id}?tab=permission`} className="font-bold underline underline-offset-2">
                    Get it approved
                  </Link>{" "}
                  before ordering.
                </p>
              )}
            </div>
            <div className="rounded-[16px] bg-oat p-4">
              <div className="text-sm font-bold text-mute">Money</div>
              <div className="heading num mt-1 text-2xl">{inr(total)}</div>
              <p className="mt-1 text-sm text-mute">
                {gap > 0 ? `${inr(collected)} collected. The club covers ${inr(gap)} and claims it back in the reimbursement pack.` : `${inr(collected)} collected, which covers it${gap < 0 ? ` with ${inr(-gap)} to spare` : ""}.`}
              </p>
            </div>
          </div>

          <ActionForm action={placeFoodOrder} className="mt-5">
            <input type="hidden" name="eventId" value={ev.id} />
            {realOrders ? (
              <div className="mb-4 max-w-md">
                <Notice tone="warn">
                  This sends a <b>real order</b> to {o.restaurantName}, paid on delivery. Swiggy orders placed this way cannot be cancelled.
                </Notice>
                <label className="label mt-3" htmlFor="confirm">
                  Type {Math.round(o.bill!.toPay)} to confirm
                </label>
                <input id="confirm" name="confirm" inputMode="numeric" className="field num" autoComplete="off" />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-4">
              <Submit className="btn btn-primary btn-lg" pending="Placing order" disabled={!approved}>
                Place order for {inr(total)}
              </Submit>
              {realOrders ? null : <span className="text-sm text-mute">{mode === "live" ? "Real ordering is switched off, so this step is simulated." : "Sample mode: nothing is sent to a restaurant."}</span>}
            </div>
          </ActionForm>
        </section>
      ) : null}
    </div>
  );
}
