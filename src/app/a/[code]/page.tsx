import { BadgeCheck, Undo2 } from "lucide-react";
import { decideApproval } from "@/app/actions";
import { Letter } from "@/components/event/letter";
import { Wordmark } from "@/components/ui";
import { clock } from "@/lib/format";
import * as store from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ApprovalPage(props: PageProps<"/a/[code]">) {
  const { code } = await props.params;
  const ev = store.eventByCode("approvalCode", code);
  const club = store.club();
  const plan = ev?.planId ? store.plan(ev.planId) : undefined;
  if (!ev || ev.approval.status === "none") {
    return (
      <main className="mx-auto max-w-xl px-5 py-16">
        <Wordmark href="#" />
        <h1 className="display mt-8 text-4xl">No request is waiting here</h1>
        <p className="mt-3 text-mute">The organizer may have withdrawn it. Ask them to send it again.</p>
      </main>
    );
  }
  const a = ev.approval;
  return (
    <div className="min-h-dvh bg-oat">
      <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
        <div className="flex items-center justify-between">
          <Wordmark href="#" />
          <span className="text-sm font-semibold text-mute">For {club.coordinatorName}</span>
        </div>
        <section className="mt-6 rounded-[16px] bg-white p-6 shadow-lift sm:p-9">
          <Letter ev={ev} club={club} plan={plan} amount={ev.order.bill?.toPay ?? plan?.estimate.toPay ?? 0} />
        </section>

        {a.status === "sent" ? (
          <form action={decideApproval} className="mt-5 rounded-[16px] bg-white p-6 sm:p-7">
            <input type="hidden" name="code" value={code} />
            <label className="label" htmlFor="note">
              Add a condition or a reason <span className="font-normal text-mute">(optional)</span>
            </label>
            <textarea id="note" name="note" rows={2} className="field" placeholder="Fine, as long as the hall is cleared by 8 pm." />
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
              <button type="submit" name="decision" value="approve" className="btn btn-primary btn-lg">
                <BadgeCheck className="size-5" aria-hidden /> Approve this delivery
              </button>
              <button type="submit" name="decision" value="return" className="btn btn-line btn-lg">
                Send back
              </button>
            </div>
            <p className="mt-3 text-[13px] text-mute">Approving sends a gate slip to campus security with the vendor and the delivery window.</p>
          </form>
        ) : a.status === "approved" ? (
          <div className="mt-5 flex items-start gap-3 rounded-[16px] bg-leaf p-6 text-[#0b5c35]">
            <BadgeCheck className="mt-0.5 size-6 shrink-0" aria-hidden />
            <div>
              <p className="text-lg font-bold">Approved{a.decidedAt ? ` at ${clock(a.decidedAt)}` : ""}</p>
              <p className="mt-0.5 text-[15px]">Security now has the gate slip. Nothing else is needed from you.</p>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex items-start gap-3 rounded-[16px] bg-[#fde8e2] p-6 text-nonveg">
            <Undo2 className="mt-0.5 size-6 shrink-0" aria-hidden />
            <div>
              <p className="text-lg font-bold">Sent back to the organizer</p>
              {a.note ? <p className="mt-0.5 text-[15px]">&ldquo;{a.note}&rdquo;</p> : null}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
