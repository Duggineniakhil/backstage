import { kvGet, kvSet } from "./db";

// Free-tier models only: Gemini first, Groq second. If neither key is set, or both fail,
// callers fall back to plain rules. Nothing personal is ever sent: only the event brief and dish names.

export type Provider = "gemini" | "groq";

export function llmStatus() {
  return {
    gemini: !!process.env.GEMINI_API_KEY,
    groq: !!process.env.GROQ_API_KEY,
    geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    groqModel: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    calls: kvGet<Record<string, number>>("llm.calls") ?? {},
    lastError: kvGet<string>("llm.lastError"),
  };
}

function count(p: Provider) {
  const today = new Date().toISOString().slice(0, 10);
  const c = kvGet<Record<string, number>>("llm.calls") ?? {};
  c[`${p}:${today}`] = (c[`${p}:${today}`] ?? 0) + 1;
  kvSet("llm.calls", c);
}

async function gemini(system: string, user: string): Promise<string> {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  return json.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
}

async function groq(system: string, user: string): Promise<string> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content ?? "";
}

/** Asks for a JSON object. Returns undefined when no model is available, so the caller can use rules instead. */
export async function llmJson<T>(system: string, user: string): Promise<{ data: T; by: Provider } | undefined> {
  const order: [Provider, boolean, (s: string, u: string) => Promise<string>][] = [
    ["gemini", !!process.env.GEMINI_API_KEY, gemini],
    ["groq", !!process.env.GROQ_API_KEY, groq],
  ];
  for (const [name, has, fn] of order) {
    if (!has) continue;
    try {
      const text = await fn(system, user);
      count(name);
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start < 0 || end < 0) throw new Error("reply was not JSON");
      return { data: JSON.parse(text.slice(start, end + 1)) as T, by: name };
    } catch (e) {
      kvSet("llm.lastError", `${name}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return undefined;
}
