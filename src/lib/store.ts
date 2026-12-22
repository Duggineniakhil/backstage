import { get, kvGet, kvSet, list, put, remove, removeByParent, wipe } from "./db";
import type { Campaign, Club, Diet, EventDoc, LedgerEntry, ParsedBrief, Plan, Rsvp } from "./types";
import { id, shortCode } from "./util";

// ---------- seed ----------

const DAY = 86_400_000;

function seed() {
  if (kvGet<boolean>("seeded")) return;
  const club: Club = {
    id: "club",
    name: "Codeloop",
    short: "The coding club",
    college: "Northgate Institute of Technology",
    city: "Hyderabad",
    gate: "Gate 1, main entrance",
    coordinatorName: "Dr. S. Lakshmi",
    coordinatorTitle: "Faculty Coordinator, Student Clubs",
    organizerName: "Aarav Reddy",
    organizerPhone: "98765 43210",
    sampleHistory: true,
  };
  put("club", club);

  const past: [string, string, number, number, number, number, number, number, number, string, string, number][] = [
    // name, kind, daysAgo, rsvps, attended, spend, collected, perHeadBudget, rating, restaurant, note, enough
    ["Git and GitHub workshop", "workshop", 101, 38, 33, 4180, 3800, 110, 4.3, "Udupi Sagar Tiffins", "Ran out of filter coffee. Order a tenth more drinks next time.", 0.94],
    ["Freshers' hack night", "tech", 73, 62, 55, 8990, 9300, 150, 4.6, "Nawab's Dum Biryani", "Jumbo packs were quicker to serve than single boxes.", 0.98],
    ["Alumni talk: life after placements", "talk", 38, 45, 41, 3150, 3150, 70, 4.1, "Tea Time & Chaat Co.", "Samosas came 20 minutes early and went cold. Place the order later.", 0.85],
  ];
  for (const [name, kind, ago, rsvps, attended, spend, collected, budget, rating, restaurant, note, enough] of past) {
    const at = Date.now() - ago * DAY;
    const ev: EventDoc = {
      id: id(),
      clubId: "club",
      name,
      kind,
      brief: "",
      startsAt: new Date(at).toISOString(),
      venue: "Seminar Hall 2",
      headcount: rsvps,
      budgetPerHead: budget,
      diet: { veg: Math.round(rsvps / 2), nonveg: rsvps - Math.round(rsvps / 2), jain: 0 },
      parsedBy: "rules",
      assumed: [],
      sharePerHead: Math.round(collected / rsvps),
      rsvpCode: id(6),
      approvalCode: id(8),
      checkinCode: id(6),
      rsvpOpen: false,
      approval: { status: "approved" },
      order: { status: "delivered" },
      supplies: { status: "none", lines: [] },
      closedAt: at + 4 * 3_600_000,
      createdAt: at - 5 * DAY,
      archived: { restaurant, rsvps, attended, spend, collected, rating, enough, note },
    };
    put("event", ev, "club");
  }

  const campaigns: Campaign[] = [
    { id: "fizzo", brand: "Fizzo", product: "Zero Lime soda", tagline: "Zero sugar, all fizz", color: "#0B7A5A", kinds: ["tech", "workshop", "meetup"], minHeadcount: 40, perHead: 20, samplePer: 1, sampleName: "Fizzo Zero Lime 250 ml", budget: 50000, spent: 6400, sample: true },
    { id: "crunchbox", brand: "CrunchBox", product: "Masala snack mix", tagline: "The 4 pm snack", color: "#7A2E8E", kinds: ["fest", "social", "sports"], minHeadcount: 60, perHead: 15, samplePer: 1, sampleName: "CrunchBox Masala Mix 30 g", budget: 80000, spent: 21750, sample: true },
    { id: "pagewise", brand: "Pagewise", product: "Placement prep app", tagline: "Interview prep that fits between classes", color: "#1D4ED8", kinds: ["talk"], minHeadcount: 30, perHead: 25, samplePer: 0, sampleName: "", budget: 40000, spent: 3000, sample: true },
  ];
  for (const c of campaigns) put("campaign", c);
  kvSet("seeded", true);
}

export function resetDemo() {
  wipe();
  seed();
}

// ---------- reads ----------

export function club(): Club {
  seed();
  return get<Club>("club", "club")!;
}
export const saveClub = (c: Club) => put("club", c);

export function events(): EventDoc[] {
  seed();
  return list<EventDoc>("event", "club").sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt));
}
export const event = (eventId: string) => get<EventDoc>("event", eventId);
export const saveEvent = (ev: EventDoc) => put("event", ev, ev.clubId);

export function eventByCode(field: "rsvpCode" | "approvalCode" | "checkinCode", code: string): EventDoc | undefined {
  return events().find((e) => e[field] === code);
}

export const plans = (eventId: string) => list<Plan>("plan", eventId);
export const plan = (planId: string) => get<Plan>("plan", planId);
export function replacePlans(eventId: string, next: Plan[]) {
  removeByParent("plan", eventId);
  for (const p of next) put("plan", { ...p, createdAt: Date.now() + next.indexOf(p) } as Plan, eventId);
}

export const rsvps = (eventId: string) => list<Rsvp>("rsvp", eventId);
export const rsvpByToken = (token: string) => get<Rsvp>("rsvp", token);
export const saveRsvp = (r: Rsvp) => put("rsvp", r, r.eventId);
export const dropRsvp = (token: string) => remove("rsvp", token);

