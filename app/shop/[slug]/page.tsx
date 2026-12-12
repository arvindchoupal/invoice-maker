import type { Metadata } from "next";
import LiveShop from "./LiveShop";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pretty = decodeURIComponent(slug).replace(/-\d+$/, "").split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  return {
    title: `${pretty} — Ghar baithe order karein`,
    description: `${pretty} se saaman ghar baithe mangwaiye. Order seedha dukaan ke WhatsApp par.`,
    // Shop pages are shared by link; they stay out of search so they never compete with InvoiceWala pages.
    robots: { index: false, follow: false },
  };
}

export default async function ShopPage({ params }: Props) {
  const { slug } = await params;
  return <LiveShop slug={decodeURIComponent(slug).toLowerCase()} />;
}
