"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, api } from "@/lib/api";
import styles from "@/components/dukaan/storefront.module.css";

const labels = {
  new: "Dukaan ki confirmation ka intezaar hai",
  accepted: "Dukaan ne order pakka kar diya",
  delivered: "Order deliver ho gaya",
  cancelled: "Order radd ho gaya",
};
type Status = { orderNo: number; status: keyof typeof labels };

export default function OrderStatus({ slug }: { slug: string }) {
  const [order, setOrder] = useState<Status>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const token = window.location.hash.slice(1);
    const controller = new AbortController();
    let terminal = false;
    let pending = false;
    async function load() {
      if (pending || terminal) return;
      pending = true;
      try {
        if (!/^[\w.-]{1,512}$/.test(token)) throw new ApiError(404, "Order status link poora kholiye.");
        const result = await api<Status>("/dukaan/public/order-status", {
          method: "POST", body: JSON.stringify({ token }), signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        terminal = result.status === "delivered" || result.status === "cancelled";
        setOrder(result);
        setError("");
      } catch (error) {
        if (controller.signal.aborted) return;
        terminal = error instanceof ApiError && error.status === 404;
        setError(terminal && error instanceof Error ? error.message : "Status abhi load nahi hua. Dobara koshish karein.");
      } finally { pending = false; }
    }
    void load();
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, 20_000);
    return () => { clearInterval(interval); controller.abort(); };
  }, [attempt]);

  return <main className={`${styles.kiranaDemo} kirana-demo-root`}>
    <div className={styles.closedBox}>
      <h1>{order ? `Order #${order.orderNo}` : "Order status"}</h1>
      <p role="status">{error || (order ? labels[order.status] : "Status load ho raha hai…")}</p>
      <div className={styles.statusActions}>
        {error && <button className={styles.place} type="button" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Dobara koshish karein</button>}
        <Link href={`/shop/${encodeURIComponent(slug)}`} className={styles.again}>Dukaan par wapas</Link>
      </div>
    </div>
  </main>;
}
