import { llmJson } from "./llm";
import type { DietCounts, ParsedBrief } from "./types";

// Turns "Coding club meetup, Friday 6 pm, 45 people, ₹120 a head, half veg, 3 Jain" into numbers.
// A free model does it when a key is set; otherwise these rules do, and they are good enough for a typed brief.

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const IST_OFFSET_MIN = 330;

const KINDS: [RegExp, string][] = [
  [/hackathon|code|coding|tech|dev|robot|ai\b|ml\b/i, "tech"],
  [/workshop|bootcamp|training|session/i, "workshop"],
  [/talk|seminar|guest lecture|speaker|panel/i, "talk"],
  [/fest|cultural|concert|dj|night/i, "fest"],
  [/farewell|fresher|welcome|orientation|induction/i, "social"],
  [/sports|match|tournament|cricket|football/i, "sports"],
];

const CUISINES = ["biryani", "pizza", "south indian", "dosa", "north indian", "thali", "rolls", "burgers", "burger", "chinese", "momos", "snacks", "chai", "samosa", "sandwich"];

function nextDate(text: string, now: Date): { date: Date; assumed: boolean } {
  // Work in IST so "Friday 6 pm" means 6 pm in India whatever the server's clock zone is.
  const ist = new Date(now.getTime() + IST_OFFSET_MIN * 60_000);
  const lower = text.toLowerCase();
  let assumedDay = false;
  let dayOffset = 2;
  const dIdx = DAYS.findIndex((d) => lower.includes(d) || new RegExp(`\\b${d.slice(0, 3)}\\b`).test(lower));
  const dm = lower.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);
  if (/\btoday\b|tonight/.test(lower)) dayOffset = 0;
  else if (/\btomorrow\b/.test(lower)) dayOffset = 1;
  else if (dIdx >= 0) {
    dayOffset = (dIdx - ist.getUTCDay() + 7) % 7;
    if (dayOffset === 0) dayOffset = 7;
  } else if (!dm) assumedDay = true;

  let hour = 18;
  let minute = 0;
  let assumedTime = true;
  const tm = lower.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b/);
  if (tm) {
    hour = Number(tm[1]) % 12;
    if (tm[3] === "pm") hour += 12;
    minute = tm[2] ? Number(tm[2]) : 0;
    assumedTime = false;
  } else if (/lunch/.test(lower)) {
    hour = 13;
    assumedTime = false;
  } else if (/breakfast|morning/.test(lower)) {
    hour = 9;
    assumedTime = false;
  } else if (/dinner|night/.test(lower)) {
    hour = 20;
    assumedTime = false;
  }

  const target = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + dayOffset, hour, minute));
  if (dm) {
    const month = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(dm[2]);
    target.setUTCMonth(month, Number(dm[1]));
    if (target.getTime() < ist.getTime()) target.setUTCFullYear(target.getUTCFullYear() + 1);
  }
  return { date: new Date(target.getTime() - IST_OFFSET_MIN * 60_000), assumed: assumedDay || assumedTime };
}

function splitDiet(text: string, headcount: number): { diet: DietCounts; assumed: boolean } {
  const lower = text.toLowerCase();
  let jain = Number(lower.match(/(\d+)\s*jain/)?.[1] ?? 0);
  jain = Math.min(jain, headcount);
  const rest = headcount - jain;
  let veg: number | undefined;
  let assumed = false;

  const nv = lower.match(/(\d+)\s*(?:non[- ]?veg|nv\b)/);
  const v = lower.replace(/non[- ]?veg/g, "").match(/(\d+)\s*(%|percent)?\s*veg/);
  if (/all veg|pure veg|only veg|fully veg|everyone veg/.test(lower)) veg = rest;
  else if (/half veg|half are veg|50[- ]?50/.test(lower)) veg = Math.round(rest / 2);
  else if (/mostly veg/.test(lower)) veg = Math.round(rest * 0.75);
  else if (/mostly non[- ]?veg/.test(lower)) veg = Math.round(rest * 0.25);
  else if (v) veg = v[2] ? Math.round((rest * Number(v[1])) / 100) : Math.min(rest, Number(v[1]));
  else if (nv) veg = Math.max(0, rest - Number(nv[1]));
  else {
    veg = Math.round(rest / 2);
    assumed = true;
  }
  return { diet: { veg, nonveg: rest - veg, jain }, assumed };
}

function title(text: string): string {
  const first = text.split(/[,.;\n]/)[0].trim();
  const cleaned = first.replace(/\b(for|on|this|next|at)\b.*$/i, "").trim() || first;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1, 60);
}

