import { kvGet, kvSet } from "./db";
import { llmJson } from "./llm";
import { coupons, menu, searchRestaurants, type Ctx } from "./swiggy/gateway";
import type { Bill, Coupon, Diet, EventDoc, MenuItem, Plan, PlanItem, Restaurant } from "./types";
import { id } from "./util";

// Builds three costed food plans for an event. Rules do the arithmetic; a model is only asked
// (when a key is set) to sort dishes into mains, sides and drinks and guess how many people one feeds.

type Role = PlanItem["role"] | "skip";
interface Cls {
  role: Role;
  serves: number;
  jain: "yes" | "ask" | "no";
}
type Dish = MenuItem & Cls;

const DRINK = /\b(coffee|chai|tea|lassi|buttermilk|lemonade|cola|coke|pepsi|soft drink|juice|shake|water|soda|mojito|cooler|thums up|sprite)\b/i;
const DESSERT = /(meetha|jamun|jalebi|brownie|cake|sundae|kesari|halwa|ice cream|kheer|payasam|pastry|rasmalai|rasgulla|kulfi)/i;
const SIDE = /(raita|salan|fries|breadstick|garlic bread|\bnaan\b|\broti\b|papad|medu vada|spring roll|chicken 65|salad|\bdip\b|wedges|nuggets)/i;

function classifyByRules(i: MenuItem): Cls {
  const text = `${i.name} ${i.description ?? ""}`;
  const cat = i.category ?? "";
  let role: Role = "main";
  if (/drink|beverage/i.test(cat) || DRINK.test(i.name)) role = "drink";
  else if (/dessert|sweet/i.test(cat) || DESSERT.test(i.name)) role = "dessert";
  else if (/side|starter|add.?on|extra|accompaniment/i.test(cat) || SIDE.test(i.name)) role = "side";

  let serves = 1;
  const m = text.match(/serves\s*(\d+)(?:\s*[-–]\s*(\d+))?/i);
  if (m) serves = Number(m[1]);
  else if (/jumbo|bucket|party/i.test(i.name)) serves = 5;
  else if (/family/i.test(i.name)) serves = 4;
  else if (/\blarge\b/i.test(i.name) && /pizza/i.test(text + cat)) serves = 3;
  else if (/\bmedium\b/i.test(i.name) && /pizza/i.test(text + cat)) serves = 2;

  const jain = !i.isVeg ? "no" : /\bjain\b/i.test(text) ? "yes" : "ask";
  return { role, serves: Math.max(1, serves), jain };
}

async function classify(items: MenuItem[]): Promise<Dish[]> {
  const out = new Map<string, Cls>();
  const unknown: MenuItem[] = [];
  for (const i of items) {
    const hit = kvGet<Cls>(`cls.${i.id}`);
    if (hit) out.set(i.id, hit);
    else unknown.push(i);
  }
  if (unknown.length) {
    for (const i of unknown) out.set(i.id, classifyByRules(i));
    // One request for every unseen dish, so a planning run costs a single model call.
    const ai = await llmJson<{ items?: { id: string; role?: string; serves?: number; jain?: string }[] }>(
      `You sort Indian restaurant menu items for a bulk campus order. For each item return: id, role (main, side, drink, dessert or skip), serves (how many adults one unit feeds as that role; integer), jain (yes only if the name or description says Jain or no onion no garlic; no if it contains meat, egg, onion, garlic or root vegetables by name; otherwise ask). Return JSON: {"items":[...]}.`,
      JSON.stringify(unknown.slice(0, 120).map((i) => ({ id: i.id, name: i.name, description: i.description, category: i.category, veg: i.isVeg }))),
    );
    for (const a of ai?.data.items ?? []) {
      const base = out.get(a.id);
      if (!base) continue;
      const role = (["main", "side", "drink", "dessert", "skip"] as const).find((r) => r === a.role) ?? base.role;
      const serves = Number.isFinite(a.serves) && a.serves! >= 1 && a.serves! <= 20 ? Math.round(a.serves!) : base.serves;
      const jain = base.jain === "no" ? "no" : a.jain === "yes" || a.jain === "no" ? a.jain : base.jain;
      out.set(a.id, { role, serves, jain });
    }
    for (const i of unknown) kvSet(`cls.${i.id}`, out.get(i.id));
  }
  return items.map((i) => ({ ...i, ...out.get(i.id)! }));
}

