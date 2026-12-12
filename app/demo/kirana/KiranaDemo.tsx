"use client";

import { useRef } from "react";
import Storefront from "@/components/dukaan/Storefront";
import styles from "@/components/dukaan/storefront.module.css";
import { DUKAAN_PRICE, STARTER_ITEMS, type DukaanItem, type DukaanShop } from "@/lib/dukaan";

const DM_LINK = "https://ig.me/m/arviiind_choupal";
const START = "/dukaan";

const SHOP: DukaanShop = {
  slug: "demo", name: "Sharma Kirana Store", whatsapp: "", address: "Main Bazaar, Gali no. 3 · ⭐ 4.8 (320+ grahak)",
  openTime: "07:00", closeTime: "22:00", deliveryTime: "30–45 min", deliveryFee: 20, freeDeliveryFrom: 299, minOrder: 0, upiId: "", published: true,
};
const TAGS: Record<string, string> = { "Chakki Atta": "Sabse zyada bikta", "Sarson Tel": "Offer", "Toned Doodh": "Roz subah" };
const ITEMS: DukaanItem[] = STARTER_ITEMS.map((item, index) => ({ ...item, id: index + 1, tag: TAGS[item.name] }));

export default function KiranaDemo() {
  const nextNo = useRef(1247);
  return <Storefront
    demo
    shop={SHOP}
    items={ITEMS}
    top={<DemoRibbon />}
    bottom={<Pitch />}
    onOrder={async ({ lines }) => {
      const subtotal = lines.reduce((s, l) => s + l.qty * l.item.price, 0);
      const deliveryFee = subtotal >= SHOP.freeDeliveryFrom ? 0 : SHOP.deliveryFee;
      return { orderNo: nextNo.current++, total: subtotal + deliveryFee, deliveryFee };
    }}
  />;
}

function DemoRibbon() {
  return <div className={styles.ribbon}>✨ DEMO · Aapki dukaan ka page aisa dikhega <a href={START}>Banayein →</a></div>;
}

function Pitch() {
  return <section className={styles.pitch}>
    <h2>Apni dukaan ka aisa page banayein</h2>
    <div className={styles.priceTag}><small>{DUKAAN_PRICE.trialDays} din bilkul free, phir</small><b>₹{DUKAAN_PRICE.monthly}/mahina</b><span>ya ₹{DUKAAN_PRICE.yearly} saal ka · kabhi bhi band karein</span></div>
    <ul>
      <li>✅ Aapki dukaan ka naam, aapka saaman, aapke rate</li>
      <li>✅ Grahak ghar baithe order kare, order seedha aapke WhatsApp par</li>
      <li>✅ 40+ aam saaman tayaar: bas tick karo, apna rate likho</li>
      <li>✅ 5 minute mein khud chalu, koi technical jhanjhat nahi</li>
    </ul>
    <a className={styles.pitchCta} href={START}>🏪 Free mein apni dukaan banayein</a>
    <small>Madad chahiye? <a href={DM_LINK} target="_blank" rel="noopener noreferrer" style={{ color: "#fdba74" }}>Instagram par message karein</a></small>
  </section>;
}
