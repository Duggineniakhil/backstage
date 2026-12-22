"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseBrief } from "@/lib/brief";
import { buildPlans, estimateBill, finalQuantities } from "@/lib/planner";
import * as store from "@/lib/store";
import { mode, placeOrder, pushCart, pushSupplies, realOrdersAllowed, searchProducts, setMode } from "@/lib/swiggy/gateway";
import { liveTools } from "@/lib/swiggy/live";
import { beginLogin, disconnect } from "@/lib/swiggy/oauth";
import type { CartLine, Diet, Mode, SupplyLine } from "@/lib/types";

export interface FormState {
  error?: string;
  ok?: string;
}

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string, d = 0) => {
  const n = parseInt(text(f, k), 10);
  return Number.isFinite(n) ? n : d;
};
const touch = () => revalidatePath("/", "layout");

function must(eventId: string) {
  const ev = store.event(eventId);
  if (!ev) throw new Error("That event no longer exists.");
  return ev;
}

// ---------- plan ----------

export async function planFromBrief(_prev: FormState, f: FormData): Promise<FormState> {
  const brief = text(f, "brief");
  if (brief.length < 12) return { error: "Say a little more: what the event is, when, how many people, and the budget per head." };
  const parsed = await parseBrief(brief);
  if (parsed.headcount < 2 || parsed.headcount > 600) return { error: "Backstage plans for groups of 2 to 600. Check the number of people." };
  const ev = store.createEvent(parsed, brief);
  try {
    store.replacePlans(ev.id, await buildPlans(ev, { eventId: ev.id }));
  } catch (e) {
    return { error: `Could not reach Swiggy to build plans. ${e instanceof Error ? e.message : ""}` };
  }
  redirect(`/studio/e/${ev.id}`);
}

export async function updateEvent(_prev: FormState, f: FormData): Promise<FormState> {
  const ev = must(text(f, "eventId"));
  if (ev.order.status === "placed" || ev.order.status === "delivered") return { error: "The order is already placed, so the plan is locked." };
  const headcount = int(f, "headcount", ev.headcount);
  const jain = Math.max(0, int(f, "jain"));
  const veg = Math.max(0, int(f, "veg"));
  if (headcount < 2) return { error: "An event needs at least 2 people." };
  if (veg + jain > headcount) return { error: `Veg (${veg}) and Jain (${jain}) add up to more than ${headcount} people.` };
  const budget = int(f, "budget", ev.budgetPerHead);
  if (budget < 20) return { error: "A budget under ₹20 a head will not buy a meal." };
  const whenRaw = text(f, "when");
  ev.name = text(f, "name") || ev.name;
  ev.venue = text(f, "venue") || ev.venue;
  ev.headcount = headcount;
  ev.budgetPerHead = budget;
  ev.diet = { veg, jain, nonveg: headcount - veg - jain };
  ev.cuisine = text(f, "cuisine") || undefined;
  if (whenRaw && !Number.isNaN(Date.parse(whenRaw + "+05:30"))) ev.startsAt = new Date(whenRaw + "+05:30").toISOString();
  ev.assumed = [];
  ev.planId = undefined;
  ev.order = { status: "none" };
  store.saveEvent(ev);
  try {
    store.replacePlans(ev.id, await buildPlans(ev, { eventId: ev.id }));
  } catch (e) {
    return { error: `Could not reach Swiggy to rebuild plans. ${e instanceof Error ? e.message : ""}` };
  }
  touch();
  return { ok: "Plans rebuilt" };
}

export async function choosePlan(f: FormData) {
  const ev = must(text(f, "eventId"));
  const p = store.plan(text(f, "planId"));
  if (!p) return;
  ev.planId = p.id;
  ev.sharePerHead = store.shareFor(ev, p);
  ev.rsvpOpen = true;
  ev.order = { status: "none" };
  store.saveEvent(ev);
  redirect(`/studio/e/${ev.id}?tab=guests`);
}

export async function changePlan(f: FormData) {
  const ev = must(text(f, "eventId"));
  if (ev.order.status === "placed" || ev.order.status === "delivered") return;
  ev.planId = undefined;
  ev.order = { status: "none" };
  store.saveEvent(ev);
  redirect(`/studio/e/${ev.id}?tab=plan`);
}

// ---------- sponsor ----------

export async function setSponsor(f: FormData) {
  const ev = must(text(f, "eventId"));
  const cid = text(f, "campaignId");
  ev.sponsorId = cid || undefined;
  ev.sharePerHead = store.shareFor(ev, ev.planId ? store.plan(ev.planId) : undefined);
  store.saveEvent(ev);
  for (const r of store.rsvps(ev.id)) {
    if (!r.paidAt) {
      r.amount = ev.sharePerHead;
      store.saveRsvp(r);
    }
  }
  touch();
}