// ---------- money ----------

/** Reads the saving out of a coupon's wording, e.g. "10% off up to ₹300" on "orders above ₹2,500". */
export function couponSaving(c: Coupon, itemTotal: number): number {
  if (!c.applicable) return 0;
  const text = `${c.title} ${c.description}`.replace(/,/g, "");
  const min = Number(text.match(/(?:above|over|min(?:imum)?(?: order)?(?: of)?)\s*₹?\s*(\d+)/i)?.[1] ?? 0);
  if (itemTotal < min) return 0;
  const pct = text.match(/(\d+)\s*%/);
  const cap = Number(text.match(/up ?to\s*₹?\s*(\d+)/i)?.[1] ?? Infinity);
  if (pct) return Math.round(Math.min(cap, (itemTotal * Number(pct[1])) / 100));
  const flat = text.match(/(?:flat\s*)?₹\s*(\d+)\s*off/i);
  return flat ? Number(flat[1]) : 0;
}

export function estimateBill(items: { price: number; qty: number }[], offers: Coupon[] = []): Bill {
  const itemTotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const units = items.reduce((s, i) => s + i.qty, 0);
  const delivery = itemTotal ? 60 + (itemTotal > 3000 ? 40 : 0) : 0;
  const taxes = Math.round(itemTotal * 0.05) + units * 2;
  let discount = 0;
  let couponCode: string | undefined;
  for (const c of offers) {
    const s = couponSaving(c, itemTotal);
    if (s > discount) {
      discount = s;
      couponCode = c.code;
    }
  }
  return { itemTotal, delivery, taxes, discount, couponCode, toPay: itemTotal + delivery + taxes - discount };
}

// ---------- composing one plan ----------

type Strategy = "safe" | "value" | "crowd";

const LABEL: Record<Strategy, Plan["label"]> = { safe: "Safest", value: "Most food for the money", crowd: "Crowd favourite" };

