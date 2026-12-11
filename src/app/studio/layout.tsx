import type { Metadata } from "next";
import "./studio.css";
export const metadata: Metadata = {
  title: "Zuno Studio · pense, desenhe, construa",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