// ---------- guests ----------

const DEMO_NAMES = "Aditi S.|Rohan K.|Sneha P.|Karthik R.|Meera J.|Arjun V.|Divya N.|Faizan A.|Tanvi D.|Nikhil B.|Pooja M.|Sai Teja|Ananya G.|Rahul T.|Ishita C.|Varun L.|Harini S.|Mohammed I.|Kavya R.|Siddharth J.|Lavanya P.|Abhinav K.|Riya S.|Tejas M.|Nandini V.|Yash A.|Shreya B.|Vikram N.|Aishwarya D.|Pranav H.|Bhavana K.|Omkar S.|Keerthi R.|Dev P.|Sanjana T.|Manish G.|Charan Y.|Priya L.|Ayaan Q.|Swathi N.|Gautam R.|Neha W.|Akhil C.|Jhanvi S.|Rishi M.|Sravya T.|Kabir D.|Mythili R.|Zoya F.|Hemanth B.".split("|");

export async function addDemoGuests(f: FormData) {
  const ev = must(text(f, "eventId"));
  const want = Math.min(60, Math.max(1, int(f, "count", 8)));
  const have = store.rsvps(ev.id);
  const counts: Record<Diet, number> = { veg: 0, nonveg: 0, jain: 0 };
  for (const r of have) counts[r.diet]++;
  for (let k = 0; k < want; k++) {
    // Fill whichever diet group is furthest behind the organizer's own split.
    const diet = (["jain", "veg", "nonveg"] as Diet[]).sort((a, b) => counts[a] / Math.max(1, ev.diet[a]) - counts[b] / Math.max(1, ev.diet[b])).find((d) => ev.diet[d] > 0) ?? "veg";
    counts[diet]++;
    const name = DEMO_NAMES[(have.length + k) % DEMO_NAMES.length];
    store.markPaid(store.newRsvp(ev, name, diet, undefined, true));
  }
  touch();
}

export async function setRsvpOpen(f: FormData) {
  const ev = must(text(f, "eventId"));
  ev.rsvpOpen = text(f, "open") === "1";
  store.saveEvent(ev);
  touch();
}

export async function submitRsvp(_prev: FormState, f: FormData): Promise<FormState> {
  const ev = store.eventByCode("rsvpCode", text(f, "code"));
  if (!ev) return { error: "This invite link is no longer valid." };
  if (!ev.rsvpOpen) return { error: "RSVPs for this event are closed." };
  const name = text(f, "name");
  const diet = text(f, "diet") as Diet;
  if (name.length < 2) return { error: "Enter your name so the organizer knows who you are." };
  if (!["veg", "nonveg", "jain"].includes(diet)) return { error: "Pick what you eat." };
  const r = store.newRsvp(ev, name, diet, text(f, "roll"));
  if (r.amount === 0) store.markPaid(r);
  redirect(`/t/${r.token}`);
}

export async function payShare(f: FormData) {
  const r = store.rsvpByToken(text(f, "token"));
  if (!r) return;
  store.markPaid(r);
  touch();
}

export async function sendFeedback(f: FormData) {
  const r = store.rsvpByToken(text(f, "token"));
  if (!r) return;
  r.feedback = { rating: Math.min(5, Math.max(1, int(f, "rating", 4))), enough: text(f, "enough") === "yes" };
  store.saveRsvp(r);
  touch();
}

// ---------- permission ----------

export async function sendForApproval(f: FormData) {
  const ev = must(text(f, "eventId"));
  ev.approval = { status: "sent", sentAt: Date.now() };
  store.saveEvent(ev);
  touch();
}

export async function decideApproval(f: FormData) {
  const ev = store.eventByCode("approvalCode", text(f, "code"));
  if (!ev) return;
  const yes = text(f, "decision") === "approve";
  ev.approval = { status: yes ? "approved" : "returned", sentAt: ev.approval.sentAt, decidedAt: Date.now(), note: text(f, "note") || undefined };
  store.saveEvent(ev);
  touch();
}

// ---------- order ----------

