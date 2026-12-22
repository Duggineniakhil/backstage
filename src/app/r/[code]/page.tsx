import { CalendarDays, MapPin } from "lucide-react";
import { submitRsvp } from "@/app/actions";
import { ActionForm, Submit } from "@/components/client";
import { Phone } from "@/components/phone";
import { DietMark } from "@/components/ui";
import { dietLabel, inr, when } from "@/lib/format";
import * as store from "@/lib/store";
import type { Diet } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RsvpPage(props: PageProps<"/r/[code]">) {
  const { code } = await props.params;
  const ev = store.eventByCode("rsvpCode", code);
  if (!ev) {
    return (
      <Phone>
        <h1 className="display text-4xl">This invite has expired</h1>
        <p className="mt-3 text-mute">Ask the organizer for a fresh link.</p>
      </Phone>
    );
  }
  const club = store.club();
  const plan = ev.planId ? store.plan(ev.planId) : undefined;
  const sponsor = store.campaign(ev.sponsorId);
  const menu = (d: Diet) => plan?.items.filter((i) => i.for === d).map((i) => i.name.replace(/ (Family|Jumbo) Pack| Medium| Large/g, "")) ?? [];
  const extras = plan?.items.filter((i) => i.for === "all").map((i) => i.name.replace(/ \d.*$/, "")) ?? [];

  return (
    <Phone>
      <p className="font-semibold text-ember">{club.name} invites you to</p>
      <h1 className="display mt-1 text-[2.7rem]">{ev.name}</h1>
      <div className="mt-4 space-y-1.5 text-[15px] font-medium">
        <p className="flex items-center gap-2">
          <CalendarDays className="size-4 text-mute" aria-hidden /> {when(ev.startsAt)}
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="size-4 text-mute" aria-hidden /> {ev.venue}, {club.college}
        </p>
      </div>

      {plan ? (
        <section className="mt-6 rounded-[18px] bg-white p-5">
          <h2 className="heading text-xl">Food from {plan.restaurantName}</h2>
          <ul className="mt-3 space-y-2.5 text-[15px]">
            {(["nonveg", "veg", "jain"] as Diet[]).map((d) =>
              menu(d).length ? (
                <li key={d} className="flex gap-2.5">
                  <span className="mt-0.5">
                    <DietMark diet={d} />
                  </span>
                  <span>
                    <b>{dietLabel(d)}:</b> {menu(d).join(" or ")}
                  </span>
                </li>
              ) : null,
            )}
          </ul>
          {extras.length ? <p className="mt-3 border-t border-line pt-3 text-sm text-mute">Everyone also gets {extras.join(" and ").toLowerCase()}.</p> : null}
        </section>
      ) : null}

      {sponsor ? (
        <p className="mt-3 rounded-[16px] px-4 py-3 text-sm font-semibold text-white" style={{ background: sponsor.color }}>
          {sponsor.brand} is paying {inr(sponsor.perHead)} of your plate{sponsor.samplePer ? `, and you get a ${sponsor.sampleName.replace(/ \d.*$/, "")} with your meal` : ""}.
        </p>
      ) : null}

      {ev.rsvpOpen ? (
        <ActionForm action={submitRsvp} className="mt-6">
          <input type="hidden" name="code" value={code} />
          <label className="label" htmlFor="name">
            Your name
          </label>
          <input id="name" name="name" className="field" autoComplete="name" required minLength={2} maxLength={40} />
          <label className="label mt-4" htmlFor="roll">
            Roll number <span className="font-normal text-mute">(optional)</span>
          </label>
          <input id="roll" name="roll" className="field" maxLength={20} autoCapitalize="characters" />

          <fieldset className="mt-5">
            <legend className="label">What do you eat?</legend>
            <div className="grid grid-cols-3 gap-2">
              {(["nonveg", "veg", "jain"] as Diet[]).map((d) => (
                <label key={d} className="relative cursor-pointer">
                  <input type="radio" name="diet" value={d} required className="peer sr-only" />
                  <span className="flex h-full flex-col items-center gap-2 rounded-[16px] border border-line bg-white px-2 py-4 text-sm font-bold transition-colors peer-checked:border-orange peer-checked:bg-peel peer-focus-visible:outline-3 peer-focus-visible:outline-orange">
                    <DietMark diet={d} size={22} />
                    {dietLabel(d)}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6">
            <Submit className="btn btn-primary btn-lg w-full" pending="One moment">
              {ev.sharePerHead > 0 ? `Continue to pay ${inr(ev.sharePerHead)}` : "Count me in"}
            </Submit>
          </div>
          <p className="mt-3 text-center text-[13px] text-mute">Your name and food choice go to the organizers of this event only.</p>
        </ActionForm>
      ) : (
        <div className="mt-6 rounded-[18px] bg-white p-6 text-center">
          <h2 className="heading text-xl">RSVPs are closed</h2>
          <p className="mt-1.5 text-mute">The food order has been locked. Message {club.organizerName} if you still want in.</p>
        </div>
      )}
    </Phone>
  );
}
