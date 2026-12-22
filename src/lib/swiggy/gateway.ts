import { db, kvGet, kvSet } from "../db";
import type { Bill, CartLine, Coupon, McpCall, MenuItem, Mode, Product, Restaurant, SupplyLine, TrackState } from "../types";
import { sleep } from "../util";
import { SAMPLE_COUPONS, SAMPLE_PRODUCTS, sampleMenu, sampleRestaurant, sampleRestaurants } from "./fixtures";
import { liveCall, replayCall, type Server } from "./live";

// One doorway to Swiggy. Screens call these functions and never care whether the answer
// came from the live MCP servers, a recording of them, or the built-in sample data.

type Json = Record<string, unknown>;
export interface Ctx {
  eventId?: string;
}

export function mode(): Mode {
  return kvGet<Mode>("swiggy.mode") ?? "sample";
}
export function setMode(m: Mode) {
  kvSet("swiggy.mode", m);
}

function log(c: Omit<McpCall, "id">) {
  db()
    .prepare(`INSERT INTO mcp_log (at, server, tool, summary, ms, mode, ok, event_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(c.at, c.server, c.tool, c.summary, c.ms, c.mode, c.ok ? 1 : 0, c.eventId ?? null);
}

export function mcpLog(after = 0, limit = 80): McpCall[] {
  const rows = db()
    .prepare(`SELECT * FROM mcp_log WHERE id > ? ORDER BY id DESC LIMIT ?`)
    .all(after, limit) as { id: number; at: number; server: string; tool: string; summary: string; ms: number; mode: string; ok: number; event_id: string | null }[];
  return rows
    .map((r) => ({ id: r.id, at: r.at, server: r.server as McpCall["server"], tool: r.tool, summary: r.summary, ms: r.ms, mode: r.mode as Mode, ok: !!r.ok, eventId: r.event_id ?? undefined }))
    .reverse();
}

export function mcpCount(): number {
  return (db().prepare(`SELECT COUNT(*) AS n FROM mcp_log`).get() as { n: number }).n;
}

async function run<T>(o: {
  server: Server;
  tool: string;
  args: Json;
  summary: string;
  ctx?: Ctx;
  sample: () => T | Promise<T>;
  live?: (data: Json) => T;
  forceSample?: boolean;
}): Promise<T> {
  const m = o.forceSample ? "sample" : mode();
  const t0 = Date.now();
  let used: Mode = m;
  let ok = true;
  try {
    if (m === "live" && o.live) return o.live(await liveCall(o.server, o.tool, o.args));
    if (m === "replay" && o.live) {
      const rec = replayCall(o.server, o.tool, o.args);
      if (rec) {
        await sleep(90);
        return o.live(rec);
      }
    }
    used = "sample";
    await sleep(140 + Math.floor(Math.random() * 240));
    return await o.sample();
  } catch (e) {
    ok = false;
    throw e;
  } finally {
    log({ at: Date.now(), server: o.server, tool: o.tool, summary: o.summary, ms: Date.now() - t0, mode: used, ok, eventId: o.ctx?.eventId });
  }
}

const num = (v: unknown, d = 0): number => {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const m = v.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
    return m ? Number(m[0]) : d;
  }
  return d;
};
const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : d);
const arr = (v: unknown): Json[] => (Array.isArray(v) ? (v as Json[]) : []);

// ---------- address ----------

async function addressId(ctx?: Ctx): Promise<string> {
  if (mode() === "sample") return "smp-gate";
  const saved = kvGet<string>("swiggy.addressId");
  if (saved) return saved;
  const id = await run({
    server: "food",
    tool: "get_addresses",
    args: {},
    summary: "Saved delivery addresses",
    ctx,
    sample: () => "smp-gate",
    live: (d) => {
      const list = arr(d.addresses ?? (d.data as Json | undefined)?.addresses ?? d);
      const first = list[0];
      return str(first?.id ?? first?.addressId, "");
    },
  });
  if (id && id !== "smp-gate") kvSet("swiggy.addressId", id);
  return id;
}

// ---------- food ----------

export async function searchRestaurants(query: string, ctx?: Ctx): Promise<Restaurant[]> {
  const addr = await addressId(ctx);
  return run({
    server: "food",
    tool: "search_restaurants",
    args: { query, addressId: addr },
    summary: `"${query}" near campus`,
    ctx,
    sample: () => sampleRestaurants(query),
    live: (d) =>
      arr(d.restaurants)
        .filter((r) => r.id)
        .map((r) => ({
          id: str(r.id),
          name: str(r.name),
          cuisines: Array.isArray(r.cuisines) ? (r.cuisines as string[]) : str(r.cuisines).split(",").map((s) => s.trim()).filter(Boolean),
          rating: num(r.avgRating, 0),
          ratings: str(r.totalRatings) || undefined,
          etaMin: num(r.deliveryTimeMinutes ?? r.deliveryTimeRange, 35),
          distanceKm: num(r.distanceKm, 0),
          costForTwo: num(r.costForTwo, 0),
          pureVeg: r.veg === true,
          area: str(r.areaName),
          image: str(r.imageUrl) || undefined,
          open: !/closed|unavailable/i.test(str(r.availabilityStatus, "open")),
        })),
  });
}

function collectItems(node: unknown, category: string | undefined, out: MenuItem[]) {
  if (Array.isArray(node)) {
    for (const n of node) collectItems(n, category, out);
    return;
  }
  if (!node || typeof node !== "object") return;
  const o = node as Json;
  if (typeof o.name === "string" && (o.price !== undefined || o.isVeg !== undefined) && o.id !== undefined) {
    out.push({
      id: str(o.id),
      name: o.name,
      description: str(o.description) || undefined,
      price: num(o.price, 0),
      isVeg: o.isVeg === true || o.isVeg === 1 || o.isVeg === "1",
      isBestseller: o.isBestseller === true,
      rating: o.rating !== undefined ? num(o.rating, 0) : undefined,
      inStock: o.inStock !== false,
      category,
    });
    return;
  }
  const cat = typeof o.name === "string" ? o.name : typeof o.title === "string" ? o.title : category;
  for (const v of Object.values(o)) if (v && typeof v === "object") collectItems(v, cat, out);
}

export async function menu(restaurantId: string, ctx?: Ctx): Promise<MenuItem[]> {
  const key = `menu.${mode()}.${restaurantId}`;
  const cached = kvGet<MenuItem[]>(key, 30 * 60_000);
  if (cached) return cached;
  const addr = await addressId(ctx);
  const all: MenuItem[] = [];
  const pages = mode() === "sample" ? 1 : 3;
  for (let page = 1; page <= pages; page++) {
    const got = await run({
      server: "food",
      tool: "get_restaurant_menu",
      args: { restaurantId, addressId: addr, page, pageSize: 8 },
      summary: `Menu for ${sampleRestaurant(restaurantId)?.name ?? restaurantId}${page > 1 ? `, page ${page}` : ""}`,
      ctx,
      sample: () => sampleMenu(restaurantId),
      live: (d) => {
        const out: MenuItem[] = [];
        collectItems(d, undefined, out);
        return out;
      },
    });
    const fresh = got.filter((g) => !all.some((a) => a.id === g.id));
    all.push(...fresh);
    if (fresh.length === 0) break;
  }
  // Some responses quote prices in paise; menus do not have a median dish above ₹5,000.
  const prices = all.map((i) => i.price).sort((a, b) => a - b);
  if (prices.length && prices[Math.floor(prices.length / 2)] > 5000) for (const i of all) i.price = Math.round(i.price / 100);
  kvSet(key, all);
  return all;
}

export async function coupons(restaurantId: string, ctx?: Ctx): Promise<Coupon[]> {
  const addr = await addressId(ctx);
  return run({
    server: "food",
    tool: "fetch_food_coupons",
    args: { restaurantId, addressId: addr },
    summary: "Coupons that work with pay-on-delivery",
    ctx,
    sample: () => SAMPLE_COUPONS.map((c) => ({ code: c.code, title: c.title, description: c.description, applicable: !c.never })),
    live: (d) =>
      arr(d.coupon_sections).flatMap((s) =>
        arr(s.coupons).map((c) => ({
          code: str(c.id ?? c.title),
          title: str(c.title),
          description: str(c.subtitle ?? c.description),
          applicable: c.applicable === true,
        })),
      ),
  });
}

interface SampleCart {
  restaurantId: string;
  lines: CartLine[];
  coupon?: string;
}

function sampleBill(cart: SampleCart): Bill {
  const itemTotal = cart.lines.reduce((s, l) => s + l.qty * l.price, 0);
  const units = cart.lines.reduce((s, l) => s + l.qty, 0);
  const delivery = itemTotal === 0 ? 0 : 59 + (itemTotal > 3000 ? 40 : 0);
  const packing = units * 3;
  const taxes = Math.round(itemTotal * 0.05) + packing + (itemTotal ? 10 : 0);
  let discount = 0;
  const c = SAMPLE_COUPONS.find((x) => x.code === cart.coupon && !x.never);
  if (c && itemTotal >= c.min) discount = c.flat || Math.min(c.cap, Math.round((itemTotal * c.pct) / 100));
  return { itemTotal, delivery, taxes, discount, couponCode: discount ? cart.coupon : undefined, toPay: itemTotal + delivery + taxes - discount };
}

function liveCart(d: Json): { lines: CartLine[]; bill: Bill } {
  const inner = ((d.data as Json | undefined) ?? d) as Json;
  const pricing = (inner.pricing ?? {}) as Json;
  const offers = (inner.offers ?? {}) as Json;
  const lines = arr(inner.items).map((i) => ({
    itemId: str(i.menu_item_id),
    name: str(i.name),
    qty: num(i.quantity, 1),
    price: num(i.final_price ?? i.total, 0) / Math.max(1, num(i.quantity, 1)),
    isVeg: i.is_veg === true || i.is_veg === 1 || i.is_veg === "1",
  }));
  const discount = num(offers.coupon_discount, 0);
  return {
    lines,
    bill: {
      itemTotal: num(pricing.item_total, 0),
      delivery: num(pricing.delivery_charge, 0),
      taxes: num(pricing.taxes_and_charges, 0),
      discount,
      couponCode: discount > 0 ? str(offers.coupon_applied) || undefined : undefined,
      toPay: num(pricing.to_pay, 0),
    },
  };
}

/** Puts the whole order in the Swiggy cart, tries the best coupon, and returns Swiggy's own bill. */
export async function pushCart(restaurantId: string, restaurantName: string, lines: CartLine[], ctx?: Ctx): Promise<{ lines: CartLine[]; bill: Bill }> {
  const addr = await addressId(ctx);
  const units = lines.reduce((s, l) => s + l.qty, 0);

  await run({
    server: "food",
    tool: "update_food_cart",
    args: { restaurantId, restaurantName, addressId: addr, cartItems: lines.map((l) => ({ menu_item_id: l.itemId, quantity: l.qty })) },
    summary: `${units} items from ${restaurantName}`,
    ctx,
    sample: () => {
      kvSet("sample.cart", { restaurantId, lines } satisfies SampleCart);
      return true;
    },
    live: () => true,
  });

  const list = await coupons(restaurantId, ctx);
  const usable = list.filter((c) => c.applicable);
  if (usable.length) {
    // Sample mode knows which coupon saves most; live mode tries the first applicable one.
    let pick = usable[0];
    if (mode() === "sample") {
      const cart = kvGet<SampleCart>("sample.cart")!;
      let best = 0;
      for (const c of usable) {
        const d = sampleBill({ ...cart, coupon: c.code }).discount;
        if (d > best) {
          best = d;
          pick = c;
        }
      }
    }
    await run({
      server: "food",
      tool: "apply_food_coupon",
      args: { couponCode: pick.code, addressId: addr },
      summary: `Trying ${pick.code}`,
      ctx,
      sample: () => {
        const cart = kvGet<SampleCart>("sample.cart")!;
        kvSet("sample.cart", { ...cart, coupon: pick.code });
        return true;
      },
      live: () => true,
    }).catch(() => false);
  }

  return run({
    server: "food",
    tool: "get_food_cart",
    args: { addressId: addr, restaurantName },
    summary: "Final bill from Swiggy",
    ctx,
    sample: () => {
      const cart = kvGet<SampleCart>("sample.cart")!;
      return { lines: cart.lines, bill: sampleBill(cart) };
    },
    live: liveCart,
  });
}

export const realOrdersAllowed = () => process.env.ALLOW_REAL_ORDERS === "true";

export async function placeOrder(note: string, ctx?: Ctx): Promise<{ orderId: string; simulated: boolean }> {
  const live = mode() === "live" && realOrdersAllowed();
  const addr = live ? await addressId(ctx) : "smp-gate";
  if (live) {
    await run({
      server: "food",
      tool: "get_payment_options",
      args: { addressId: addr },
      summary: "Ways to pay",
      ctx,
      sample: () => true,
      live: () => true,
    }).catch(() => false);
  }
  return run<{ orderId: string; simulated: boolean }>({
    server: "food",
    tool: "place_food_order",
    args: { addressId: addr, paymentMethod: "COD", noteToRestaurant: note },
    summary: live ? "Real order, pay on delivery" : "Simulated: no real order is sent",
    ctx,
    forceSample: !live,
    sample: () => {
      const orderId = "SMP" + String(Date.now()).slice(-9);
      kvSet(`sample.order.${orderId}`, { placedAt: Date.now() });
      return { orderId, simulated: true };
    },
    live: (d) => ({ orderId: str(d.orderId), simulated: false }),
  });
}

const STEPS: { until: number; title: string; subtitle: string }[] = [
  { until: 10, title: "Order confirmed", subtitle: "The restaurant has your order" },
  { until: 28, title: "Food is being prepared", subtitle: "Packing a bulk order takes a little longer" },
  { until: 48, title: "Picked up", subtitle: "The delivery partner is on the way to campus" },
  { until: 62, title: "At the main gate", subtitle: "Security has the gate slip for this delivery" },
  { until: Infinity, title: "Delivered", subtitle: "Handed over at the venue" },
];

export async function track(orderId: string, simulated: boolean, ctx?: Ctx): Promise<TrackState> {
  return run({
    server: "food",
    tool: "track_food_order",
    args: { orderId },
    summary: `Order ${orderId}`,
    ctx,
    forceSample: simulated,
    sample: () => {
      const o = kvGet<{ placedAt: number }>(`sample.order.${orderId}`);
      const secs = o ? (Date.now() - o.placedAt) / 1000 : 999;
      const step = STEPS.findIndex((s) => secs < s.until);
      const s = STEPS[step];
      return {
        status: step === 4 ? "DELIVERED" : "IN_PROGRESS",
        title: s.title,
        subtitle: s.subtitle,
        progress: Math.min(100, Math.round((secs / 62) * 100)),
        eta: step === 4 ? undefined : `${Math.max(1, Math.ceil((62 - secs) / 2))} min`,
        step,
      };
    },
    live: (d) => {
      const o = arr(d.orders).find((x) => str(x.orderId) === orderId) ?? arr(d.orders)[0];
      if (!o) return { status: "DELIVERED", title: "Delivered", subtitle: str(d.statusMessage, "No active order"), progress: 100, step: 4 };
      const status = str(o.orderStatus);
      const progress = num(o.progressPercentage, 0);
      const delivered = /deliver(ed)?$/i.test(status) || progress >= 100;
      const step = delivered ? 4 : /pick|way|out for/i.test(status + str(o.title)) ? 2 : /prepar|cook/i.test(status + str(o.title)) ? 1 : 0;
      return { status, title: str(o.title), subtitle: str(o.subtitle), progress, eta: str(o.etaText) || undefined, step };
    },
  });
}

// ---------- instamart ----------

export async function searchProducts(query: string, ctx?: Ctx): Promise<Product[]> {
  const addr = await addressId(ctx);
  return run({
    server: "instamart",
    tool: "search_products",
    args: { query, addressId: addr },
    summary: `"${query}"`,
    ctx,
    sample: () => {
      const words = query.toLowerCase().split(/\s+/);
      const score = (k: string) => words.filter((w) => k.includes(w)).length;
      const best = Math.max(...SAMPLE_PRODUCTS.map((p) => score(p.keywords)));
      return SAMPLE_PRODUCTS.filter((p) => best > 0 && score(p.keywords) === best).map(({ keywords: _k, ...p }) => p);
    },
    live: (d) =>
      arr(d.products).flatMap((p) => {
        const v = arr(p.variations)[0];
        if (!v) return [];
        const price = (v.price ?? {}) as Json;
        return [
          {
            id: str(p.productId),
            name: str(p.displayName),
            brand: str(p.brand),
            pack: str(v.quantityDescription),
            price: num(price.offerPrice ?? price.mrp, 0),
            mrp: num(price.mrp, 0),
            inStock: p.inStock !== false && v.isInStockAndAvailable !== false,
          },
        ];
      }),
  });
}

export async function pushSupplies(lines: SupplyLine[], ctx?: Ctx): Promise<Bill> {
  const addr = await addressId(ctx);
  const local = (): Bill => {
    const itemTotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
    const delivery = itemTotal >= 499 ? 0 : 30;
    const taxes = itemTotal ? 9 : 0;
    return { itemTotal, delivery, taxes, discount: 0, toPay: itemTotal + delivery + taxes };
  };
  await run({
    server: "instamart",
    tool: "update_cart",
    args: { selectedAddressId: addr, items: lines.map((l) => ({ productId: l.productId, quantity: l.qty })) },
    summary: `${lines.length} supplies`,
    ctx,
    sample: () => true,
    live: () => true,
  });
  return run({
    server: "instamart",
    tool: "get_cart",
    args: { addressId: addr },
    summary: "Supplies bill",
    ctx,
    sample: local,
    live: (d) => {
      const inner = ((d.data as Json | undefined) ?? d) as Json;
      const p = (inner.pricing ?? inner.bill ?? {}) as Json;
      const toPay = num(p.to_pay ?? p.toPay ?? p.total, 0);
      return toPay ? { itemTotal: num(p.item_total ?? p.itemTotal, toPay), delivery: num(p.delivery_charge, 0), taxes: num(p.taxes_and_charges, 0), discount: 0, toPay } : local();
    },
  });
}