export function parseWithRules(text: string, now = new Date()): ParsedBrief {
  const assumed: string[] = [];
  const lower = text.toLowerCase();

  const hc = lower.match(/(\d{1,4})\s*(?:people|ppl|students|members|attendees|heads|folks|pax|guests|participants|of us)/) ?? lower.match(/\bfor\s+(\d{1,4})\b/);
  const headcount = hc ? Number(hc[1]) : 40;
  if (!hc) assumed.push("headcount");

  const money = text.replace(/,/g, "");
  const per = money.match(/(?:₹|rs\.?|inr)?\s*(\d{2,4})\s*(?:\/-)?\s*(?:(?:a|per|\/)\s*(?:head|person|pax|student|plate|guest)|each\b|pp\b)/i);
  const total = money.match(/(?:budget|total)[^\d₹]{0,12}(?:₹|rs\.?|inr)?\s*(\d{3,6})/i) ?? money.match(/(?:₹|rs\.?)\s*(\d{4,6})\b/i);
  let budgetPerHead = 120;
  if (per && Number(per[1]) >= 20) budgetPerHead = Number(per[1]);
  else if (total) budgetPerHead = Math.floor(Number(total[1]) / headcount);
  else assumed.push("budget");

  const { date, assumed: dateAssumed } = nextDate(text, now);
  if (dateAssumed) assumed.push("time");

  const { diet, assumed: dietAssumed } = splitDiet(text, headcount);
  if (dietAssumed) assumed.push("diet");

  const kind = KINDS.find(([re]) => re.test(text))?.[1] ?? "meetup";
  const cuisine = CUISINES.find((c) => lower.includes(c));
  const venueMatch = text.match(/\b(?:in|at)\s+((?:the\s+)?(?:[A-Z][\w-]*\s?){1,4}(?:hall|lab|room|block|auditorium|lawn|ground|canteen|centre|center)?)/);
  const venue = venueMatch && !/^\d/.test(venueMatch[1]) && !/pm|am/i.test(venueMatch[1]) ? venueMatch[1].trim() : "";
  if (!venue) assumed.push("venue");

  return {
    name: title(text),
    kind,
    headcount,
    budgetPerHead,
    startsAt: date.toISOString(),
    venue: venue || "Seminar Hall",
    diet,
    cuisine,
    parsedBy: "rules",
    assumed,
  };
}

const SYSTEM = `You read a one-line brief written by an Indian college student who is organising a campus event and needs food ordered.
Return ONLY a JSON object with these keys:
name (short event title), kind (one of: tech, workshop, talk, fest, social, sports, meetup),
headcount (integer), budgetPerHead (integer rupees; if only a total budget is given, divide by headcount),
startsAt (ISO 8601 with +05:30 offset; resolve weekdays to the next such day after "now"),
venue (string, empty if not stated), veg (integer), nonveg (integer), jain (integer; Jain guests are counted separately from veg),
cuisine (a cuisine or dish the writer asked for, or empty),
assumed (array of the keys you had to guess because the brief did not say).
veg + nonveg + jain must equal headcount.`;

export async function parseBrief(text: string): Promise<ParsedBrief> {
  const rules = parseWithRules(text);
  const ai = await llmJson<{
    name?: string;
    kind?: string;
    headcount?: number;
    budgetPerHead?: number;
    startsAt?: string;
    venue?: string;
    veg?: number;
    nonveg?: number;
    jain?: number;
    cuisine?: string;
    assumed?: string[];
  }>(SYSTEM, `now: ${new Date().toISOString()}\nbrief: ${text}`);
  if (!ai) return rules;
  const d = ai.data;
  const headcount = Number.isFinite(d.headcount) && d.headcount! > 0 ? Math.round(d.headcount!) : rules.headcount;
  const jain = Math.max(0, Math.min(headcount, Math.round(d.jain ?? rules.diet.jain)));
  let veg = Math.max(0, Math.round(d.veg ?? rules.diet.veg));
  if (veg + jain > headcount) veg = headcount - jain;
  const starts = d.startsAt && !Number.isNaN(Date.parse(d.startsAt)) ? new Date(d.startsAt).toISOString() : rules.startsAt;
  return {
    name: (d.name || rules.name).slice(0, 60),
    kind: d.kind || rules.kind,
    headcount,
    budgetPerHead: d.budgetPerHead && d.budgetPerHead > 0 ? Math.round(d.budgetPerHead) : rules.budgetPerHead,
    startsAt: starts,
    venue: d.venue || rules.venue,
    diet: { veg, nonveg: headcount - veg - jain, jain },
    cuisine: d.cuisine || rules.cuisine,
    parsedBy: ai.by,
    assumed: Array.isArray(d.assumed) ? d.assumed.map(String) : rules.assumed,
  };
}
