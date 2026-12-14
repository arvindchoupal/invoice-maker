"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Storefront from "@/components/dukaan/Storefront";
import styles from "@/components/dukaan/storefront.module.css";
import { ApiError, api } from "@/lib/api";
import type { DukaanItem, DukaanShop } from "@/lib/dukaan";

type State = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "closed"; shop: DukaanShop } | { status: "ready"; shop: DukaanShop; items: DukaanItem[] };

export default function LiveShop({ slug }: { slug: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    api<{ shop: DukaanShop; items: DukaanItem[]; closed: boolean; redirect?: string }>(`/dukaan/public/${encodeURIComponent(slug)}`)
      .then(data => {
        if (!alive) return;
        // The shop changed its link: an old QR or shared link moves to the new one.
        if (data.redirect) { router.replace(`/shop/${encodeURIComponent(data.redirect)}`); return; }
        setState(data.closed ? { status: "closed", shop: data.shop } : { status: "ready", shop: data.shop, items: data.items });
      })
      .catch(error => { if (alive) setState({ status: error instanceof ApiError && error.status === 404 ? "missing" : "error" }); });
    return () => { alive = false; };
  }, [slug, router, attempt]);

  if (state.status === "loading") return <div className={`${styles.kiranaDemo} kirana-demo-root`}><div className={styles.closedBox}><p>Dukaan khul rahi hai… 🛒</p></div></div>;
  if (state.status === "error") return <div className={`${styles.kiranaDemo} kirana-demo-root`}><div className={styles.closedBox}>
    <h1>Dukaan abhi load nahi hui</h1>
    <p>Thodi der mein dobara koshish karein.</p>
    <button type="button" className={styles.place} onClick={() => { setState({ status: "loading" }); setAttempt(value => value + 1); }}>Dobara koshish karein</button>
  </div></div>;
  if (state.status === "missing") return <div className={`${styles.kiranaDemo} kirana-demo-root`}><div className={styles.closedBox}>
    <h1>Ye dukaan nahi mili 🤔</h1>
    <p>Link ek baar dukaan wale se dobara mangwa lijiye.</p>
    <Link className={styles.pitchCta} href="/dukaan">🏪 Apni dukaan ka page banayein</Link>
  </div></div>;
  if (state.status === "closed") {
    const to = state.shop.whatsapp.length === 10 ? `91${state.shop.whatsapp}` : state.shop.whatsapp;
    return <div className={`${styles.kiranaDemo} kirana-demo-root`}><div className={styles.closedBox}>
      <h1>{state.shop.name}</h1>
      <p>Online order abhi band hai. Dukaan wale ko seedha WhatsApp kar dijiye.</p>
      {to && <a className={styles.waBtn} href={`https://wa.me/${to}`} target="_blank" rel="noopener noreferrer">💬 WhatsApp karein</a>}
    </div></div>;
  }

  return <Storefront
    shop={state.shop}
    items={state.items}
    bottom={<small className={styles.poweredBy}>Apni dukaan ka aisa page banayein: <Link href="/dukaan">InvoiceWala Dukaan</Link></small>}
    onOrder={async ({ name, phone, address, payment, lines }) => api(`/dukaan/public/${encodeURIComponent(slug)}/orders`, {
      method: "POST",
      body: JSON.stringify({ name, phone, address, payment, items: lines.map(l => ({ id: l.item.id, qty: l.qty })) }),
    })}
  />;
}
