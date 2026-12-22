import Link from "next/link";
import { BadgeCheck, Hourglass, Undo2 } from "lucide-react";
import { sendForApproval } from "@/app/actions";
import { AutoRefresh, CopyButton, Submit } from "@/components/client";
import { Empty, Qr } from "@/components/ui";
import { clock } from "@/lib/format";
import type { Club, EventDoc, Plan } from "@/lib/types";
import { Letter } from "./letter";

export function PermissionTab({ ev, club, plan, phone }: { ev: EventDoc; club: Club; plan?: Plan; phone: string }) {
  if (!plan) return <Empty title="Pick a plan first">The request names the restaurant and the delivery window, so it needs a plan.</Empty>;
  const a = ev.approval;
  const approveUrl = `${phone}/a/${ev.approvalCode}`;
  const gateUrl = `${phone}/g/${ev.approvalCode}`;
  const amount = ev.order.bill?.toPay ?? plan.estimate.toPay;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      {a.status === "sent" ? <AutoRefresh ms={3000} /> : null}
      <section className="card p-6 sm:p-8">
        <Letter ev={ev} club={club} plan={plan} amount={amount} />
      </section>

      <aside className="space-y-5">
        {a.status === "none" || a.status === "returned" ? (
          <section className="card p-5">
            {a.status === "returned" ? (
              <div className="mb-4 rounded-[14px] bg-[#fde8e2] p-4 text-nonveg">
                <div className="flex items-center gap-2 font-bold">
                  <Undo2 className="size-4" aria-hidden /> Sent back by {club.coordinatorName}
                </div>
                {a.note ? <p className="mt-1.5 text-[15px]">&ldquo;{a.note}&rdquo;</p> : null}
              </div>
            ) : null}
            <h2 className="heading text-xl">Ask for permission</h2>
            <p className="mt-1.5 text-[15px] text-mute">
              On a closed campus the rider is turned away without it. {club.coordinatorName} gets a link, reads this page, and approves with one tap.
            </p>
            <form action={sendForApproval} className="mt-4">
              <input type="hidden" name="eventId" value={ev.id} />
              <Submit className="btn btn-primary w-full">{a.status === "returned" ? "Send again" : `Send to ${club.coordinatorName}`}</Submit>
            </form>
          </section>
        ) : null}

        {a.status === "sent" ? (
          <section className="card p-5">
            <div className="flex items-center gap-2.5 font-bold text-roast">
              <Hourglass className="size-5 text-orange" aria-hidden /> Waiting for {club.coordinatorName}
            </div>
            <p className="mt-1.5 text-sm text-mute">Sent at {clock(a.sentAt!)}. This page updates by itself when they decide.</p>
            <div className="mt-4 flex items-center gap-4 rounded-[16px] bg-oat p-4">
              <Qr value={approveUrl} size={104} className="shrink-0" />
              <div className="min-w-0 text-sm">
                <p className="font-semibold">Coordinator&apos;s link</p>
                <p className="mt-0.5 break-all text-mute">{approveUrl.replace(/^https?:\/\//, "")}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <CopyButton value={approveUrl} />
                  <Link href={`/a/${ev.approvalCode}`} target="_blank" className="btn btn-line btn-sm">
                    Open
                  </Link>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {a.status === "approved" ? (
          <section className="rounded-[18px] bg-leaf p-5 text-[#0b5c35]">
            <div className="flex items-center gap-2.5 text-lg font-bold">
              <BadgeCheck className="size-6" aria-hidden /> Approved by {club.coordinatorName}
            </div>
            <p className="mt-1 text-sm">{a.decidedAt ? `At ${clock(a.decidedAt)}.` : ""} The gate slip is ready for security.</p>
            {a.note ? <p className="mt-2 text-[15px]">&ldquo;{a.note}&rdquo;</p> : null}
            <div className="mt-4 flex items-center gap-4 rounded-[16px] bg-white p-4 text-ink">
              <Qr value={gateUrl} size={104} className="shrink-0" />
              <div className="min-w-0 text-sm">
                <p className="font-semibold">Gate slip</p>
                <p className="mt-0.5 text-mute">Security scans this or opens the link. It shows the rider&apos;s progress once the order is placed.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <CopyButton value={gateUrl} />
                  <Link href={`/g/${ev.approvalCode}`} target="_blank" className="btn btn-line btn-sm">
                    Open
                  </Link>
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
