import { Check } from "lucide-react";
import { checkInByCode, toggleCheckIn } from "@/app/actions";
import { ActionForm, AutoRefresh, Submit } from "@/components/client";
import { Phone } from "@/components/phone";
import { DietMark } from "@/components/ui";
import { dietLabel } from "@/lib/format";
import * as store from "@/lib/store";
import type { Diet } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CheckIn(props: PageProps<"/c/[code]">) {
  const { code } = await props.params;
  const ev = store.eventByCode("checkinCode", code);
  if (!ev) {
    return (
      <Phone>
        <h1 className="display text-4xl">This check-in link is not valid</h1>
      </Phone>
    );
  }
  const paid = store.rsvps(ev.id).filter((r) => r.paidAt);
  const served = paid.filter((r) => r.checkedInAt);
  const left = (d: Diet) => paid.filter((r) => r.diet === d && !r.checkedInAt).length;

  return (
    <Phone>
      <AutoRefresh ms={4000} />
      <p className="font-semibold text-ember">Food counter</p>
      <h1 className="display mt-1 text-[2.4rem]">{ev.name}</h1>

      <div className="mt-5 rounded-[18px] bg-roast p-5 text-white">
        <div className="flex items-end justify-between">
          <div className="display num text-6xl">
            {served.length}
            <span className="text-white/40"> / {paid.length}</span>
          </div>
          <div className="pb-1 text-sm font-semibold text-white/70">meals handed out</div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {(["nonveg", "veg", "jain"] as Diet[]).map((d) => (
            <div key={d} className="rounded-[14px] bg-white/10 px-2 py-2.5">
              <div className="num text-2xl font-bold">{left(d)}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-white/70">
                <DietMark diet={d} size={12} /> {dietLabel(d)} left
              </div>
            </div>
          ))}
        </div>
      </div>

      <ActionForm action={checkInByCode} className="mt-5">
        <input type="hidden" name="code" value={code} />
        <label className="label" htmlFor="token">
          Guest&apos;s code
        </label>
        <div className="flex gap-2">
          <input id="token" name="token" className="field num text-center text-2xl font-bold uppercase tracking-[0.2em]" maxLength={4} autoComplete="off" autoCapitalize="characters" placeholder="AB12" required />
          <Submit className="btn btn-primary" pending="…">
            Hand over
          </Submit>
        </div>
      </ActionForm>

      <h2 className="heading mt-7 text-xl">Or tap a name</h2>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[16px] bg-white">
        {[...paid]
          .sort((a, b) => Number(!!a.checkedInAt) - Number(!!b.checkedInAt) || a.name.localeCompare(b.name))
          .map((r) => (
            <li key={r.id}>
              <form action={toggleCheckIn}>
                <input type="hidden" name="code" value={code} />
                <input type="hidden" name="token" value={r.token} />
                <button type="submit" className={`flex w-full items-center gap-3 px-4 py-3.5 text-left ${r.checkedInAt ? "text-mute" : ""}`}>
                  <DietMark diet={r.diet} />
                  <span className={`min-w-0 flex-1 truncate font-semibold ${r.checkedInAt ? "line-through" : ""}`}>{r.name}</span>
                  <span className="num text-sm text-mute">{r.code}</span>
                  <span className={`grid size-7 place-items-center rounded-full ${r.checkedInAt ? "bg-veg text-white" : "border border-line"}`}>{r.checkedInAt ? <Check className="size-4" aria-hidden /> : null}</span>
                </button>
              </form>
            </li>
          ))}
      </ul>
      {paid.length === 0 ? <p className="mt-3 text-mute">Nobody has paid yet.</p> : null}
    </Phone>
  );
}
