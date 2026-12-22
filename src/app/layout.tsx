import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Backstage: food for campus events, sorted",
  description:
    "For students who run campus events. Plan the food from real Swiggy restaurants, collect RSVPs and money, get the delivery approved, place one order, and close the books.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#ff5200",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