export const ledger = (eventId: string) => list<LedgerEntry>("ledger", eventId).sort((a, b) => a.at - b.at);
export function addLedger(eventId: string, kind: LedgerEntry["kind"], label: string, amount: number) {
  put("ledger", { id: id(), eventId, at: Date.now(), kind, label, amount } satisfies LedgerEntry, eventId);
}

export const campaigns = () => {
  seed();
  return list<Campaign>("campaign");
};
export const campaign = (cid?: string) => (cid ? get<Campaign>("campaign", cid) : undefined);
export const saveCampaign = (c: Campaign) => put("campaign", c);

// ---------- writes ----------

export function createEvent(p: ParsedBrief, brief: string): EventDoc {
  const ev: EventDoc = {
    id: id(8),
    clubId: "club",
    name: p.name,
    kind: p.kind,
    brief,
    startsAt: p.startsAt,
    venue: p.venue,
    headcount: p.headcount,
    budgetPerHead: p.budgetPerHead,
    diet: p.diet,
    cuisine: p.cuisine,
    parsedBy: p.parsedBy,
    assumed: p.assumed,
    sharePerHead: p.budgetPerHead,
    rsvpCode: id(6),
    approvalCode: id(8),
    checkinCode: id(6),
    rsvpOpen: false,
    approval: { status: "none" },
    order: { status: "none" },
    supplies: { status: "none", lines: [] },
    createdAt: Date.now(),
  };
  return saveEvent(ev);
}

export function newRsvp(ev: EventDoc, name: string, diet: Diet, roll?: string, demo = false): Rsvp {
  const r: Rsvp = {
    id: id(14),
    eventId: ev.id,
    name: name.trim().slice(0, 40),
    roll: roll?.trim().slice(0, 20) || undefined,
    diet,
    amount: ev.sharePerHead,
    token: "",
    code: shortCode(4),
    demo,
    createdAt: Date.now(),
  };
  r.token = r.id;
  return saveRsvp(r);
}

export function markPaid(r: Rsvp) {
  if (r.paidAt) return r;
  r.paidAt = Date.now();
  saveRsvp(r);
  if (r.amount > 0) addLedger(r.eventId, "share", `${r.name} paid their share`, r.amount);
  return r;
}

// ---------- derived numbers ----------

export function clubMemory() {
  const done = events().filter((e) => e.archived);
  const rsvpTotal = done.reduce((s, e) => s + e.archived!.rsvps, 0);
  const attended = done.reduce((s, e) => s + e.archived!.attended, 0);
  const spend = done.reduce((s, e) => s + e.archived!.spend, 0);
  return {
    eventsRun: done.length,
    fed: attended,
    spend,
    perHead: attended ? Math.round(spend / attended) : 0,
    showUp: rsvpTotal ? attended / rsvpTotal : 0.9,
    noShow: rsvpTotal ? 1 - attended / rsvpTotal : 0.1,
    hasHistory: done.length > 0,
    notes: done.map((e) => ({ event: e.name, note: e.archived!.note })).filter((n) => n.note),
  };
}

export function paidByDiet(eventId: string): Record<Diet, number> {
  const out: Record<Diet, number> = { veg: 0, nonveg: 0, jain: 0 };
  for (const r of rsvps(eventId)) if (r.paidAt) out[r.diet]++;
  return out;
}

export function money(ev: EventDoc) {
  const rows = ledger(ev.id);
  const sum = (k: LedgerEntry["kind"]) => rows.filter((r) => r.kind === k).reduce((s, r) => s + r.amount, 0);
  const collected = sum("share");
  const sponsor = sum("sponsor");
  const spent = -(sum("food") + sum("supplies"));
  const balance = collected + sponsor - spent;
  return { rows, collected, sponsor, spent, balance, claim: balance < 0 ? -balance : 0, surplus: balance > 0 ? balance : 0 };
}

export function matchCampaign(ev: EventDoc): Campaign | undefined {
  return campaigns().find((c) => c.kinds.includes(ev.kind) && ev.headcount >= c.minHeadcount && c.budget - c.spent >= c.perHead * ev.headcount);
}

/** What each guest pays: the plan's cost per head rounded up to ₹5, less any sponsor money. */
export function shareFor(ev: EventDoc, p: Plan | undefined): number {
  const base = p ? Math.ceil(p.perHead / 5) * 5 : ev.budgetPerHead;
  const off = campaign(ev.sponsorId)?.perHead ?? 0;
  return Math.max(0, base - off);
}

/** Turns a finished event into a line of club history. */
export function archive(ev: EventDoc) {
  const all = rsvps(ev.id).filter((r) => r.paidAt);
  const m = money(ev);
  const fb = all.filter((r) => r.feedback);
  ev.archived = {
    restaurant: ev.order.restaurantName ?? "",
    rsvps: all.length,
    attended: all.filter((r) => r.checkedInAt).length,
    spend: m.spent,
    collected: m.collected + m.sponsor,
    rating: fb.length ? fb.reduce((s, r) => s + r.feedback!.rating, 0) / fb.length : 0,
    enough: fb.length ? fb.filter((r) => r.feedback!.enough).length / fb.length : 1,
    note: "",
  };
  ev.closedAt = Date.now();
  ev.rsvpOpen = false;
  saveEvent(ev);
}
