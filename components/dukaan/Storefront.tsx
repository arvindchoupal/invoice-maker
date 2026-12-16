"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { CATEGORIES, clock, isOpenNow, rupee, type DukaanItem, type DukaanShop } from "@/lib/dukaan";
import { useDialogFocus } from "./useDialogFocus";
import styles from "./storefront.module.css";

export type OrderInput = { name: string; phone: string; address: string; payment: "cod" | "upi"; lines: Array<{ item: DukaanItem; qty: number }> };
export type OrderResult = { orderNo: number; total: number; deliveryFee: number; whatsappUrl?: string; statusToken?: string };

type Props = {
  shop: DukaanShop;
  items: DukaanItem[];
  /** The demo shows a sample WhatsApp message and asks for no real details. */
  demo?: boolean;
  preview?: boolean;
  top?: ReactNode;
  bottom?: ReactNode;
  onOrder?: (input: OrderInput) => Promise<OrderResult>;
};

/** Indian mobile as people type it ("098765 43210", "+91 98765-43210") → 10 digits; the server reads it the same way. */
const mobileDigits = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits;
};

function shopPhotoUrl(path: string | undefined) {
  if (!path || !/^\/uploads\/dukaan\/[a-f0-9-]{36}\.webp$/.test(path)) return undefined;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "https://api.invoicewala.shop/api";
  return apiUrl.startsWith("/") ? path : new URL(path, apiUrl).href;
}

