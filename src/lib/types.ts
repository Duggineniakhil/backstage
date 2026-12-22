export type Diet = "veg" | "nonveg" | "jain";
export type Mode = "sample" | "replay" | "live";

export interface Club {
  id: string;
  name: string;
  short: string;
  college: string;
  city: string;
  gate: string;
  coordinatorName: string;
  coordinatorTitle: string;
  organizerName: string;
  organizerPhone: string;
  sampleHistory: boolean;
}

export interface DietCounts {
  veg: number;
  nonveg: number;
  jain: number;
}

export interface ParsedBrief {
  name: string;
  kind: string;
  headcount: number;
  budgetPerHead: number;
  startsAt: string; // ISO
  venue: string;
  diet: DietCounts;
  cuisine?: string;
  parsedBy: "gemini" | "groq" | "rules";
  assumed: string[]; // which fields were guessed
}

export interface Approval {
  status: "none" | "sent" | "approved" | "returned";
  sentAt?: number;
  decidedAt?: number;
  note?: string;
}

export interface BillLine {
  label: string;
  amount: number;
}

export interface Bill {
  itemTotal: number;
  delivery: number;
  taxes: number;
  discount: number;
  couponCode?: string;
  toPay: number;
}

export interface CartLine {
  itemId: string;
  name: string;
  qty: number;
  price: number;
  isVeg: boolean;
}

export interface OrderState {
  status: "none" | "carted" | "placed" | "delivered";
  restaurantId?: string;
  restaurantName?: string;
  lines?: CartLine[];
  bill?: Bill;
  estimate?: number;
  orderId?: string;
  placedAt?: number;
  simulated?: boolean;
  orderFor?: number;
  cartedAt?: number;
}

export interface SupplyLine {
  productId: string;
  name: string;
  pack: string;
  qty: number;
  price: number;
  sponsored?: boolean;
}

export interface SuppliesState {
  status: "none" | "carted" | "placed";
  lines: SupplyLine[];
  bill?: Bill;
  orderId?: string;
}

export interface EventDoc {
  id: string;
  clubId: string;
  name: string;
  kind: string;
  brief: string;
  startsAt: string;
  venue: string;
  headcount: number;
  budgetPerHead: number;
  diet: DietCounts;
  cuisine?: string;
  parsedBy: ParsedBrief["parsedBy"];
  assumed: string[];
  planId?: string;
  sharePerHead: number;
  rsvpCode: string;
  approvalCode: string;
  checkinCode: string;
  rsvpOpen: boolean;
  approval: Approval;
  order: OrderState;
  supplies: SuppliesState;
  sponsorId?: string;
  closedAt?: number;
  createdAt: number;
  // Present only on seeded past events, so club memory has history to show.
  archived?: {
    restaurant: string;
    rsvps: number;
    attended: number;
    spend: number;
    collected: number;
    rating: number;
    enough: number; // share of people who said there was enough food
    note: string;
  };
}

export interface PlanItem {
  itemId: string;
  name: string;
  price: number;
  isVeg: boolean;
  role: "main" | "side" | "drink" | "dessert";
  serves: number;
  qty: number;
  for: Diet | "all";
  people: number;
  jain?: "yes" | "ask";
  bestseller?: boolean;
  rating?: number;
}

export interface Plan {
  id: string;
  eventId: string;
  label: "Safest" | "Most food for the money" | "Crowd favourite";
  why: string;
  restaurantId: string;
  restaurantName: string;
  restaurantArea: string;
  cuisines: string[];
  rating: number;
  etaMin: number;
  image?: string;
  items: PlanItem[];
  estimate: Bill;
  perHead: number;
  couponNote?: string;
  warnings: string[];
}

export interface Rsvp {
  id: string;
  eventId: string;
  name: string;
  roll?: string;
  diet: Diet;
  amount: number;
  paidAt?: number;
  token: string;
  code: string;
  checkedInAt?: number;
  demo?: boolean;
  feedback?: { rating: number; enough: boolean };
  createdAt: number;
}

export interface LedgerEntry {
  id: string;
  eventId: string;
  at: number;
  kind: "share" | "sponsor" | "food" | "supplies" | "club";
  label: string;
  amount: number; // positive = money in, negative = money out
}

export interface Campaign {
  id: string;
  brand: string;
  product: string;
  tagline: string;
  color: string;
  kinds: string[]; // event kinds it wants
  minHeadcount: number;
  perHead: number;
  samplePer: number; // samples per attendee
  sampleName: string;
  budget: number;
  spent: number;
  sample: boolean;
}

export interface McpCall {
  id: number;
  at: number;
  server: "food" | "instamart" | "dineout";
  tool: string;
  summary: string;
  ms: number;
  mode: Mode;
  ok: boolean;
  eventId?: string;
}

// --- Swiggy data, normalised ---

export interface Restaurant {
  id: string;
  name: string;
  cuisines: string[];
  rating: number;
  ratings?: string;
  etaMin: number;
  distanceKm: number;
  costForTwo: number;
  pureVeg: boolean;
  area: string;
  image?: string;
  open: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  isVeg: boolean;
  isBestseller?: boolean;
  rating?: number;
  inStock: boolean;
  category?: string;
}

export interface Coupon {
  code: string;
  title: string;
  description: string;
  applicable: boolean;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  pack: string;
  price: number;
  mrp: number;
  inStock: boolean;
}

export interface TrackState {
  status: string;
  title: string;
  subtitle: string;
  progress: number; // 0..100
  eta?: string;
  step: number; // 0 placed, 1 preparing, 2 picked up, 3 at the gate, 4 delivered
}
