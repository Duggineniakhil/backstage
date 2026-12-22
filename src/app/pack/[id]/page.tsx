import { notFound } from "next/navigation";
import { PrintButton } from "@/components/client";
import { LedgerTable } from "@/components/event/close-tab";
import { DietMark, Wordmark } from "@/components/ui";
import { clock, day, dietLabel, inr, when } from "@/lib/format";
import * as store from "@/lib/store";

export const dynamic = "force-dynamic";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-9 break-inside-avoid">
      <h2 className="heading border-b-2 border-ink pb-2 text-xl">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default async function Pack(props: PageProps<"/pack/[id]">) {
  const { id } = await props.params;
  const ev = store.event(id);
  if (!ev) notFound();
  const club = store.club();
  const money = store.money(ev);
  const paid = store.rsvps(ev.id).filter((r) => r.paidAt).sort((a, b) => a.name.localeCompare(b.name));
  const served = paid.filter((r) => r.checkedInAt);
  const o = ev.order;
  const s = ev.supplies;
  const sponsor = store.campaign(ev.sponsorId);

  return (
    <div className="min-h-dvh bg-oat print:bg-white">
      <div className="no-print mx-auto flex max-w-3xl items-center justify-between px-5 pt-6">
        <Wordmark href="/studio" />
        <PrintButton />
      </div>
      <main className="mx-auto my-6 max-w-3xl bg-white px-7 py-9 shadow-lift print:my-0 print:px-0 print:shadow-none sm:px-12 sm:py-12">
        <p className="text-sm font-semibold text-mute">
          {club.college}, {club.city}
        </p>
        <h1 className="display mt-2 text-4xl">Statement of accounts and reimbursement claim</h1>
        <p className="mt-3 text-lg">
          {ev.name}, hosted by {club.name}
        </p>

        <dl className="num mt-7 grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
          {[
            ["Date", day(ev.startsAt)],
            ["Meals served", `${served.length} of ${paid.length} paid`],
            ["Total spent", inr(money.spent)],
            ["Cost per meal served", inr(served.length ? money.spent / served.length : 0)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[13px] font-semibold text-mute">{k}</dt>
              <dd className="text-lg font-bold">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-7 rounded-[18px] border-2 border-ink p-5">
          <div className="text-sm font-semibold text-mute">Amount claimed from the college</div>
          <div className="display num mt-1 text-5xl">{inr(money.claim)}</div>
          <p className="mt-2 text-[15px]">
            {money.claim > 0
              ? `Spent ${inr(money.spent)}; received ${inr(money.collected + money.sponsor)} from guests${sponsor ? " and the sponsor" : ""}. The difference was paid by ${club.organizerName} on behalf of the club.`
              : money.surplus > 0
                ? `Guests${sponsor ? " and the sponsor" : ""} covered the full cost. ${inr(money.surplus)} is left over and moves to the club fund.`
                : "Receipts and spending match exactly. No claim is made."}
          </p>
        </div>

        <Section title="1. Event">
          <dl className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-2 text-[15px]">
            <dt className="text-mute">When and where</dt>
            <dd>
              {when(ev.startsAt)}, {ev.venue}
            </dd>
            <dt className="text-mute">Organizer</dt>
            <dd>
              {club.organizerName}, {club.organizerPhone}
            </dd>
            <dt className="text-mute">Approved by</dt>
            <dd>{ev.approval.status === "approved" ? `${club.coordinatorName}, ${club.coordinatorTitle}${ev.approval.decidedAt ? `, on ${day(ev.approval.decidedAt)} at ${clock(ev.approval.decidedAt)}` : ""}` : "Not recorded"}</dd>
            {ev.approval.note ? (
              <>
                <dt className="text-mute">Condition noted</dt>
                <dd>{ev.approval.note}</dd>
              </>
            ) : null}
          </dl>
        </Section>

        <Section title="2. Food bill">
          {o.lines?.length ? (
            <>
              <p className="text-[15px]">
                {o.restaurantName}, ordered through Swiggy. Order {o.orderId ?? "not placed"}
                {o.simulated ? " (simulated in this prototype)" : ""}
                {o.placedAt ? `, placed ${day(o.placedAt)} at ${clock(o.placedAt)}` : ""}.
              </p>
              <table className="num mt-3 w-full text-left text-[15px]">
                <tbody>
                  {o.lines.map((l) => (
                    <tr key={l.itemId} className="border-b border-line">
                      <td className="py-2">
                        {l.qty} × {l.name}
                      </td>
                      <td className="py-2 text-right">{inr(l.qty * l.price)}</td>
                    </tr>
                  ))}
                  {o.bill ? (
                    <>
                      <tr className="border-b border-line text-mute">
                        <td className="py-2">Delivery, taxes and charges</td>
                        <td className="py-2 text-right">{inr(o.bill.delivery + o.bill.taxes)}</td>
                      </tr>
                      {o.bill.discount ? (
                        <tr className="border-b border-line text-mute">
                          <td className="py-2">Coupon {o.bill.couponCode}</td>
                          <td className="py-2 text-right">−{inr(o.bill.discount)}</td>
                        </tr>
                      ) : null}
                      <tr className="font-bold">
                        <td className="py-2">Paid to Swiggy</td>
                        <td className="py-2 text-right">{inr(o.bill.toPay)}</td>
                      </tr>
                    </>
                  ) : null}
                </tbody>
              </table>
              {s.status === "placed" && s.bill ? (
                <p className="num mt-3 text-[15px]">
                  Supplies from Instamart ({s.lines.filter((l) => !l.sponsored).map((l) => `${l.qty} × ${l.name}`).join(", ")}): <b>{inr(s.bill.toPay)}</b>
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-mute">No order was placed through Backstage.</p>
          )}
        </Section>

        <Section title="3. Money trail">
          <LedgerTable money={money} />
        </Section>

        <Section title={`4. Attendance (${served.length} served of ${paid.length} paid)`}>
          <table className="w-full text-left text-[14px]">
            <thead className="text-[13px] text-mute">
              <tr className="border-b border-line">
                <th className="py-2 font-semibold">Name</th>
                <th className="py-2 font-semibold">Roll no.</th>
                <th className="py-2 font-semibold">Meal</th>
                <th className="py-2 text-right font-semibold">Paid</th>
                <th className="py-2 text-right font-semibold">Collected meal</th>
              </tr>
            </thead>
            <tbody className="num">
              {paid.map((r) => (
                <tr key={r.id} className="border-b border-line">
                  <td className="py-1.5 font-semibold">{r.name}</td>
                  <td className="py-1.5">{r.roll ?? ""}</td>
                  <td className="py-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <DietMark diet={r.diet} size={12} /> {dietLabel(r.diet)}
                    </span>
                  </td>
                  <td className="py-1.5 text-right">{inr(r.amount)}</td>
                  <td className="py-1.5 text-right">{r.checkedInAt ? clock(r.checkedInAt) : "Did not come"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <div className="mt-14 grid grid-cols-2 gap-10 text-[15px]">
          <div className="border-t border-ink pt-2">
            {club.organizerName}
            <br />
            <span className="text-mute">Organizer, {club.name}</span>
          </div>
          <div className="border-t border-ink pt-2">
            {club.coordinatorName}
            <br />
            <span className="text-mute">{club.coordinatorTitle}</span>
          </div>
        </div>
        <p className="mt-8 text-[12px] text-mute">Generated by Backstage on {day(ev.closedAt ?? ev.order.placedAt ?? ev.createdAt)}. Figures come from the Swiggy bill and the payments recorded for this event.</p>
      </main>
    </div>
  );
}