export function ShopPhoto({ path, className, lazy }: { path?: string; className: string; lazy?: boolean }) {
  const src = shopPhotoUrl(path);
  if (!src) return null;
  // Hostinger serves the already-compressed WebP directly.
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={src} src={src} alt="" className={className} loading={lazy ? "lazy" : undefined} decoding="async"
    onError={event => { event.currentTarget.hidden = true; }} />;
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "D";

/** The customer's side of a kirana shop: browse, cart, order. Used by the live /shop/<slug> page and by the demo. */
export default function Storefront({ shop, items, demo = false, preview = false, top, bottom, onOrder }: Props) {
  const [cat, setCat] = useState("all");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [sheet, setSheet] = useState(false);
  const [cartReady, setCartReady] = useState(false);
  const cartTrigger = useRef<HTMLButtonElement>(null);
  const cartKey = `dukaan-cart:${demo ? "demo" : shop.slug}`;
  const cartDialog = useDialogFocus(sheet, () => setSheet(false), cartTrigger);
  useEffect(() => {
    if (preview) return;
    void Promise.resolve().then(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(cartKey) ?? "{}") as Record<number, unknown>;
        setCart(Object.fromEntries(Object.entries(saved).filter(([id, qty]) =>
          /^\d+$/.test(id) && typeof qty === "number" && Number.isInteger(qty) && qty > 0 && qty <= 99
        )) as Record<number, number>);
      } catch { setCart({}); }
      setCartReady(true);
    });
  }, [cartKey, preview]);
  useEffect(() => {
    if (!cartReady) return;
    try { localStorage.setItem(cartKey, JSON.stringify(cart)); } catch { /* storage unavailable */ }
  }, [cartKey, cart, cartReady]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [pay, setPay] = useState<"cod" | "upi">("cod");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refreshCatalog, setRefreshCatalog] = useState(false);
  const [placed, setPlaced] = useState<(OrderResult & { lines: OrderInput["lines"]; name: string; address: string; payment: "cod" | "upi" }) | null>(null);

  const categories = useMemo(() => {
    const present = new Set(items.map(item => item.category));
    const known = CATEGORIES.filter(c => present.has(c.label));
    const other = [...present].filter(label => !CATEGORIES.some(c => c.label === label)).map(label => ({ label, emoji: "🛍️" }));
    return [...known, ...other];
  }, [items]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(item => (cat === "all" || item.category === cat) && (!q || `${item.name} ${item.nameHi}`.toLowerCase().includes(q)));
  }, [items, cat, query]);
  const lines = items.filter(item => item.inStock && cart[item.id]).map(item => ({ item, qty: cart[item.id] }));
  const unavailable = Object.keys(cart).some(id => !items.some(item => item.id === Number(id) && item.inStock));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = Math.round(lines.reduce((s, l) => s + l.qty * l.item.price, 0) * 100) / 100;
  const delivery = subtotal === 0 || (shop.freeDeliveryFrom > 0 && subtotal >= shop.freeDeliveryFrom) ? 0 : shop.deliveryFee;
  const saved = lines.reduce((s, l) => s + l.qty * Math.max(0, (l.item.mrp ?? l.item.price) - l.item.price), 0);
  const belowMin = shop.minOrder > 0 && subtotal < shop.minOrder;
  const open = isOpenNow(shop.openTime, shop.closeTime);
  const contact = mobileDigits(shop.whatsapp || "");
  const requestLink = !demo && !preview && query.trim() && /^[6-9]\d{9}$/.test(contact)
    ? `https://wa.me/91${contact}?text=${encodeURIComponent(`Namaste, kya aapke paas ${query.trim()} hai?`)}`
    : null;
  const upi = demo || Boolean(shop.upiId);

  const change = (id: number, by: number) => setCart(c => {
    const next = { ...c, [id]: Math.max(0, Math.min(99, (c[id] ?? 0) + by)) };
    if (!next[id]) delete next[id];
    return next;
  });

  async function placeOrder() {
    if (busy || belowMin || !count || !onOrder || preview) return;
    setError("");
    setRefreshCatalog(false);
    if (!demo && (name.trim().length < 2 || address.trim().length < 5)) { setError("Apna naam aur poora pata likhiye, taaki saaman sahi ghar pahunche."); return; }
    if (!demo && !/^[6-9]\d{9}$/.test(mobileDigits(phone))) { setError("Apna 10 digit mobile number likhiye, taaki dukaan wale aapse baat kar sakein."); return; }
    setBusy(true);
    try {
      const result = await onOrder({ name: name.trim(), phone: phone.trim(), address: address.trim(), payment: pay, lines });
      setPlaced({ ...result, lines, name: name.trim() || "Ramesh ji", address: address.trim() || "Gali no. 4, Shiv Mandir ke paas", payment: pay });
      setSheet(false); setCart({});
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order nahi gaya. Dobara koshish karein.");
      setRefreshCatalog(err instanceof ApiError && err.status === 409);
    } finally { setBusy(false); }
  }

  if (placed) {
    const upiLink = !demo && placed.payment === "upi" && shop.upiId
      ? `upi://pay?pa=${encodeURIComponent(shop.upiId)}&pn=${encodeURIComponent(shop.name)}&am=${placed.total}&cu=INR&tn=${encodeURIComponent(`Order ${placed.orderNo}`)}`
      : "";
    return <div className={`${styles.kiranaDemo} kirana-demo-root`}>
      {top}
      <main className={styles.done}>
        <div className={styles.tick} aria-hidden="true">✓</div>
        <h1>Order mil gaya</h1>
        <p className={styles.doneSub}>Order #{placed.orderNo} · {shop.name}{!demo && " · Dukaan ki confirmation ka intezaar hai"}</p>
        {placed.statusToken && <a className={styles.place} href={`/shop/${shop.slug}/order-status#${encodeURIComponent(placed.statusToken)}`}>Order status dekhein</a>}
        {!demo && placed.whatsappUrl && <>
          <a className={styles.waBtn} href={placed.whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp par order ki copy bhejein</a>
          <p className={styles.sendNote}>Aapka order save ho gaya hai. Isi order ki copy WhatsApp par bhejkar dukaan se baat kar sakte hain.</p>
        </>}
        {upiLink && <a className={styles.waBtn} style={{ background: "#4f46e5", boxShadow: "0 10px 24px #4f46e540" }} href={upiLink}>📱 UPI se {rupee(placed.total)} pay karein</a>}

        {demo ? <section className={styles.phone} aria-label="WhatsApp order ka example">
          <header className={styles.phoneHead}><span className={styles.phoneAvatar}>{initials(shop.name)}</span><div><b>{shop.name}</b><small>WhatsApp · abhi</small></div></header>
          <div className={styles.chat}>
            <div className={styles.bubble}>
              <b>🛒 Naya order #{placed.orderNo}</b>
              <span>👤 {placed.name}</span>
              <span>📍 {placed.address}</span>
              <hr />
              {placed.lines.map(l => <span key={l.item.id}>{l.qty} × {l.item.name}{l.item.unit ? ` (${l.item.unit})` : ""} — {rupee(l.qty * l.item.price)}</span>)}
              <hr />
              {placed.deliveryFee > 0 && <span>Delivery — {rupee(placed.deliveryFee)}</span>}
              <b>Total: {rupee(placed.total)} · {placed.payment === "cod" ? "Cash on delivery" : "UPI"}</b>
              <time>abhi ✓✓</time>
            </div>
          </div>
        </section> : <section className={styles.receipt} aria-label="Order summary">
          <h2>Order summary</h2>
          <p>{placed.name}<br />{placed.address}</p>
          <ul>{placed.lines.map(line => <li key={line.item.id}>{line.qty} × {line.item.name}{line.item.unit ? ` · ${line.item.unit}` : ""}</li>)}</ul>
          {placed.deliveryFee > 0 && <p>Delivery · {rupee(placed.deliveryFee)}</p>}
          <strong>Total · {rupee(placed.total)}</strong>
        </section>}
        {bottom}
        <button type="button" className={styles.again} onClick={() => setPlaced(null)}>← Dukaan par wapas jaayein</button>
      </main>
    </div>;
  }

  return <div className={`${styles.kiranaDemo} kirana-demo-root`}>
    <div inert={sheet}>
      {top}
      <header className={styles.hero}>
        <ShopPhoto path={shop.cover} className={styles.coverPhoto} />
        <div className={styles.heroTop}>
          <ShopPhoto path={shop.logo} className={styles.logoPhoto} />
          <div className={styles.heroText}>
            <h1>{shop.name}</h1>
            {shop.address && <p>📍 {shop.address}</p>}
          </div>
        </div>
        <div className={styles.chips}>
          {open ? <span className={styles.open}><i /> Abhi khula hai · {clock(shop.openTime)}–{clock(shop.closeTime)}</span>
            : <span>🌙 Abhi band · {clock(shop.openTime)} se khulega</span>}
          {shop.deliveryTime && <span>🛵 {shop.deliveryTime} delivery</span>}
          {shop.deliveryFee === 0 ? <span>🎁 Free delivery</span> : shop.freeDeliveryFrom > 0 ? <span>🎁 {rupee(shop.freeDeliveryFrom)}+ par free delivery</span> : <span>🛵 Delivery {rupee(shop.deliveryFee)}</span>}
        </div>
        <label className={styles.search}>
          <span aria-hidden="true">🔍</span>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Atta, dal, doodh… dhoondhiye" aria-label="Saaman dhoondhiye" />
        </label>
      </header>

      {categories.length > 1 && <nav className={styles.cats} aria-label="Category">
        <button type="button" aria-pressed={cat === "all"} onClick={() => setCat("all")}><span aria-hidden="true">🛒</span>Sab kuch</button>
        {categories.map(c => <button key={c.label} type="button" aria-pressed={cat === c.label} onClick={() => setCat(c.label)}><span aria-hidden="true">{c.emoji}</span>{c.label}</button>)}
      </nav>}

      {unavailable && <div className={styles.catalogNotice} role="status">
        Cart ka kuch saaman ab available nahi hai.
        <button type="button" onClick={() => setCart(previous => Object.fromEntries(Object.entries(previous).filter(([id]) => items.some(item => item.id === Number(id) && item.inStock))))}>Unavailable saaman hatayein</button>
      </div>}
      <main className={styles.grid}>
        {shown.map(item => {
          const qty = cart[item.id] ?? 0;
          return <article key={item.id} className={styles.card}>
            <ShopPhoto path={item.photo} className={styles.productPhoto} lazy />
            {item.tag && <em className={styles.tag}>{item.tag}</em>}
            <h2>{item.name}</h2>
            <small className={styles.hindi}>{[item.nameHi, item.unit].filter(Boolean).join(" · ")}</small>
            <div className={styles.buy}>
              <div className={styles.price}><b>{rupee(item.price)}</b>{item.mrp && item.mrp > item.price ? <s>{rupee(item.mrp)}</s> : null}</div>
              {!preview && (qty === 0
                ? <button type="button" className={styles.add} onClick={() => change(item.id, 1)} aria-label={`${item.name} cart mein daalein`}>Jodein</button>
                : <div className={styles.stepper}>
                    <button type="button" onClick={() => change(item.id, -1)} aria-label={`${item.name} ek kam`}>−</button>
                    <span aria-live="polite">{qty}</span>
                    <button type="button" onClick={() => change(item.id, 1)} aria-label={`${item.name} ek aur`}>+</button>
                  </div>)}
            </div>
          </article>;
        })}
        {!shown.length && <div className={styles.empty}>
          {items.length ? <>
            <p role="status">{query.trim() ? `“${query.trim()}” nahi mila.` : "Is category mein koi saaman nahi hai."}</p>
            {requestLink && <a className={styles.waBtn} href={requestLink} target="_blank" rel="noopener noreferrer">WhatsApp par poochhein</a>}
            <button type="button" className={styles.add} onClick={() => { setCat("all"); setQuery(""); }}>Sab saaman dekhein</button>
          </> : "Dukaan wale abhi saaman jod rahe hain. Thodi der baad dekhiye 🙂"}
        </div>}
      </main>

      {bottom}

      {!preview && count > 0 && <button type="button" ref={cartTrigger} className={styles.cartBar} onClick={() => setSheet(true)}>
        <span><b>{count} item</b> · {rupee(subtotal)}{saved > 0 && <small> · {rupee(saved)} bache</small>}</span>
        <span>Cart dekhein →</span>
      </button>}

    </div>
    {sheet && <div className={styles.backdrop} onClick={() => setSheet(false)}>
      <section ref={cartDialog} className={styles.sheet} role="dialog" aria-modal="true" aria-label="Aapka cart" onClick={e => e.stopPropagation()}>
        <header className={styles.sheetHead}><h2>Aapka cart 🛒</h2><button type="button" onClick={() => setSheet(false)} aria-label="Band karein">×</button></header>
        <ul className={styles.lines}>
          {lines.map(l => <li key={l.item.id}>
            <div><b>{l.item.name}</b><small>{[l.item.unit, rupee(l.item.price)].filter(Boolean).join(" · ")}</small></div>
            <div className={styles.stepper}>
              <button type="button" onClick={() => change(l.item.id, -1)} aria-label={`${l.item.name} ek kam`}>−</button>
              <span>{l.qty}</span>
              <button type="button" onClick={() => change(l.item.id, 1)} aria-label={`${l.item.name} ek aur`}>+</button>
            </div>
          </li>)}
        </ul>
        {count === 0 && <p className={styles.empty}>Cart khaali hai.</p>}
        {delivery > 0 && shop.freeDeliveryFrom > 0 && <p className={styles.nudge}>🎁 {rupee(shop.freeDeliveryFrom - subtotal)} ka aur saaman lijiye, delivery free ho jayegi.</p>}
        {belowMin && <p className={styles.nudge}>Kam se kam {rupee(shop.minOrder)} ka order chahiye. {rupee(shop.minOrder - subtotal)} ka aur saaman jodiye.</p>}
        <div className={styles.bill}>
          <span>Saaman</span><span>{rupee(subtotal)}</span>
          <span>Delivery</span><span>{delivery ? rupee(delivery) : <b className={styles.free}>FREE</b>}</span>
          {saved > 0 && <><span>MRP se bachat</span><span className={styles.free}>−{rupee(saved)}</span></>}
          <b>Total</b><b>{rupee(subtotal + delivery)}</b>
        </div>
        {!open && !demo && <p className={styles.nudge}>Dukaan abhi band hai. Khulne ka samay {clock(shop.openTime)} hai.</p>}
        <form className={styles.checkoutForm} onSubmit={event => { event.preventDefault(); void placeOrder(); }}>
          <label className={styles.field}>Aapka naam<input required={!demo} value={name} onChange={e => setName(e.target.value)} placeholder="Jaise: Ramesh ji" autoComplete="name" maxLength={80} /></label>
          {!demo && <label className={styles.field}>Mobile number<input required value={phone} onChange={e => setPhone(e.target.value)} placeholder="10 digit" inputMode="tel" autoComplete="tel" maxLength={14} /></label>}
          <label className={styles.field}>Ghar ka pata<input required={!demo} value={address} onChange={e => setAddress(e.target.value)} placeholder="Gali, makaan no., landmark" autoComplete="street-address" maxLength={300} /></label>
          <fieldset className={styles.payRow}>
            <legend>Payment</legend>
            <label><input type="radio" name="payment" checked={pay === "cod"} onChange={() => setPay("cod")} /> Cash on delivery</label>
            {upi && <label><input type="radio" name="payment" checked={pay === "upi"} onChange={() => setPay("upi")} /> UPI</label>}
          </fieldset>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {refreshCatalog && <button type="button" className={styles.again} onClick={() => window.location.reload()}>Catalog refresh karein</button>}
          <button type="submit" className={styles.place} disabled={count === 0 || belowMin || busy}>{busy ? "Bhej rahe hain…" : `Order bhejein · ${rupee(subtotal + delivery)}`}</button>
        </form>
        {demo && <small className={styles.demoNote}>Ye demo hai: koi asli order ya payment nahi hoga.</small>}
      </section>
    </div>}
  </div>;
}
