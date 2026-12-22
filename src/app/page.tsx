/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { BadgeCheck, CircleCheck, Star } from "lucide-react";
import { BriefBox } from "@/components/brief-box";
import { DietMark, Wordmark } from "@/components/ui";

const TOOLS = ["search_restaurants", "get_restaurant_menu", "fetch_food_coupons", "update_food_cart", "apply_food_coupon", "get_food_cart", "place_food_order", "track_food_order", "search_products", "update_cart", "get_cart"];

function Cue({ time, title, children, visual }: { time: string; title: string; children: React.ReactNode; visual: React.ReactNode }) {
  return (
    <li className="grid gap-6 border-t border-[#c9cbd6] py-10 md:grid-cols-[150px_minmax(0,1fr)] lg:grid-cols-[170px_minmax(0,1fr)_minmax(0,420px)] lg:gap-10">
      <p className="heading num text-xl text-ember">{time}</p>
      <div>
        <h3 className="display text-3xl sm:text-[2.4rem]">{title}</h3>
        <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-mute">{children}</p>
      </div>
      <div className="md:col-start-2 lg:col-start-3">{visual}</div>
    </li>
  );
}

function PlanVisual() {
  return (
    <div className="space-y-3">
      <div className="rounded-[18px] bg-white px-4 py-3 text-[15px] shadow-pop">Coding club meetup, Friday 6 pm, 45 people, ₹120 a head, half veg, 3 Jain</div>
      <div className="overflow-hidden rounded-[18px] bg-white shadow-pop">
        <div className="relative h-32">
          <img src="/media/food/biryani.jpg" alt="A wide pan of biryani seen from above" className="size-full object-cover" />
          <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[13px] font-bold">Safest</span>
        </div>
        <div className="p-4">
          <div className="flex items-center justify-between">
            <span className="heading text-xl">Nawab&apos;s Dum Biryani</span>
            <span className="inline-flex items-center gap-1 text-sm font-bold">
              <Star className="size-3.5 fill-orange text-orange" aria-hidden /> 4.4
            </span>
          </div>
          <ul className="num mt-3 space-y-1.5 text-[14px]">
            <li className="flex items-center gap-2">
              <DietMark diet="nonveg" size={13} /> 4 × Chicken Dum Biryani Jumbo Pack
            </li>
            <li className="flex items-center gap-2">
              <DietMark diet="veg" size={13} /> 6 × Veg Dum Biryani Family Pack
            </li>
            <li className="flex items-center gap-2">
              <DietMark diet="jain" size={13} /> 1 × Jain Veg Biryani Family Pack
            </li>
          </ul>
          <div className="mt-3 flex items-end justify-between border-t border-line pt-3">
            <span>
              <span className="heading num text-2xl">₹115</span> <span className="text-sm text-mute">a head, all in</span>
            </span>
            <span className="text-sm font-semibold text-veg">₹5 under budget</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function TokenVisual() {
  return (
    <div className="mx-auto max-w-[320px] rounded-[24px] bg-roast p-4" style={{ ["--pass-bg" as string]: "var(--color-roast)" }}>
      <div className="pass overflow-hidden">
        <div className="bg-orange px-5 pb-4 pt-3 text-white">
          <div className="pass-slot" />
          <p className="mt-3 text-[13px] font-semibold text-white/80">Codeloop meal token</p>
          <p className="display text-2xl">Coding club meetup</p>
        </div>
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <div className="text-[13px] text-mute">Guest</div>
            <div className="heading text-xl">Meera J.</div>
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-oat px-2.5 py-1 text-[13px] font-bold">
              <DietMark diet="jain" size={13} /> Jain meal
            </div>
          </div>
          <div className="display num text-4xl tracking-[0.08em]">K7QP</div>
        </div>
        <div className="pass-tear" />
        <div className="flex items-center justify-between px-5 py-3.5 text-[13px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-veg">
            <CircleCheck className="size-4" aria-hidden /> Paid ₹115
          </span>
          <span className="text-mute">Show this at the counter</span>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between px-2 pb-1 text-white">
        <span className="heading num text-2xl">
          38 <span className="text-white/40">/ 45</span>
        </span>
        <span className="text-sm text-white/60">paid and coming</span>
      </div>
    </div>
  );
}

function BillVisual() {
  return (
    <div className="space-y-3">
      <div className="rounded-[18px] bg-white p-5 shadow-pop">
        <div className="text-sm font-bold text-mute">Bill from Swiggy</div>
        <dl className="num mt-2 space-y-1.5 text-[15px]">
          {[
            ["Item total", "₹4,690"],
            ["Delivery", "₹99"],
            ["Taxes and charges", "₹275"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <div className="flex justify-between font-semibold text-veg">
            <dt>Coupon PARTY10</dt>
            <dd>−₹300</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-lg font-bold">
            <dt>To pay</dt>
            <dd>₹4,764</dd>
          </div>
        </dl>
      </div>
      <div className="rounded-[18px] bg-roast p-5 text-white">
        <div className="flex items-baseline justify-between">
          <span className="heading text-xl">Picked up</span>
          <span className="heading num text-xl">9 min</span>
        </div>
        <div className="mt-4 grid grid-cols-5 gap-1.5">
          {[1, 1, 1, 0, 0].map((on, k) => (
            <span key={k} className={`h-1.5 rounded-full ${on ? "bg-orange" : "bg-white/15"}`} />
          ))}
        </div>
        <p className="mt-3 text-sm text-white/60">Security has the gate slip for this delivery.</p>
      </div>
    </div>
  );
}

function ClaimVisual() {
  return (
    <div className="rounded-[18px] bg-white p-5 shadow-pop">
      <div className="text-sm font-bold text-mute">Statement of accounts and reimbursement claim</div>
      <div className="mt-3 rounded-[14px] border-2 border-ink p-4">
        <div className="text-[13px] font-semibold text-mute">Amount claimed from the college</div>
        <div className="display num text-4xl">₹506</div>
      </div>
      <ul className="num mt-4 space-y-2 text-[15px]">
        {[
          ["Shares from 45 guests", "₹5,175"],
          ["Food order, Nawab's Dum Biryani", "−₹4,764"],
          ["Plates and water, Instamart", "−₹917"],
          ["Meals handed out", "41 of 45"],
          ["Approved by", "Faculty coordinator"],
        ].map(([k, v]) => (
          <li key={k} className="flex justify-between gap-4 border-b border-line pb-2">
            <span>{k}</span>
            <span className="font-semibold">{v}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CHAT: { who?: string; text: string; time: string; note?: string }[] = [
  { who: "Sneha", text: "Poll: veg or non-veg for Friday?", time: "9:02 pm", note: "31 of 60 answered" },
  { who: "Rohit", text: "anything is fine", time: "9:04 pm" },
  { text: "GPay me ₹120 each by tonight please", time: "9:10 pm" },
  { who: "Kiran", text: "will pay by evening", time: "9:31 pm" },
  { who: "Sneha", text: "how much biryani is 45 people??", time: "9:40 pm" },
  { text: "Rider is at Gate 1. Security wants a signed letter.", time: "5:48 pm" },
  { who: "Ananya", text: "Accounts wants the bill and an attendee list for the claim", time: "8:15 pm" },
];

const WHO_COLOR: Record<string, string> = { Sneha: "#c2185b", Rohit: "#00796b", Kiran: "#5d4bb5", Ananya: "#b26a00" };

const STRIP: [string, string][] = [
  ["biryani-pan-top-down", "A pan of biryani"],
  ["pizza-assorted-top-down", "Assorted pizzas"],
  ["masala-dosa-sambar-dark", "Masala dosa with sambar"],
  ["kathi-rolls-tandoori-chicken", "Kathi rolls"],
  ["north-indian-thali-steel", "A North Indian thali"],
  ["samosas-with-chutney", "Samosas with chutney"],
  ["momos-red-chutney", "Momos with red chutney"],
  ["burger-fries-nuggets", "A burger with fries"],
];

/** The organizer's week as it looks today: one group chat doing five jobs. */
function GroupChat() {
  return (
    <div className="overflow-hidden rounded-[24px] border border-line shadow-lift">
      <div className="flex items-center gap-3 bg-[#0b6156] px-4 py-3 text-white">
        <span className="grid size-10 place-items-center rounded-full bg-white/20 text-sm font-bold">CL</span>
        <div>
          <div className="font-bold leading-tight">Codeloop core team</div>
          <div className="text-[13px] text-white/75">Sneha, Rohit, Kiran, Ananya, you</div>
        </div>
      </div>
      <ul className="space-y-2 bg-[#efe9e0] px-3 py-4 sm:px-4">
        {CHAT.map((m, k) => (
          <li key={k} className={`flex ${m.who ? "justify-start" : "justify-end"}`}>
            <div className={`max-w-[82%] rounded-[12px] px-3 py-1.5 text-[15px] shadow-[0_1px_0.5px_rgb(0_0_0/0.13)] ${m.who ? "rounded-tl-[3px] bg-white" : "rounded-tr-[3px] bg-[#d9fdd3]"}`}>
              {m.who ? (
                <div className="text-[13px] font-bold" style={{ color: WHO_COLOR[m.who] }}>
                  {m.who}
                </div>
              ) : null}
              <div className="leading-snug text-[#111b21]">{m.text}</div>
              <div className="num mt-0.5 flex items-center justify-end gap-2 text-[11px] text-[#667781]">
                {m.note ? <span className="font-semibold">{m.note}</span> : null}
                {m.time}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="bg-white">
      {/* ---------- hero ---------- */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-roast text-white">
        <img src="/media/hero.jpg" alt="" className="absolute inset-0 -z-20 size-full object-cover" />
        <video className="absolute inset-0 -z-20 size-full object-cover motion-reduce:hidden" autoPlay muted loop playsInline poster="/media/hero.jpg" aria-hidden>
          <source src="/media/hero.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgb(19_21_29/0.9)_0%,rgb(19_21_29/0.72)_45%,rgb(19_21_29/0.3)_100%)]" />

        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
          <Wordmark light />
          <nav className="flex items-center gap-1 text-[15px] font-semibold" aria-label="Page">
            <a href="#how" className="hidden rounded-full px-3 py-2 hover:bg-white/10 sm:block">
              How it works
            </a>
            <a href="#gate" className="hidden rounded-full px-3 py-2 hover:bg-white/10 md:block">
              Closed campuses
            </a>
            <a href="#swiggy" className="hidden rounded-full px-3 py-2 hover:bg-white/10 md:block">
              For Swiggy
            </a>
            <Link href="/studio" className="btn btn-primary ml-2">
              Open Backstage
            </Link>
          </nav>
        </header>

        <div className="mx-auto my-auto w-full max-w-6xl px-5 py-12">
          <h1 className="rise display max-w-3xl text-balance text-[clamp(2.4rem,5.4vw,4.6rem)]" style={{ animationDelay: "0.1s" }}>
            Order food for your whole college event in one go
          </h1>
          <p className="rise mt-5 max-w-xl text-xl leading-relaxed text-white/85" style={{ animationDelay: "0.3s" }}>
            Backstage picks the restaurant, splits the bill, collects everyone&apos;s share, gets the delivery approved and places one Swiggy order.
          </p>
          <div className="rise mt-9 max-w-2xl" style={{ animationDelay: "0.5s" }}>
            <p className="mb-3 font-semibold text-white">Try it. Type your event in one line:</p>
            <BriefBox tone="hero" />
          </div>
        </div>
      </section>

      {/* ---------- food strip ---------- */}
      <section aria-label="What gets ordered">
        <ul className="quiet-scroll grid snap-x grid-flow-col auto-cols-[40%] overflow-x-auto sm:auto-cols-[25%] lg:auto-cols-fr lg:overflow-visible">
          {STRIP.map(([file, alt]) => (
            <li key={file} className="snap-start">
              <img src={`/media/food/${file}.jpg`} alt={alt} loading="lazy" className="aspect-square w-full object-cover" />
            </li>
          ))}
        </ul>
        <p className="mx-auto max-w-6xl px-5 pt-4 text-[15px] text-mute">
          Biryani for sixty or samosas for a seminar: plans are built from the restaurants that deliver to your gate, with veg, non-veg and Jain counted separately.
        </p>
      </section>

      {/* ---------- the problem ---------- */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-20">
        <div>
          <h2 className="display text-balance text-4xl sm:text-[3.25rem]">Right now, one group chat is doing five jobs</h2>
          <p className="mt-6 max-w-[50ch] text-xl leading-relaxed text-mute">
            Taking the poll, chasing payments, guessing quantities, begging security and filing the claim. Every club has one person who does all of it, usually out of their own wallet first.
          </p>
          <p className="mt-4 max-w-[50ch] text-xl leading-relaxed text-mute">Swiggy is built for one person ordering one meal. Backstage is built for that organizer.</p>
          <img src="/media/photo/students-friends-campus-night.jpg" alt="Four college friends laughing together outside a campus building at night" loading="lazy" className="mt-10 aspect-[16/9] w-full rounded-[24px] object-cover" />
        </div>
        <GroupChat />
      </section>

      {/* ---------- run sheet ---------- */}
      <section id="how" className="bg-oat">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <h2 className="display max-w-3xl text-balance text-4xl sm:text-[3.25rem]">How one Friday meetup runs on Backstage</h2>
          <p className="mt-5 max-w-2xl text-xl text-mute">One line goes in on Monday night. A fed room and a closed ledger come out on Friday.</p>
          <ol className="mt-14">
            <Cue time="Monday, 9:14 pm" title="You type one line" visual={<PlanVisual />}>
              Backstage reads who is coming and what they eat, asks Swiggy which restaurants deliver to your gate, and costs three plans that stay inside your budget. Diet is a hard rule, so the three Jain guests are planned for first, not last.
            </Cue>
            <Cue time="Tuesday to Thursday" title="Everyone pays their own share" visual={<TokenVisual />}>
              One link goes in the WhatsApp group. Guests pick veg, non-veg or Jain, pay, and get a meal token. You watch the count climb instead of matching screenshots to names.
            </Cue>
            <Cue time="Friday, 4:37 pm" title="Backstage tells you when to order" visual={<BillVisual />}>
              It sizes the order from real RSVPs, builds the cart on Swiggy, tries the best coupon and shows Swiggy&apos;s own bill. One order, one delivery, tracked from the kitchen to the gate.
            </Cue>
            <Cue time="Friday, 9:00 pm" title="The accounts are already done" visual={<ClaimVisual />}>
              Meal tokens become the attendance sheet. The bill, the payments and the approval become a reimbursement pack you can print. A note for next year&apos;s committee stays with the club.
            </Cue>
          </ol>
        </div>
      </section>

      {/* ---------- quantities ---------- */}
      <section className="relative isolate overflow-hidden bg-roast text-white">
        <img src="/media/biryani-pot.jpg" alt="" className="absolute inset-0 -z-20 size-full object-cover" />
        <video className="absolute inset-0 -z-20 size-full object-cover motion-reduce:hidden" autoPlay muted loop playsInline poster="/media/biryani-pot.jpg" aria-hidden>
          <source src="/media/biryani-pot.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(19_21_29/0.92)_0%,rgb(19_21_29/0.72)_45%,rgb(19_21_29/0.15)_100%)]" />
        <div className="mx-auto max-w-6xl px-5 py-28 sm:py-36">
          <h2 className="display max-w-2xl text-balance text-4xl sm:text-6xl">Order for the 41 who turn up, not the 45 who said yes</h2>
          <p className="mt-6 max-w-xl text-xl leading-relaxed text-white/85">Backstage remembers how many paid guests skipped your club&apos;s last events and sizes the next order to match. Small groups are never trimmed: three Jain guests get three Jain meals.</p>
          <p className="mt-4 max-w-xl text-xl leading-relaxed text-white/85">That history belongs to the club, so it is still there when this year&apos;s committee graduates.</p>
        </div>
      </section>

      {/* ---------- closed campus ---------- */}
      <section id="gate" className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-28 pt-24 lg:grid-cols-2">
        <div>
          <h2 className="display text-balance text-4xl sm:text-[3.25rem]">Built for campuses where the rider stops at the gate</h2>
          <p className="mt-6 max-w-[50ch] text-xl leading-relaxed text-mute">Most colleges do not let delivery riders in, and many do not let students out. Backstage starts from that rule instead of pretending it away.</p>
          <dl className="mt-8 max-w-[52ch]">
            {[
              ["The coordinator approves from a link", "Vendor, time window, headcount and who is paying, on one page. No app, no login."],
              ["Security gets a gate slip", "One delivery, one window, the organizer's number, and the live delivery status once the order is placed."],
              ["No slip, no order", "Backstage will not place an order for a delivery that has not been approved."],
            ].map(([t, d]) => (
              <div key={t} className="border-t border-line py-4">
                <dt className="text-lg font-bold">{t}</dt>
                <dd className="mt-1 text-[17px] text-mute">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative">
          <img src="/media/photo/campus-building-lawn.jpg" alt="A white college building around a green lawn" loading="lazy" className="aspect-[4/5] w-full rounded-[24px] object-cover sm:aspect-[5/4] lg:aspect-[4/5]" />
          <div className="absolute -bottom-8 left-4 right-4 sm:left-auto sm:right-8 sm:w-[340px]" style={{ ["--pass-bg" as string]: "transparent" }}>
            <div className="pass overflow-hidden">
              <div className="bg-veg px-5 pb-4 pt-3 text-white">
                <div className="pass-slot" />
                <p className="mt-3 text-[13px] font-semibold text-white/85">Gate slip, Gate 1</p>
                <p className="heading flex items-center gap-2 text-2xl">
                  <BadgeCheck className="size-6" aria-hidden /> Allow one delivery
                </p>
                <p className="mt-1 text-[13px] text-white/90">Approved by the faculty coordinator, 4:12 pm</p>
              </div>
              <dl className="divide-y divide-line px-5 text-[15px]">
                {[
                  ["Vendor", "Nawab's Dum Biryani, via Swiggy"],
                  ["Allow between", "5:20 pm and 5:50 pm"],
                  ["Delivery status", "Picked up, about 9 min away"],
                ].map(([k, v]) => (
                  <div key={k} className="py-2.5">
                    <dt className="text-[12px] font-semibold text-mute">{k}</dt>
                    <dd className="font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- for swiggy ---------- */}
      <section id="swiggy" className="bg-orange">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
          <h2 className="display max-w-3xl text-balance text-4xl text-white sm:text-[3.25rem]">What Swiggy gets: fifty meals in one cart, from a customer that never graduates</h2>
          <div className="mt-12 overflow-hidden rounded-[24px] bg-white text-ink">
            <div className="grid md:grid-cols-2">
              {[
                ["Bulk orders it does not see today", "Campus events are fed by caterers and canteens because ordering for fifty on a food app is chaos. Backstage turns each one into a single large Swiggy order."],
                ["Instamart rides along", "Plates, water and napkins are sized to the same headcount and added to the same checkout in one tap."],
                ["Brands pay to be at the table", "A sponsor covers part of every plate to put samples in front of a counted, checked-in room. Students pay less; Swiggy earns from the brand."],
                ["The club is the account", "Students leave after four years. Clubs do not. Club memory keeps every new committee ordering the same way, through the same app."],
              ].map(([t, d], k) => (
                <div key={t} className={`border-line p-7 sm:p-9 ${k % 2 === 0 ? "md:border-r" : ""} ${k < 2 ? "border-b" : k === 2 ? "border-b md:border-b-0" : ""}`}>
                  <h3 className="heading text-2xl">{t}</h3>
                  <p className="mt-2.5 max-w-[44ch] text-[17px] leading-relaxed text-mute">{d}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-line bg-oat p-7 sm:p-9">
              <h3 className="heading text-xl">Runs on Swiggy MCP</h3>
              <p className="mt-1.5 max-w-2xl text-mute">Restaurants, menus, coupons, carts, bills and tracking all come from Swiggy&apos;s Food and Instamart servers. The app shows every call as it happens.</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {TOOLS.map((t) => (
                  <li key={t} className="rounded-md border border-line bg-white px-2.5 py-1 font-mono text-[13px]">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- close ---------- */}
      <section className="relative isolate overflow-hidden">
        <img src="/media/photo/students-celebrating-farewell-group.jpg" alt="A large group of college students cheering together in white shirts" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover object-[50%_30%]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(19_21_29/0.92),rgb(19_21_29/0.4))]" />
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-44 text-white sm:pt-64">
          <h2 className="display max-w-3xl text-5xl sm:text-6xl">Got an event this week?</h2>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/studio" className="btn btn-primary btn-lg">
              Open Backstage
            </Link>
            <Link href="/studio/sponsors" className="btn btn-lg bg-white text-ink hover:bg-oat">
              See how sponsors fit in
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-roast text-white/65">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm">
          <Wordmark light />
          <p className="max-w-xl">A student concept for Swiggy Food for Thought 2.0. Not an official Swiggy product. Photos and video are free stock from Pexels.</p>
        </div>
      </footer>
    </div>
  );
}
