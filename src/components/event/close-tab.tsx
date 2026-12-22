import Link from "next/link";
import { FileText } from "lucide-react";
import { closeEvent, demoCheckIns } from "@/app/actions";
import { AutoRefresh, CopyButton, Submit } from "@/components/client";
import { Empty, Notice, Qr } from "@/components/ui";
import { clock, day, inr } from "@/lib/format";
import type { EventDoc, LedgerEntry, Rsvp } from "@/lib/types";

export interface Money {
  rows: LedgerEntry[];
  collected: number;
  sponsor: number;
  spent: number;
  balance: number;
  claim: number;
  surplus: number;
}

export function LedgerTable({ money }: { money: Money }) {
  return (
    <table className="num w-full text-left text-[15px]">
      <thead className="text-sm text-mute">
        <tr className="border-b border-line">
          <th className="py-2.5 font-semibold">Entry</th>
          <th className="py-2.5 text-right font-semibold">In</th>
          <th className="py-2.5 text-right font-semibold">Out</th>
        </tr>
      </thead>
      <tbody>
        {money.collected > 0 ? (
          <tr className="border-b border-line">
            <td className="py-3">
              <span className="font-semibold">Shares from guests</span>
              <span className="ml-2 text-sm text-mute">{money.rows.filter((r) => r.kind === "share").length} payments</span>
            </td>
            <td className="py-3 text-right">{inr(money.collected)}</td>
            <td />
          </tr>
        ) : null}
        {money.rows
          .filter((r) => r.kind !== "share")
          .map((r) => (
            <tr key={r.id} className="border-b border-line">
              <td className="py-3">
                <span className="font-semibold">{r.label}</span>
                <span className="ml-2 text-sm text-mute">{clock(r.at)}</span>
              </td>
              <td className="py-3 text-right">{r.amount > 0 ? inr(r.amount) : ""}</td>
              <td className="py-3 text-right">{r.amount < 0 ? inr(-r.amount) : ""}</td>
            </tr>
          ))}
      </tbody>
      <tfoot>
        <tr className="font-bold">
          <td className="py-3">Total</td>
          <td className="py-3 text-right">{inr(money.collected + money.sponsor)}</td>
          <td className="py-3 text-right">{inr(money.spent)}</td>
        </tr>
      </tfoot>
    </table>
  );
}

export function CloseTab({ ev, guests, money, phone }: { ev: EventDoc; guests: Rsvp[]; money: Money; phone: string }) {
  const ordered = ev.order.status === "placed" || ev.order.status === "delivered";
  if (!ordered && !ev.archived) return <Empty title="Nothing to close yet">Once the order is placed, this is where you hand out meals, settle the money and get the reimbursement pack.</Empty>;

  const paid = guests.filter((g) => g.paidAt);
  const served = paid.filter((g) => g.checkedInAt);
  const fb = paid.filter((g) => g.feedback);
  const avg = fb.length ? fb.reduce((s, g) => s + g.feedback!.rating, 0) / fb.length : 0;
  const enough = fb.length ? Math.round((fb.filter((g) => g.feedback!.enough).length / fb.length) * 100) : 0;
  const checkUrl = `${phone}/c/${ev.checkinCode}`;
  const closed = !!ev.closedAt;

  return (
    <div className="space-y-6">
      {closed ? null : <AutoRefresh ms={4000} />}
      {closed ? (
        <Notice tone="good">
          <b>Closed on {day(ev.closedAt!)}.</b> This event is now part of club memory and shapes the quantities for the next one.
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="heading text-2xl">Meals handed out</h2>
              <p className="mt-1 text-[15px] text-mute">A volunteer ticks off each meal token. This is the attendance record the accounts office asks for.</p>
            </div>
            <div className="text-right">
              <div className="display num text-5xl">
                {served.length}
                <span className="text-mute/50"> / {paid.length}</span>
              </div>
            </div>
          </div>
          {closed ? null : (
            <div className="mt-5 flex flex-wrap items-center gap-4 rounded-[16px] bg-oat p-4">
              <Qr value={checkUrl} size={96} className="shrink-0" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">Check-in page for volunteers</p>
                <p className="mt-0.5 break-all text-mute">{checkUrl.replace(/^https?:\/\//, "")}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <CopyButton value={checkUrl} />
                  <Link href={`/c/${ev.checkinCode}`} target="_blank" className="btn btn-line btn-sm">
                    Open
                  </Link>
                </div>
              </div>
              {served.length === 0 && paid.some((g) => g.demo) ? (
                <form action={demoCheckIns}>
                  <input type="hidden" name="eventId" value={ev.id} />
                  <Submit className="btn btn-line btn-sm" pending="Serving">
                    Serve the sample guests
                  </Submit>
                </form>
              ) : null}
            </div>
          )}
          {fb.length ? (
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5">
              <div>
                <div className="heading num text-3xl">{avg.toFixed(1)} / 5</div>
                <div className="text-sm text-mute">food rating from {fb.length} guests</div>
              </div>
              <div>
                <div className="heading num text-3xl">{enough}%</div>
                <div className="text-sm text-mute">said there was enough food</div>
              </div>
            </div>
          ) : null}
        </section>

        <aside className="rounded-[18px] bg-roast p-6 text-white">
          <h2 className="heading text-2xl">Reimbursement pack</h2>
          <p className="mt-2 text-[15px] text-white/70">One printable file for the accounts office: the bill, who came, who approved it, and the sum being claimed.</p>
          <div className="mt-5">
            <div className="heading num text-4xl">{money.claim > 0 ? inr(money.claim) : inr(0)}</div>
            <div className="mt-1 text-sm text-white/60">{money.claim > 0 ? "to claim back from the college" : money.surplus > 0 ? `nothing to claim. ${inr(money.surplus)} left over for the club fund` : "nothing to claim. The books balance"}</div>
          </div>
          <Link href={`/pack/${ev.id}`} target="_blank" className="btn mt-5 w-full bg-white text-ink">
            <FileText className="size-4" aria-hidden /> Open the pack
          </Link>
        </aside>
      </div>

      <section className="card p-6">
        <h2 className="heading text-2xl">Money trail</h2>
        <div className="mt-3">
          <LedgerTable money={money} />
        </div>
      </section>

      {closed ? null : (
        <section className="rounded-[16px] border border-ink p-6 sm:p-7">
          <h2 className="heading text-2xl">Close the event</h2>
          <p className="mt-2 max-w-2xl text-[15px] text-mute">Leave one line for whoever runs this club next year. It appears on the club page and travels with every future plan.</p>
          <form action={closeEvent} className="mt-4 max-w-2xl">
            <input type="hidden" name="eventId" value={ev.id} />
            <label className="label" htmlFor="note">
              What should the next organizer know?
            </label>
            <textarea id="note" name="note" rows={2} className="field" placeholder="The biryani packs took 15 minutes to portion. Start serving earlier." />
            <div className="mt-4">
              <Submit className="btn btn-dark" pending="Closing" disabled={ev.order.status !== "delivered"}>
                Close and save to club memory
              </Submit>
              {ev.order.status !== "delivered" ? <span className="ml-3 text-sm text-mute">Available once the food is delivered.</span> : null}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
