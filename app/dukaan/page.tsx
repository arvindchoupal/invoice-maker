import type { Metadata } from "next";
import DukaanDashboard from "@/components/dukaan/DukaanDashboard";

export const metadata: Metadata = {
  title: "Apni Kirana Dukaan Online Laaiye — Order WhatsApp par | InvoiceWala Dukaan",
  description: "5 minute mein apni kirana dukaan ka online order page banaiye. Grahak ghar baithe order kare, order seedha aapke WhatsApp par. 15 din free, phir ₹49/mahina.",
  robots: { index: false, follow: false },
};

export default function DukaanPage() {
  return <DukaanDashboard />;
}
