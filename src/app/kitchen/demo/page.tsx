import type { Metadata } from "next";
import KitchenPage from "../[token]/page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cook kitchen",
  robots: { index: false, follow: false },
};

export default function KitchenDemoPage() {
  return KitchenPage({ params: Promise.resolve({ token: "demo" }) });
}
