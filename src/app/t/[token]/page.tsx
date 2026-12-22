import { CircleCheck, ShieldCheck } from "lucide-react";
import { payShare, sendFeedback } from "@/app/actions";
import { AutoRefresh, Stars, Submit } from "@/components/client";
import { Phone } from "@/components/phone";
import { DietMark, Qr } from "@/components/ui";
import { clock, dietLabel, inr, when } from "@/lib/format";
import * as store from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function TokenPage(props: PageProps<"/t/[token]">) {
  const { token } = await props.params;
  const r = store.rsvpByToken(token);
  const ev = r ? store.event(r.eventId) : undefined;
  if (!r || !ev) {
    return (
      <Phone>
        <h1 className="display text-4xl">Token not found</h1>
        <p className="mt-3 text-mute">Open the invite link again and RSVP.</p>
      </Phone>
    );
  }
  const club = store.club();
  const sponsor = store.campaign(ev.sponsorId);

  if (!r.paidAt) {
    return (
      <Phone>
        <h1 className="display text-[2.6rem]">Pay your share</h1>
        <p className="mt-2 text-mute">
          {ev.name}, {when(ev.startsAt)}
        </p>
        <section className="mt-6 rounded-[16px] bg-white p-6 shadow-lift">
          <div className="text-sm font-semibold text-mute">Paying {club.name}</div>
          <div className="display num mt-1 text-6xl">{inr(r.amount)}</div>
          <div className="mt-3 flex items-center gap-2 text-[15px] font-semibold">
            <DietMark diet={r.diet} /> {dietLabel(r.diet)} meal for {r.name}
          </div>
          <form action={payShare} className="mt-6">
            <input type="hidden" name="token" value={r.token} />
            <Submit className="btn btn-primary btn-lg w-full" pending="Paying">
              Pay {inr(r.amount)} with UPI
            </Submit>
          </form>
          <p className="mt-4 flex items-start gap-2 rounded-[12px] bg-[#fff6d6] px-3 py-2.5 text-[13px] leading-snug text-roast">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            Demo payment. This prototype does not move real money; pressing the button only marks your share as paid.
          </p>
        </section>
      </Phone>
    );
  }

  const delivered = ev.order.status === "delivered";
  const onWay = ev.order.status === "placed";
  return (
    <Phone tone="roast">
      <AutoRefresh ms={5000} />
      <div className="pass rise overflow-hidden">
        <div className="bg-orange px-6 pb-5 pt-4 text-white">
          <div className="pass-slot" />
          <p className="mt-4 text-sm font-semibold text-white/80">{club.name} meal token</p>
          <h1 className="display mt-0.5 text-[2.1rem]">{ev.name}</h1>
          <p className="mt-2 text-[15px] font-medium text-white/90">
            {when(ev.startsAt)}, {ev.venue}
          </p>
        </div>
        <div className="px-6 py-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm text-mute">Guest</div>
              <div className="heading truncate text-2xl">{r.name}</div>
              <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-oat px-3 py-1.5 text-sm font-bold">
                <DietMark diet={r.diet} /> {dietLabel(r.diet)} meal
              </div>
            </div>
            <Qr value={r.code} size={104} className="shrink-0" />
          </div>
        </div>
        <div className="pass-tear" />
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <div className="text-sm text-mute">Say this code at the counter</div>
            <div className="display num text-5xl tracking-[0.08em]">{r.code}</div>
          </div>
          <div className="text-right text-sm">
            <div className="inline-flex items-center gap-1.5 font-bold text-veg">
              <CircleCheck className="size-4" aria-hidden /> Paid {inr(r.amount)}
            </div>
            <div className="text-mute">{clock(r.paidAt)}</div>
          </div>
        </div>
        {sponsor ? (
          <div className="px-6 py-2.5 text-center text-[13px] font-semibold text-white" style={{ background: sponsor.color }}>
            {inr(sponsor.perHead)} of this plate is on {sponsor.brand}
          </div>
        ) : null}
      </div>

      <div className="mt-5 rounded-[16px] bg-white/10 p-5 text-white">
        {r.checkedInAt ? (
          r.feedback ? (
            <p className="font-semibold">Thanks. Your rating helps {club.name} order better next time.</p>
          ) : (
            <form action={sendFeedback}>
              <input type="hidden" name="token" value={r.token} />
              <h2 className="heading text-xl">How was the food?</h2>
              <div className="mt-3">
                <Stars />
              </div>
              <fieldset className="mt-4">
                <legend className="text-[15px] font-semibold">Was there enough?</legend>
                <div className="mt-2 flex gap-2">
                  {[
                    ["yes", "Yes"],
                    ["no", "Not really"],
                  ].map(([v, l]) => (
                    <label key={v} className="cursor-pointer">
                      <input type="radio" name="enough" value={v} defaultChecked={v === "yes"} className="peer sr-only" />
                      <span className="block rounded-full bg-white/10 px-4 py-2 text-sm font-bold peer-checked:bg-white peer-checked:text-ink">{l}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="mt-4">
                <Submit className="btn btn-primary w-full">Send rating</Submit>
              </div>
            </form>
          )
        ) : delivered ? (
          <p className="font-semibold">Food is here. Show this token at the counter in {ev.venue}.</p>
        ) : onWay ? (
          <p className="flex items-center gap-2.5 font-semibold">
            <span className="live-dot size-2.5 rounded-full bg-orange" aria-hidden /> The food is on its way to campus.
          </p>
        ) : (
          <p className="text-white/80">You are on the list. Keep this page; it updates when the food arrives.</p>
        )}
      </div>
    </Phone>
  );
}
