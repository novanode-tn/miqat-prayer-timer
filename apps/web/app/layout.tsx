import type { Metadata } from "next";
import "../../../packages/ui/shared.css";
import "./web.css";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://miqat.novanode.tn"),
  alternates: { canonical: "/" },
  title: "Miqat • ميقات | Local prayer times",
  description:
    "Your prayers, always in sight. Follow the next prayer and today’s schedule for your city in English, French or Arabic.",
  icons: { icon: "/48.png" },
  twitter: { card: "summary_large_image" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