function compose(r: Restaurant, dishes: Dish[], ev: EventDoc, s: Strategy, offers: Coupon[]): Plan | undefined {
  const budget = ev.budgetPerHead;
  const total = ev.headcount * budget;
  const pp = (d: Dish) => d.price / d.serves;
  const ok = dishes.filter((d) => d.inStock && d.price > 0 && d.role !== "skip");
  const mains = ok.filter((d) => d.role === "main");
  const warnings: string[] = [];
  const items: PlanItem[] = [];

  const score = (d: Dish) => {
    const rating = d.rating ?? r.rating;
    if (s === "safe") return rating * 2 + (d.isBestseller ? 0.5 : 0) - pp(d) / budget;
    if (s === "value") return (rating >= 3.9 ? 2 : 0) - (pp(d) / budget) * 3;
    return (d.isBestseller ? 3 : 0) + rating - (pp(d) / budget) * 0.5;
  };
  const cap = s === "value" ? 0.7 : 0.9;

  const groups: [Diet, number][] = (
    [
      ["nonveg", ev.diet.nonveg],
      ["veg", ev.diet.veg],
      ["jain", ev.diet.jain],
    ] as [Diet, number][]
  ).filter(([, n]) => n > 0);

  for (const [diet, n] of groups) {
    let pool: Dish[];
    if (diet === "nonveg") {
      pool = mains.filter((d) => !d.isVeg);
      if (!pool.length) {
        pool = mains.filter((d) => d.isVeg);
        warnings.push(`Pure veg kitchen: the ${n} non-veg guests get a veg meal.`);
      }
    } else if (diet === "veg") {
      pool = mains.filter((d) => d.isVeg && d.jain !== "yes");
      if (!pool.length) pool = mains.filter((d) => d.isVeg);
    } else {
      pool = mains.filter((d) => d.jain === "yes");
      if (!pool.length) {
        pool = mains.filter((d) => d.isVeg);
        warnings.push(`Nothing on this menu is marked Jain. Ask the restaurant for no onion and no garlic for ${n} ${n === 1 ? "meal" : "meals"} before you order.`);
      }
    }
    // Small groups (the Jain table) may cost more per head; the event budget is checked on the total.
    const fits = pool.filter((d) => pp(d) <= budget * (n <= 6 ? 1.6 : cap));
    const ranked = (fits.length ? fits : pool).sort((a, b) => score(b) - score(a));
    if (!ranked.length) return undefined;
    const picks = s === "crowd" && n >= 12 && ranked.length > 1 && ranked[1].serves === 1 && ranked[0].serves === 1 ? ranked.slice(0, 2) : ranked.slice(0, 1);
    const split = picks.length === 2 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n];
    picks.forEach((d, k) =>
      items.push({
        itemId: d.id,
        name: d.name,
        price: d.price,
        isVeg: d.isVeg,
        role: "main",
        serves: d.serves,
        qty: Math.ceil(split[k] / d.serves),
        for: diet,
        people: split[k],
        jain: diet === "jain" ? (d.jain === "yes" ? "yes" : "ask") : undefined,
        bestseller: d.isBestseller,
        rating: d.rating,
      }),
    );
  }

  if (estimateBill(items, offers).toPay > total) return undefined;

  const extras: PlanItem["role"][] = s === "safe" ? ["drink"] : s === "value" ? ["side", "drink", "dessert"] : ["dessert", "drink"];
  for (const role of extras) {
    const pool = ok
      .filter((d) => d.role === role && d.isVeg)
      .sort((a, b) => (s === "value" ? pp(a) - pp(b) : (b.isBestseller ? 1 : 0) + (b.rating ?? 0) - ((a.isBestseller ? 1 : 0) + (a.rating ?? 0))));
    for (const d of pool) {
      const line: PlanItem = {
        itemId: d.id,
        name: d.name,
        price: d.price,
        isVeg: true,
        role,
        serves: d.serves,
        qty: Math.ceil(ev.headcount / d.serves),
        for: "all",
        people: ev.headcount,
        bestseller: d.isBestseller,
        rating: d.rating,
      };
      if (estimateBill([...items, line], offers).toPay <= total * 0.97) {
        items.push(line);
        break;
      }
    }
  }

  const estimate = estimateBill(items, offers);
  const coupon = offers.find((o) => o.code === estimate.couponCode);
  return {
    id: id(),
    eventId: ev.id,
    label: LABEL[s],
    why: "",
    restaurantId: r.id,
    restaurantName: r.name,
    restaurantArea: r.area,
    cuisines: r.cuisines,
    rating: r.rating,
    etaMin: r.etaMin,
    image: r.image,
    items,
    estimate,
    perHead: Math.ceil(estimate.toPay / ev.headcount),
    couponNote: coupon ? `${coupon.code}: ${coupon.title}` : undefined,
    warnings,
  };
}

function explain(p: Plan, ev: EventDoc): string {
  const spare = ev.budgetPerHead - p.perHead;
  const extras = p.items.filter((i) => i.role !== "main").map((i) => i.role);
  if (p.label === "Safest")
    return `Best-rated kitchen that fits your budget (${p.rating.toFixed(1)} stars)${spare >= 5 ? `, with ₹${spare} a head left over for late RSVPs` : ""}.`;
  if (p.label === "Most food for the money") {
    const parts = ["a main", ...extras.map((e) => (e === "dessert" ? "a dessert" : `a ${e}`))];
    return `Everyone gets ${parts.length > 1 ? parts.slice(0, -1).join(", ") + " and " + parts.at(-1) : parts[0]} for ₹${p.perHead} a head.`;
  }
  const best = [...new Set(p.items.filter((i) => i.bestseller).map((i) => i.name))];
  return best.length ? `Built from what people already order here most: ${best.slice(0, 2).join(" and ")}.` : `The dishes this kitchen is rated highest for.`;
}

// ---------- the whole run ----------

function queriesFor(ev: EventDoc): string[] {
  const b = ev.budgetPerHead;
  const base = b < 80 ? ["snacks", "sandwich", "rolls", "chai"] : b < 140 ? ["biryani", "meals", "snacks", "pizza"] : ["biryani", "thali", "pizza", "rolls"];
  const q = ev.cuisine ? [ev.cuisine, ...base.filter((b) => b !== ev.cuisine)] : base;
  return q.slice(0, 4);
}

