import { Wordmark } from "./ui";

/** Shell for the pages guests, coordinators and volunteers open on their phones. */
export function Phone({ children, tone = "oat" }: { children: React.ReactNode; tone?: "oat" | "roast" }) {
  return (
    <div className={`flex min-h-dvh flex-col ${tone === "roast" ? "bg-roast" : "bg-oat"}`} style={{ ["--pass-bg" as string]: tone === "roast" ? "var(--color-roast)" : "var(--color-oat)" }}>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-10 pt-5">
        <div className="no-print mb-5">
          <Wordmark light={tone === "roast"} href="#" />
        </div>
        {children}
      </div>
    </div>
  );
}
