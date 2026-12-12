import type { Metadata } from "next";
import KiranaDemo from "./KiranaDemo";

export const metadata: Metadata = {
  title: "Sharma Kirana Store — Ghar baithe order karein (Demo)",
  description: "Demo: apni kirana dukaan ka order app kaisa dikhega. Saaman chuniye, cart mein daaliye, order seedha dukaan ke WhatsApp par.",
  robots: { index: false, follow: false },
  openGraph: { title: "Aapki dukaan ka order app — demo", description: "Ghar baithe order, seedha dukaan ke WhatsApp par.", type: "website" },
};

export default function KiranaDemoPage() {
  return <KiranaDemo />;
}
