import { inr, when } from "@/lib/format";
import * as store from "@/lib/store";

export default function Sponsors() {
  const campaigns = store.campaigns();
  const evs = store.events().filter((e) => !e.archived);
  const club = store.club();
  return (
    <div className="space-y-10">
      <div>
        <span className="tape">Phase two preview</span>
        <h1 className="display mt-4 max-w-3xl text-4xl sm:text-5xl">Brands pay to be at the table</h1>
        <p className="mt-4 max-w-2xl text-lg text-mute">
          A brand sets a budget and says which events it wants. Backstage matches it to real events with a confirmed headcount, takes money off every plate, and puts samples in the same delivery. Students pay less. Swiggy earns from the brand.
        </p>
      </div>

      <ul className="divide-y divide-line overflow-hidden rounded-[18px] border border-line">
        {campaigns.map((c) => {
          const matched = evs.filter((e) => e.sponsorId === c.id);
          const could = evs.filter((e) => !e.sponsorId && c.kinds.includes(e.kind) && e.headcount >= c.minHeadcount);
          const pct = Math.round((c.spent / c.budget) * 100);
          return (
            <li key={c.id} className="grid gap-6 p-6 md:grid-cols-[220px_minmax(0,1fr)_260px] md:items-center">
              <div className="flex items-center gap-4">
                <span className="grid size-14 shrink-0 place-items-center rounded-[14px] text-xl font-extrabold text-white" style={{ background: c.color }} aria-hidden>
                  {c.brand[0]}
                </span>
                <div>
                  <h2 className="heading text-xl">{c.brand}</h2>
                  <div className="text-sm text-mute">{c.product}</div>
                </div>
              </div>
              <div className="text-[15px]">
                <p>
                  <b className="num">{inr(c.perHead)} off every plate</b> at {c.kinds.join(", ")} events with {c.minHeadcount} or more people.
                </p>
                <p className="mt-1 text-mute">{c.samplePer ? `Sends one ${c.sampleName} per guest through Instamart.` : "No samples; the brand appears on invites and meal tokens."}</p>
                <div className="mt-2.5 space-y-1">
                  {matched.map((e) => (
                    <p key={e.id} className="font-semibold text-veg">
                      Sponsoring {e.name}, {when(e.startsAt)}: {e.headcount} students for {inr(c.perHead * e.headcount)}
                    </p>
                  ))}
                  {could.map((e) => (
                    <p key={e.id} className="font-semibold text-ember">
                      Could sponsor {e.name}: {e.headcount} students for {inr(c.perHead * e.headcount)}
                    </p>
                  ))}
                  {matched.length === 0 && could.length === 0 ? <p className="text-mute">No {club.name} event fits this campaign right now.</p> : null}
                </div>
              </div>
              <div>
                <div className="num flex justify-between text-sm font-semibold">
                  <span>{inr(c.spent)} spent</span>
                  <span className="text-mute">of {inr(c.budget)}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-oat">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: c.color }} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <section className="rounded-[18px] bg-oat p-8">
        <h2 className="heading text-2xl">Why a brand would rather be here than on a banner</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-3">
          {[
            ["A counted audience", "Every guest has paid and been checked in. The brand pays for people who were in the room, not for impressions."],
            ["The right room", "A zero-sugar drink at a hack night, an interview app at a placement talk. Matching is by event type and size."],
            ["Proof afterwards", "Meal-token check-ins and the two-question rating come back to the brand as a one-page report."],
          ].map(([t, d]) => (
            <div key={t}>
              <h3 className="font-bold">{t}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-mute">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-mute">Fizzo, CrunchBox and Pagewise are invented brands used to show how this would work. No sponsor has signed up.</p>
      </section>
    </div>
  );
}