export async function buildPlans(ev: EventDoc, ctx: Ctx): Promise<Plan[]> {
  const found = new Map<string, Restaurant & { hint: boolean }>();
  for (const q of queriesFor(ev)) {
    const list = await searchRestaurants(q, ctx);
    for (const r of list) if (r.open && !found.has(r.id)) found.set(r.id, { ...r, hint: !!ev.cuisine && q === ev.cuisine });
  }
  const shortlist = [...found.values()]
    .filter((r) => r.etaMin <= 50)
    .sort((a, b) => (b.hint ? 1 : 0) + b.rating - ((a.hint ? 1 : 0) + a.rating))
    .slice(0, 6);

  const menus = await Promise.all(shortlist.map((r) => menu(r.id, ctx)));
  // Coupons change which restaurants fit the budget, so they are read before any plan is costed.
  const offers = await Promise.all(shortlist.map((r) => coupons(r.id, ctx).catch(() => [] as Coupon[])));
  const dishes = await classify(menus.flat());
  const byRestaurant = shortlist.map((r, k) => ({ r, offers: offers[k], dishes: dishes.filter((d) => menus[k].some((m) => m.id === d.id)) }));

  const candidates = (s: Strategy) => byRestaurant.map(({ r, dishes, offers }) => ({ r, plan: compose(r, dishes, ev, s, offers) })).filter((c): c is { r: (typeof shortlist)[number]; plan: Plan } => !!c.plan);
  const clean = (p: Plan) => (p.warnings.length ? 0 : 1);
  const used = new Set<string>();
  const take = (list: { r: (typeof shortlist)[number]; plan: Plan }[], rank: (c: { r: (typeof shortlist)[number]; plan: Plan }) => number) => {
    const fresh = list.filter((c) => !used.has(c.r.id));
    const best = (fresh.length ? fresh : list).sort((a, b) => rank(b) - rank(a))[0];
    if (best) used.add(best.r.id);
    return best?.plan;
  };

  // The fullest plate is picked first, so the label means what it says; then the best-rated kitchen; then the bestsellers.
  const value = take(candidates("value"), (c) => clean(c.plan) * 10 + c.plan.items.filter((i) => i.role !== "main").length * 2 - c.plan.perHead / ev.budgetPerHead);
  const safe = take(candidates("safe"), (c) => clean(c.plan) * 10 + c.r.rating * 2 - c.r.etaMin / 60);
  const crowd = take(candidates("crowd"), (c) => clean(c.plan) * 10 + (c.r.hint ? 5 : 0) + c.plan.items.filter((i) => i.bestseller).length + c.r.rating);

  const plans = [safe, value, crowd].filter((p): p is Plan => !!p);
  for (const p of plans) p.why = explain(p, ev);
  return plans;
}

// ---------- final quantities, once RSVPs close ----------

export interface FinalLine extends PlanItem {
  planQty: number;
  expected: number;
}

/**
 * People who pay still skip events. Order for the number likely to turn up, plus a small cushion,
 * but never short a small group (three Jain guests get three Jain meals).
 */
export function expectedTurnout(n: number, noShow: number): number {
  if (n <= 5) return n;
  return Math.min(n, Math.ceil(n * (1 - noShow)) + Math.ceil(n * 0.04));
}

export function finalQuantities(plan: Plan, briefDiet: Record<Diet, number>, paid: Record<Diet, number>, noShow: number): { lines: FinalLine[]; orderFor: number; paid: number } {
  const exp: Record<Diet, number> = {
    veg: expectedTurnout(paid.veg, noShow),
    nonveg: expectedTurnout(paid.nonveg, noShow),
    jain: expectedTurnout(paid.jain, noShow),
  };
  const all = exp.veg + exp.nonveg + exp.jain;
  const lines = plan.items.map((i) => {
    const expected = i.for === "all" ? all : Math.round(exp[i.for] * (briefDiet[i.for] ? i.people / briefDiet[i.for] : 1));
    return { ...i, planQty: i.qty, expected, qty: expected > 0 ? Math.ceil(expected / i.serves) : 0 };
  });
  return { lines: lines.filter((l) => l.qty > 0), orderFor: all, paid: paid.veg + paid.nonveg + paid.jain };
}