export async function buildCart(_prev: FormState, f: FormData): Promise<FormState> {
  const ev = must(text(f, "eventId"));
  const p = ev.planId ? store.plan(ev.planId) : undefined;
  if (!p) return { error: "Choose a plan first." };
  const paid = store.paidByDiet(ev.id);
  const anyPaid = paid.veg + paid.nonveg + paid.jain > 0;
  const { lines, orderFor } = finalQuantities(p, ev.diet, anyPaid ? paid : ev.diet, store.clubMemory().noShow);
  if (!lines.length) return { error: "Nobody has paid yet, so there is nothing to order." };
  // The same dish can serve two diet groups (veg mains for non-veg guests at a pure veg kitchen); Swiggy wants one line per dish.
  const cart: CartLine[] = [];
  for (const l of lines) {
    const hit = cart.find((c) => c.itemId === l.itemId);
    if (hit) hit.qty += l.qty;
    else cart.push({ itemId: l.itemId, name: l.name, qty: l.qty, price: l.price, isVeg: l.isVeg });
  }
  try {
    const base = estimateBill(cart);
    const got = await pushCart(p.restaurantId, p.restaurantName, cart, { eventId: ev.id });
    ev.order = {
      status: "carted",
      restaurantId: p.restaurantId,
      restaurantName: p.restaurantName,
      lines: got.lines.length ? got.lines : cart,
      bill: got.bill,
      // The plan's coupon was costed for the full headcount; a much smaller cart usually misses its minimum.
      estimate: Math.max(0, base.toPay - (base.itemTotal >= p.estimate.itemTotal * 0.8 ? p.estimate.discount : 0)),
      orderFor,
      cartedAt: Date.now(),
    };
    store.saveEvent(ev);
  } catch (e) {
    return { error: `Swiggy did not accept the cart. ${e instanceof Error ? e.message : ""}` };
  }
  touch();
  return { ok: "Cart built" };
}

const SUPPLY_QUERIES: [string, (people: number, packSize: number) => number][] = [
  ["paper plates", (n, pack) => Math.ceil((n * 1.1) / pack)],
  ["wooden spoons", (n, pack) => Math.ceil((n * 1.1) / pack)],
  ["paper napkins", (n, pack) => Math.ceil((n * 2) / pack)],
  ["drinking water", (n, pack) => Math.ceil(n / 2 / pack)],
  ["garbage bags", () => 1],
];

export async function buildSupplies(_prev: FormState, f: FormData): Promise<FormState> {
  const ev = must(text(f, "eventId"));
  const people = ev.order.orderFor ?? ev.headcount;
  const lines: SupplyLine[] = [];
  try {
    for (const [q, qty] of SUPPLY_QUERIES) {
      const found = (await searchProducts(q, { eventId: ev.id })).find((p) => p.inStock && p.price > 0);
      if (!found || lines.some((l) => l.productId === found.id)) continue;
      const pack = Number(found.pack.match(/(\d+)/)?.[1] ?? 1);
      lines.push({ productId: found.id, name: found.name, pack: found.pack, qty: Math.max(1, qty(people, pack)), price: found.price });
    }
    const sponsor = store.campaign(ev.sponsorId);
    if (sponsor && sponsor.samplePer > 0) {
      lines.push({ productId: `sample-${sponsor.id}`, name: sponsor.sampleName, pack: "Free sample from " + sponsor.brand, qty: people * sponsor.samplePer, price: 0, sponsored: true });
    }
    if (!lines.length) return { error: "Instamart had none of the usual supplies in stock." };
    const bill = await pushSupplies(lines.filter((l) => !l.sponsored), { eventId: ev.id });
    ev.supplies = { status: "carted", lines, bill };
    store.saveEvent(ev);
  } catch (e) {
    return { error: `Instamart did not accept the cart. ${e instanceof Error ? e.message : ""}` };
  }
  touch();
  return { ok: "Supplies added" };
}

export async function dropSupplies(f: FormData) {
  const ev = must(text(f, "eventId"));
  if (ev.supplies.status !== "placed") ev.supplies = { status: "none", lines: [] };
  store.saveEvent(ev);
  touch();
}

