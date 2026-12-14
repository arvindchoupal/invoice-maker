import type { Metadata } from "next";
import OrderStatus from "./OrderStatus";

export const metadata: Metadata = {
  title: "Order status | InvoiceWala Dukaan",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function OrderStatusPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <OrderStatus slug={slug} />;
}
