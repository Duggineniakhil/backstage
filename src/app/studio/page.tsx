/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { BriefBox } from "@/components/brief-box";
import { Stat } from "@/components/ui";
import { day, inr, when } from "@/lib/format";
import { club, clubMemory, events, plan, rsvps } from "@/lib/store";
import type { EventDoc } from "@/lib/types";

function stage(e: EventDoc): { label: string; tone: string } {
  if (e.order.status === "delivered") return { label: "Delivered, ready to close", tone: "bg-leaf text-[#0b5c35]" };
  if (e.order.status === "placed") return { label: "Order on its way", tone: "bg-orange text-white" };
  if (e.order.status === "carted") return { label: "Cart ready", tone: "bg-peel text-ember" };
  if (e.approval.status === "sent") return { label: "Waiting for approval", tone: "bg-[#fff6d6] text-roast" };
  if (e.planId) return { label: "Collecting RSVPs", tone: "bg-peel text-ember" };
  return { label: "Pick a plan", tone: "bg-oat text-ink" };
}

export default function StudioHome() {
  const c = club();
  const all = events();
  const live = all.filter((e) => !e.archived);
  const past = all.filter((e) => e.archived);
  const mem = clubMemory();
  const first = c.organizerName.split(" ")[0];

  return (
    <div className="space-y-14">
      <section>
        <h1 className="display max-w-3xl text-4xl sm:text-5xl">Who are you feeding next, {first}?</h1>
        <p className="mt-4 max-w-xl text-lg text-mute">Describe the event in one line. Backstage comes back with three costed plans from restaurants that deliver to {c.college}.</p>
        <div className="mt-6 max-w-3xl">
          <BriefBox />
        </div>
      </section>

      {live.length > 0 ? (
        <section>
          <h2 className="heading text-2xl">In the works</h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {live.map((e) => {
              const s = stage(e);
              const paid = rsvps(e.id).filter((r) => r.paidAt).length;
              const img = e.planId ? plan(e.planId)?.image : undefined;
              return (
                <li key={e.id}>
                  <Link href={`/studio/e/${e.id}`} className="card group flex items-stretch overflow-hidden transition-shadow hover:shadow-pop">
                    <div className="w-24 shrink-0 bg-oat sm:w-28">
                      {img ? <img src={img} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-xs font-semibold text-mute">No plan yet</div>}
                    </div>
                    <div className="min-w-0 flex-1 p-4">
                      <div className="heading truncate text-lg">{e.name}</div>
                      <div className="mt-0.5 truncate text-sm text-mute">
                        {when(e.startsAt)}, {e.venue}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${s.tone}`}>{s.label}</span>
                        <span className="num text-sm text-mute">
                          {paid} of {e.headcount} paid
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="mr-4 size-5 self-center text-mute transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="heading text-2xl">Club memory</h2>
            <p className="mt-1 max-w-xl text-mute">What {c.name} has learned from feeding people. It stays with the club when this year&apos;s committee graduates.</p>
          </div>
          {c.sampleHistory ? <span className="tape">Sample history</span> : null}
        </div>

        <div className="mt-6 grid gap-8 rounded-[24px] bg-roast p-7 text-white sm:p-9 lg:grid-cols-[1.1fr_1fr]">
          <div className="grid grid-cols-2 gap-x-6 gap-y-8">
            <Stat value={mem.eventsRun} label="events fed" />
            <Stat value={mem.fed} label="people served" />
            <Stat value={inr(mem.perHead)} label="average cost per head" />
            <Stat value={`${Math.round(mem.showUp * 100)}%`} label="of RSVPs turn up" hint="" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white/60">Notes from past organizers</h3>
            <ul className="mt-3 space-y-4">
              {mem.notes.length === 0 ? <li className="text-white/60">Close your first event with a note and it shows up here.</li> : null}
              {mem.notes.map((n) => (
                <li key={n.event} className="border-l-2 border-orange pl-4">
                  <p className="text-[15px] leading-snug">{n.note}</p>
                  <p className="mt-1 text-sm text-white/50">{n.event}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {past.length ? (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="text-sm text-mute">
                <tr className="border-b border-line">
                  <th className="py-3 pr-4 font-semibold">Event</th>
                  <th className="py-3 pr-4 font-semibold">Ordered from</th>
                  <th className="py-3 pr-4 text-right font-semibold">RSVPs</th>
                  <th className="py-3 pr-4 text-right font-semibold">Came</th>
                  <th className="py-3 pr-4 text-right font-semibold">Spent</th>
                  <th className="py-3 text-right font-semibold">Per head</th>
                </tr>
              </thead>
              <tbody className="num">
                {past.map((e) => (
                  <tr key={e.id} className="border-b border-line">
                    <td className="py-3.5 pr-4">
                      <Link href={`/studio/e/${e.id}`} className="font-semibold underline-offset-4 hover:underline">
                        {e.name}
                      </Link>
                      <div className="text-sm text-mute">{day(e.startsAt)}</div>
                    </td>
                    <td className="py-3.5 pr-4">{e.archived!.restaurant || "Not recorded"}</td>
                    <td className="py-3.5 pr-4 text-right">{e.archived!.rsvps}</td>
                    <td className="py-3.5 pr-4 text-right">{e.archived!.attended}</td>
                    <td className="py-3.5 pr-4 text-right">{inr(e.archived!.spend)}</td>
                    <td className="py-3.5 text-right font-semibold">{inr(e.archived!.attended ? e.archived!.spend / e.archived!.attended : 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}