export async function placeFoodOrder(_prev: FormState, f: FormData): Promise<FormState> {
  const ev = must(text(f, "eventId"));
  const bill = ev.order.bill;
  if (ev.order.status !== "carted" || !bill) return { error: "Build the cart first." };
  if (ev.approval.status !== "approved") return { error: "The delivery is not approved yet. Security will turn the rider away without a gate slip." };
  const real = mode() === "live" && realOrdersAllowed();
  if (real && text(f, "confirm") !== String(Math.round(bill.toPay))) {
    return { error: `This places a real order that cannot be cancelled. Type ${Math.round(bill.toPay)} to confirm.` };
  }
  try {
    const placed = await placeOrder(`${ev.name}, ${store.club().name}. Bulk order for a college event. Please label veg, non-veg and Jain boxes.`, { eventId: ev.id });
    ev.order = { ...ev.order, status: "placed", orderId: placed.orderId, placedAt: Date.now(), simulated: placed.simulated };
    store.addLedger(ev.id, "food", `Food order, ${ev.order.restaurantName}`, -bill.toPay);
    const sponsor = store.campaign(ev.sponsorId);
    if (sponsor) {
      const heads = store.rsvps(ev.id).filter((r) => r.paidAt).length || ev.headcount;
      const credit = heads * sponsor.perHead;
      store.addLedger(ev.id, "sponsor", `${sponsor.brand} sponsorship, ₹${sponsor.perHead} × ${heads}`, credit);
      sponsor.spent += credit;
      store.saveCampaign(sponsor);
    }
    const supplyBill = ev.supplies.bill;
    if (ev.supplies.status === "carted" && supplyBill) {
      ev.supplies = { ...ev.supplies, status: "placed", orderId: "IM" + String(Date.now()).slice(-8) };
      store.addLedger(ev.id, "supplies", "Plates, water and supplies, Instamart", -supplyBill.toPay);
    }
    ev.rsvpOpen = false;
    store.saveEvent(ev);
  } catch (e) {
    return { error: `The order did not go through. ${e instanceof Error ? e.message : ""} Check your Swiggy orders before trying again.` };
  }
  touch();
  return { ok: "Order placed" };
}

// ---------- event day and close ----------

export async function toggleCheckIn(f: FormData) {
  const ev = store.eventByCode("checkinCode", text(f, "code"));
  const r = store.rsvpByToken(text(f, "token"));
  if (!ev || !r || r.eventId !== ev.id || !r.paidAt) return;
  r.checkedInAt = r.checkedInAt ? undefined : Date.now();
  store.saveRsvp(r);
  touch();
}

export async function checkInByCode(_prev: FormState, f: FormData): Promise<FormState> {
  const ev = store.eventByCode("checkinCode", text(f, "code"));
  if (!ev) return { error: "This check-in link is not valid." };
  const typed = text(f, "token").toUpperCase();
  const r = store.rsvps(ev.id).find((x) => x.code === typed);
  if (!r) return { error: `No meal token ${typed} for this event.` };
  if (!r.paidAt) return { error: `${r.name} has not paid yet.` };
  if (r.checkedInAt) return { error: `${r.name} already collected their meal.` };
  r.checkedInAt = Date.now();
  store.saveRsvp(r);
  touch();
  return { ok: `${r.name}: ${r.diet === "nonveg" ? "non-veg" : r.diet === "jain" ? "Jain" : "veg"} meal` };
}

export async function demoCheckIns(f: FormData) {
  const ev = must(text(f, "eventId"));
  const paid = store.rsvps(ev.id).filter((r) => r.paidAt && !r.checkedInAt);
  const skip = Math.round(paid.length * 0.08);
  paid.slice(0, paid.length - skip).forEach((r, k) => {
    r.checkedInAt = Date.now() + k;
    if (r.demo) r.feedback = { rating: k % 5 === 0 ? 3 : k % 3 === 0 ? 5 : 4, enough: k % 9 !== 0 };
    store.saveRsvp(r);
  });
  touch();
}

export async function closeEvent(f: FormData) {
  const ev = must(text(f, "eventId"));
  store.archive(ev);
  const again = must(ev.id);
  again.archived!.note = text(f, "note");
  store.saveEvent(again);
  redirect(`/studio/e/${ev.id}?tab=close`);
}

// ---------- settings ----------

export async function saveClub(_prev: FormState, f: FormData): Promise<FormState> {
  const c = store.club();
  for (const k of ["name", "short", "college", "city", "gate", "coordinatorName", "coordinatorTitle", "organizerName", "organizerPhone"] as const) {
    const v = text(f, k);
    if (v) c[k] = v;
  }
  store.saveClub(c);
  touch();
  return { ok: "Saved" };
}

export async function switchMode(f: FormData) {
  const m = text(f, "mode") as Mode;
  if (["sample", "replay", "live"].includes(m)) setMode(m);
  touch();
}

export async function connectSwiggy(_prev: FormState, _f: FormData): Promise<FormState> {
  let url: string;
  try {
    url = await beginLogin();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not start the Swiggy login." };
  }
  redirect(url);
}

export async function disconnectSwiggy() {
  disconnect();
  setMode("sample");
  touch();
}

export async function testSwiggy(_prev: FormState, _f: FormData): Promise<FormState> {
  try {
    const tools = await liveTools("food");
    return { ok: `Connected. Swiggy Food offers ${tools.length} tools to this app.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Swiggy did not answer." };
  }
}

export async function resetEverything() {
  store.resetDemo();
  redirect("/studio");
}
