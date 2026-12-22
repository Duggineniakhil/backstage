import { MessageCircle } from "lucide-react";
import { addDemoGuests, setRsvpOpen } from "@/app/actions";
import { AutoRefresh, CopyButton, Submit } from "@/components/client";
import { DietMark, Empty, Qr } from "@/components/ui";
import { clock, dietLabel, inr, when } from "@/lib/format";
import type { Campaign, Diet, EventDoc, Plan, Rsvp } from "@/lib/types";

export function GuestsTab({ ev, plan, guests, collected, phone, isLocal, sponsor }: { ev: EventDoc; plan?: Plan; guests: Rsvp[]; collected: number; phone: string; isLocal: boolean; sponsor?: Campaign }) {
  if (!plan) return <Empty title="Pick a plan first">Guests need to know what they are paying for. Choose one of the three plans, then share the invite.</Empty>;

  const url = `${phone}/r/${ev.rsvpCode}`;
  const paid = guests.filter((g) => g.paidAt);
  const pending = guests.filter((g) => !g.paidAt);
  const counts: Record<Diet, number> = { veg: 0, nonveg: 0, jain: 0 };
  for (const g of paid) counts[g.diet]++;
  const pct = Math.min(100, Math.round((paid.length / ev.headcount) * 100));
  const invite = `${ev.name}\n${when(ev.startsAt)}, ${ev.venue}\n\nFood is from ${plan.restaurantName}. ${ev.sharePerHead > 0 ? `Your share is ${inr(ev.sharePerHead)}.` : "Food is on the club."}${sponsor ? ` ${sponsor.brand} is covering part of every plate.` : ""}\n\nRSVP${ev.sharePerHead > 0 ? " and pay" : ""} here: ${url}\nTell us if you eat veg, non-veg or Jain so nobody is left out.`;
  const locked = ev.order.status === "placed" || ev.order.status === "delivered";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <AutoRefresh ms={3500} />
      <div className="space-y-6">
        <section className="rounded-[16px] bg-roast p-7 text-white">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="display num text-7xl">
                {paid.length}
                <span className="text-white/40"> / {ev.headcount}</span>
              </div>
              <div className="mt-2 font-semibold">have paid and are coming</div>
            </div>
            <div className="text-right">
              <div className="heading num text-3xl">{inr(collected)}</div>
              <div className="text-sm text-white/60">collected of {inr(ev.sharePerHead * ev.headcount)}</div>
            </div>
          </div>
          <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="RSVPs received">
            <div className="h-full rounded-full bg-orange transition-[width] duration-700" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {(["nonveg", "veg", "jain"] as Diet[]).map((d) => (
              <div key={d} className="rounded-[16px] bg-white/10 p-3.5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <DietMark diet={d} /> {dietLabel(d)}
                </div>
                <div className="num mt-1.5 text-2xl font-bold">
                  {counts[d]} <span className="text-sm font-medium text-white/50">of {ev.diet[d]} planned</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="heading text-2xl">Guest list</h2>
            {locked ? null : (
              <form action={addDemoGuests} className="flex items-center gap-2">
                <input type="hidden" name="eventId" value={ev.id} />
                <input type="hidden" name="count" value={Math.min(12, Math.max(1, ev.headcount - guests.length)) || 6} />
                <span className="text-[13px] text-mute">Recording a demo?</span>
                <Submit className="btn btn-line btn-sm" pending="Adding">
                  Add sample guests
                </Submit>
              </form>
            )}
          </div>
          {guests.length === 0 ? (
            <div className="mt-4">
              <Empty title="Nobody yet">Share the invite. Names appear here the moment someone pays.</Empty>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line rounded-[18px] border border-line">
              {[...paid].reverse().concat(pending).map((g) => (
                <li key={g.id} className="flex items-center gap-3 px-5 py-3">
                  <DietMark diet={g.diet} />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {g.name}
                    {g.demo ? <span className="ml-2 text-xs font-medium text-mute">sample</span> : null}
                  </span>
                  {g.paidAt ? (
                    <>
                      <span className="num text-sm text-mute">{clock(g.paidAt)}</span>
                      <span className="num w-16 text-right font-semibold">{inr(g.amount)}</span>
                    </>
                  ) : (
                    <span className="rounded-full bg-[#fff6d6] px-2.5 py-1 text-xs font-bold text-roast">Not paid yet</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="space-y-5">
        <section className="card p-5">
          <h2 className="heading text-xl">Invite</h2>
          <p className="mt-1 text-sm text-mute">Paste this in the club&apos;s WhatsApp group.</p>
          <pre className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-[14px] bg-oat p-3.5 font-sans text-[14px] leading-relaxed">{invite}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyButton value={invite} label="Copy message" className="btn btn-primary btn-sm" />
            <a className="btn btn-line btn-sm" href={`https://wa.me/?text=${encodeURIComponent(invite)}`} target="_blank" rel="noreferrer">
              <MessageCircle className="size-4" aria-hidden /> Open WhatsApp
            </a>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="heading text-xl">Or scan to RSVP</h2>
          <div className="mt-3 flex items-center gap-4">
            <Qr value={url} size={124} className="shrink-0" />
            <div className="min-w-0 text-sm">
              <p className="break-all font-semibold">{url.replace(/^https?:\/\//, "")}</p>
              {isLocal ? <p className="mt-1.5 text-mute">Works for phones on the same Wi-Fi as this laptop.</p> : null}
              <div className="mt-2.5">
                <CopyButton value={url} />
              </div>
            </div>
          </div>
        </section>

        {locked ? null : (
          <form action={setRsvpOpen} className="card flex items-center justify-between gap-4 p-5">
            <input type="hidden" name="eventId" value={ev.id} />
            <input type="hidden" name="open" value={ev.rsvpOpen ? "0" : "1"} />
            <div>
              <div className="font-bold">{ev.rsvpOpen ? "RSVPs are open" : "RSVPs are closed"}</div>
              <div className="text-sm text-mute">{ev.rsvpOpen ? "Close them when you are ready to order." : "The headcount is locked for ordering."}</div>
            </div>
            <Submit className="btn btn-line btn-sm">{ev.rsvpOpen ? "Close RSVPs" : "Reopen"}</Submit>
          </form>
        )}
      </aside>
    </div>
  );
}
