"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { ApiError, api, clearSession, getToken, setSession } from "@/lib/api";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import {
  CATEGORIES, DUKAAN_PRICE, STARTER_ITEMS, categoryEmoji, photoUrl, rupee, shopLink,
  type DukaanItem, type DukaanItemInput, type DukaanOrder, type DukaanShop, type DukaanSubscription,
} from "@/lib/dukaan";
import styles from "./dashboard.module.css";

type Me = { shop: DukaanShop | null; items: DukaanItem[]; subscription: (DukaanSubscription & { billingLive?: boolean }) | null; orders?: { total: number; new: number } };
type Tab = "items" | "orders" | "shop" | "plan";

function subscribeSession(onChange: () => void) {
  window.addEventListener("invoicewala-session", onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener("invoicewala-session", onChange); window.removeEventListener("storage", onChange); };
}

/** A short two-tone chime for a new order; silent if the browser blocks audio. */
function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = freq; osc.connect(gain); gain.connect(ctx.destination);
      const start = ctx.currentTime + i * 0.22;
      gain.gain.setValueAtTime(0.25, start); gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.start(start); osc.stop(start + 0.2);
    });
    setTimeout(() => void ctx.close(), 1000);
  } catch { /* no audio */ }
}

const message = (error: unknown) => error instanceof Error ? error.message : "Kuch gadbad hui. Dobara koshish karein.";

/** The shopkeeper's side of Dukaan: sign in, set up the shop, add items, see orders, pay. */
export default function DukaanDashboard() {
  // null while rendering on the server, then the saved login token ("" when signed out).
  const token = useSyncExternalStore(subscribeSession, getToken, () => null);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    try { setMe(await api<Me>(`/dukaan/me${refresh ? "?refresh=1" : ""}`)); setError(""); }
    catch (err) {
      if (err instanceof ApiError && err.status === 401) { clearSession(); return; }
      setError(message(err));
    }
  }, []);

  useEffect(() => { if (token) void Promise.resolve().then(() => load(true)); }, [token, load]);

  return <div className={`${styles.root} kirana-demo-root`}>
    <header className={styles.bar}><div className={`${styles.wrap} ${styles.barIn}`}>
      <Link className={styles.brand} href="/dukaan"><span aria-hidden="true">🏪</span>InvoiceWala Dukaan</Link>
      <div className={styles.barRight}>
        {token ? <Link className={styles.ghost} href="/dashboard">← Dashboard</Link> : <Link className={styles.ghost} href="/demo/kirana">👀 Demo</Link>}
        {token && <button type="button" className={styles.ghost} onClick={() => { clearSession(); setMe(null); }}>Logout</button>}
      </div>
    </div></header>
    <div className={styles.wrap}>
      {token === null ? <p className={styles.empty}>Khul raha hai…</p>
        : !token ? <Landing />
        : error ? <div className={styles.error}>{error} <button type="button" className={styles.ghost} onClick={() => void load()}>Dobara</button></div>
        : !me ? <p className={styles.empty}>Aapki dukaan khul rahi hai…</p>
        : !me.shop ? <Setup onDone={() => void load()} />
        : <Manage me={me as Me & { shop: DukaanShop }} reload={load} />}
    </div>
  </div>;
}

/** Instagram, Facebook and similar in-app browsers: Google refuses sign-in inside them. */
const inAppBrowser = () => typeof navigator !== "undefined" && /Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|Twitter/i.test(navigator.userAgent);
const isAndroid = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

function Landing() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Landing only renders in the browser (the server renders the loading line), so reading the user agent here is safe.
  const [inApp] = useState(inAppBrowser);
  async function google(credential: string) {
    setBusy(true); setError("");
    try {
      const data = await api<{ token: string; user: unknown }>("/auth/google", { method: "POST", body: JSON.stringify({ credential }) });
      setSession(data.token, data.user);
    } catch (err) { setError(message(err)); setBusy(false); }
  }
  const remember = () => sessionStorage.setItem("invoicewala_next", "/dukaan");
  const chromeLink = "intent://invoicewala.shop/dukaan#Intent;scheme=https;package=com.android.chrome;end";

  return <section className={styles.login}>
    <div className={styles.loginIntro}>
      <span className={styles.kicker}>🏪 Kirana dukaan ke liye</span>
      <h1>Apni dukaan <em>online</em> laaiye</h1>
      <p>Grahak phone se saaman chune, order seedha aapke WhatsApp par aaye.</p>
    </div>

    <div className={styles.preview} aria-hidden="true">
      <div className={styles.previewHead}><span>SK</span><div><b>Sharma Kirana</b><small>WhatsApp · abhi</small></div></div>
      <div className={styles.previewBubble}>
        <b>🛒 Naya order #1024</b>
        <span>👤 Ramesh ji · 📍 Gali no. 4</span>
        <span>2 × Chakki Atta 5 kg — ₹490</span>
        <span>1 × Sarso Tel 1 L — ₹165</span>
        <b>Total: ₹655 · Cash</b>
      </div>
    </div>

    <div className={styles.loginCard}>
      <h2>Login karke shuru karein</h2>
      <p className={styles.small}>Naya ho ya purana InvoiceWala account, yahin se.</p>
      <div className={styles.googleWrap}><GoogleSignInButton disabled={busy} onCredential={google} /></div>
      {inApp && <div className={styles.inAppNote}>
        <b>Google login na khule to?</b>
        <span>Instagram ke andar Google login kabhi-kabhi nahi chalta. Page Chrome mein kholiye, ya neeche Email se login kariye.</span>
        {isAndroid() ? <a className={styles.primary} href={chromeLink}>🌐 Chrome mein kholein</a>
          : <span className={styles.small}>Upar ⋯ dabaiye → “Open in browser”.</span>}
      </div>}
      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.or}><span>ya email se</span></div>
      <div className={styles.emailRow}>
        <Link className={styles.primary} href="/signup" onClick={remember}>Naya account</Link>
        <Link className={styles.ghost} href="/login" onClick={remember}>Login</Link>
      </div>
    </div>

    <ol className={styles.steps}>
      <li><b>1</b><span>Login</span></li>
      <li><b>2</b><span>Saaman chuno, rate likho</span></li>
      <li><b>3</b><span>Link aur QR share karo</span></li>
    </ol>

    <div className={styles.benefits}>
      <div className={styles.benefit}><b>🔗 Apna link aur QR</b><span>WhatsApp status aur counter par lagaiye.</span></div>
      <div className={styles.benefit}><b>💬 Order WhatsApp par</b><span>Naam, pata, saaman aur total likha hua.</span></div>
      <div className={styles.benefit}><b>📋 40+ saaman tayaar</b><span>Bas tick karo aur apna rate likho.</span></div>
      <div className={styles.benefit}><b>📱 Sab phone se</b><span>Rate, stock aur orders, koi computer nahi.</span></div>
    </div>
    <Link className={styles.ghost} href="/demo/kirana">👀 Pehle demo dukaan dekhiye</Link>
  </section>;
}

function Setup({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await api("/dukaan/shop", { method: "POST", body: JSON.stringify({ name, whatsapp, address, deliveryFee: 0, freeDeliveryFrom: 0 }) });
      sessionStorage.setItem("dukaan_open_starter", "1");
      // A new shop goes live by itself as soon as its first items are added.
      localStorage.setItem("dukaan_auto_publish", "1");
      onDone();
    } catch (err) { setError(message(err)); setBusy(false); }
  }
  return <section className={styles.card}>
    <h2>Chaliye, dukaan banate hain 🏪</h2>
    <p>Bas teen cheezein. Baaki sab baad mein badal sakte hain.</p>
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.field}>Dukaan ka naam<input required minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Jaise: Sharma Kirana Store" /></label>
      <label className={styles.field}>WhatsApp number (order isi par aayenge)<input required inputMode="tel" maxLength={14} value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="10 digit mobile number" /></label>
      <label className={styles.field}>Dukaan ka pata<input maxLength={300} value={address} onChange={e => setAddress(e.target.value)} placeholder="Jaise: Main Bazaar, Gali no. 3" /></label>
      {error && <div className={styles.error}>{error}</div>}
      <button className={styles.primary} disabled={busy}>{busy ? "Bana rahe hain…" : "Dukaan banayein →"}</button>
    </form>
  </section>;
}

function Manage({ me, reload }: { me: Me & { shop: DukaanShop }; reload: (refresh?: boolean) => Promise<void> }) {
  const [tab, setTab] = useState<Tab>("items");
  const { shop, subscription } = me;
  const link = shopLink(shop.slug);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { void QRCode.toDataURL(link, { width: 300, margin: 1 }).then(setQr).catch(() => setQr("")); }, [link]);

  async function publish(published: boolean) {
    setBusy(true); setError("");
    try { await api("/dukaan/shop", { method: "PUT", body: JSON.stringify({ ...shop, published }) }); await reload(); }
    catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }
  // Right after setup, the shop goes live by itself once its first items are saved.
  async function afterItemsChange(refresh?: boolean) {
    if (!shop.published && localStorage.getItem("dukaan_auto_publish")) {
      try {
        await api("/dukaan/shop", { method: "PUT", body: JSON.stringify({ ...shop, published: true }) });
        localStorage.removeItem("dukaan_auto_publish");
      } catch (err) { setError(message(err)); }
    }
    await reload(refresh);
  }
  // New orders: check every 30 s while the page is open, ring and refresh when the count of new orders goes up.
  const newOrders = me.orders?.new ?? 0;
  useEffect(() => {
    let last = newOrders;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const latest = await api<Me>("/dukaan/me");
        const fresh = latest.orders?.new ?? 0;
        if (fresh > last) { chime(); await reload(); }
        else if (fresh !== last) await reload();
        last = fresh;
      } catch { /* a missed check is retried in 30 s */ }
    };
    const timer = setInterval(() => void check(), 30_000);
    const onVisible = () => void check();
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [newOrders, reload]);
  useEffect(() => {
    const base = "InvoiceWala Dukaan";
    document.title = newOrders ? `(${newOrders}) Naya order · ${base}` : base;
  }, [newOrders]);
  const share = `https://wa.me/?text=${encodeURIComponent(`🛒 Ab ${shop.name} se ghar baithe saaman mangwaiye! Yahan order karein: ${link}`)}`;
  const trialLeft = subscription && subscription.status === "trial" && subscription.billingLive ? subscription.trialDaysLeft : null;

  return <>
    <section className={styles.card}>
      <div className={styles.shopHead}>
        <h1>{shop.name}</h1>
        {shop.published ? <span className={`${styles.pill} ${styles.live}`}>● Live</span> : <span className={`${styles.pill} ${styles.off}`}>Abhi band</span>}
        {subscription && !subscription.hasAccess && <span className={`${styles.pill} ${styles.warn}`}>Plan khatam</span>}
        {trialLeft !== null && subscription?.hasAccess && <span className={`${styles.pill} ${styles.warn}`}>Free trial: {trialLeft} din baaki</span>}
      </div>
      {!shop.published && <>
        <p style={{ margin: "10px 0" }}>{me.items.length ? "Saaman jud gaya. Ab dukaan chalu karein, taaki grahak order kar sakein." : "Pehle kuch saaman jodiye, phir dukaan chalu karein."}</p>
        <button type="button" className={`${styles.primary} ${styles.green}`} disabled={busy || !me.items.length} onClick={() => void publish(true)}>✅ Dukaan chalu karein</button>
      </>}
      <div className={styles.linkRow}>
        <a className={styles.link} href={`/shop/${shop.slug}`} target="_blank" rel="noopener noreferrer">{link.replace("https://", "")}</a>
        <button type="button" className={styles.ghost} onClick={() => { void navigator.clipboard?.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }); }}>{copied ? "✓ Copy ho gaya" : "📋 Copy"}</button>
        <a className={styles.ghost} href={share} target="_blank" rel="noopener noreferrer">💬 WhatsApp par bhejein</a>
      </div>
      {qr && <div className={styles.qr}>
        <img src={qr} alt={`${shop.name} ka QR code`} />
        <div><b>Counter par QR lagaiye</b><p className={styles.small}>{shop.published ? "Grahak scan karke seedha order karein." : "⚠️ Dukaan abhi band hai: scan karne par grahak ko \"online order band hai\" dikhega. QR lagane se pehle dukaan chalu karein."}</p><a className={styles.ghost} href={qr} download={`${shop.slug}-qr.png`}>⬇️ QR download</a></div>
      </div>}
      {error && <div className={styles.error}>{error}</div>}
    </section>

    {/* Pricing comes up only once the shop is set up and live, never before. */}
    {shop.published && subscription && !["active", "authenticated"].includes(subscription.status) && <section className={`${styles.card} ${styles.priceCard}`}>
      <div>
        <b>{subscription.billingLive
          ? subscription.hasAccess ? `🎁 Free trial: ${subscription.trialDaysLeft} din baaki` : "⚠️ Free trial khatam"
          : "🎉 Abhi aapki dukaan free chal rahi hai"}</b>
        <span>{subscription.billingLive ? "Phir" : `Baad mein ${DUKAAN_PRICE.trialDays} din free trial, phir`} sirf ₹{DUKAAN_PRICE.monthly}/mahina, ya ₹{DUKAAN_PRICE.yearly}/saal (₹{Math.round(DUKAAN_PRICE.yearly / 12)}/mahina).</span>
      </div>
      <button type="button" className={styles.ghost} onClick={() => setTab("plan")}>💳 Plan dekhein</button>
    </section>}

    <nav className={styles.tabs} aria-label="Dukaan">
      <button type="button" aria-pressed={tab === "items"} onClick={() => setTab("items")}>📦 Saaman ({me.items.length})</button>
      <button type="button" aria-pressed={tab === "orders"} onClick={() => setTab("orders")}>🧾 Order{me.orders?.new ? <span className={styles.badge}>{me.orders.new}</span> : null}</button>
      <button type="button" aria-pressed={tab === "shop"} onClick={() => setTab("shop")}>⚙️ Dukaan</button>
      <button type="button" aria-pressed={tab === "plan"} onClick={() => setTab("plan")}>💳 Plan</button>
    </nav>
    {tab === "items" && <ItemsTab items={me.items} reload={afterItemsChange} />}
    {tab === "orders" && <OrdersTab newCount={newOrders} onChange={() => void reload()} />}
    {tab === "shop" && <ShopTab shop={shop} reload={reload} />}
    {tab === "plan" && subscription && <PlanTab subscription={subscription} reload={reload} />}
  </>;
}

const emptyItem = (): DukaanItemInput => ({ name: "", nameHi: "", category: "Atta-Chawal", unit: "", price: 0, mrp: null, photo: "", emoji: "", inStock: true, sortOrder: 0 });

function ItemsTab({ items, reload }: { items: DukaanItem[]; reload: (refresh?: boolean) => Promise<void> }) {
  const [editing, setEditing] = useState<{ id?: number; item: DukaanItemInput } | null>(null);
  // Right after the shop is made, the ready-made list opens by itself.
  const [starter, setStarter] = useState(() => typeof window !== "undefined" && Boolean(sessionStorage.getItem("dukaan_open_starter")));
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { sessionStorage.removeItem("dukaan_open_starter"); }, []);
  const shown = items.filter(item => !query.trim() || `${item.name} ${item.nameHi}`.toLowerCase().includes(query.trim().toLowerCase()));

  async function toggle(item: DukaanItem) {
    setError("");
    try { await api(`/dukaan/items/${item.id}/stock`, { method: "PATCH", body: JSON.stringify({ inStock: !item.inStock }) }); await reload(); }
    catch (err) { setError(message(err)); }
  }

  return <section>
    <div className={styles.toolbar}>
      <button type="button" className={styles.primary} onClick={() => setStarter(true)}>📋 Tayaar list se jodein</button>
      <button type="button" className={`${styles.primary} ${styles.green}`} onClick={() => setEditing({ item: emptyItem() })}>＋ Naya saaman</button>
    </div>
    {items.length > 8 && <label className={styles.field} style={{ marginBottom: 10 }}><input value={query} onChange={e => setQuery(e.target.value)} placeholder="🔍 Saaman dhoondhiye" /></label>}
    {error && <div className={styles.error}>{error}</div>}
    {!items.length && <p className={styles.empty}>Abhi koi saaman nahi. “Tayaar list se jodein” dabaiye: 40+ aam saaman ek click mein.</p>}
    <div className={styles.items}>
      {shown.map(item => <div key={item.id} className={`${styles.item} ${item.inStock ? "" : styles.outOfStock}`}>
        <div className={styles.thumb} aria-hidden="true">{item.photo ? <img src={photoUrl(item.photo)} alt="" /> : (item.emoji || categoryEmoji(item.category))}</div>
        <div className={styles.itemText}><b>{item.name}</b><small>{[item.unit, rupee(item.price), item.category].filter(Boolean).join(" · ")}</small></div>
        <div className={styles.itemActions}>
          <button type="button" className={styles.switch} aria-pressed={item.inStock} onClick={() => void toggle(item)} title="Stock">{item.inStock ? "Stock ✓" : "Khatam"}</button>
          <button type="button" className={styles.iconBtn} aria-label={`${item.name} badlein`} onClick={() => { const { id, ...rest } = item; setEditing({ id, item: rest }); }}>✏️</button>
        </div>
      </div>)}
    </div>
    {editing && <ItemSheet initial={editing.item} id={editing.id} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload(); }} />}
    {starter && <StarterSheet existing={items} onClose={() => setStarter(false)} onAdded={async () => { setStarter(false); await reload(); }} />}
  </section>;
}

function ItemSheet({ initial, id, onClose, onSaved }: { initial: DukaanItemInput; id?: number; onClose: () => void; onSaved: () => Promise<void> }) {
  const [item, setItem] = useState(initial);
  const [price, setPrice] = useState(initial.price ? String(initial.price) : "");
  const [mrp, setMrp] = useState(initial.mrp ? String(initial.mrp) : "");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const set = (changes: Partial<DukaanItemInput>) => setItem(current => ({ ...current, ...changes }));

  async function upload(file: File) {
    setUploading(true); setError("");
    try {
      const form = new FormData(); form.append("photo", file);
      const { photo } = await api<{ photo: string }>("/dukaan/photos", { method: "POST", body: form });
      set({ photo });
    } catch (err) { setError(message(err)); }
    finally { setUploading(false); }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    const body = { ...item, price: Number(price), mrp: mrp ? Number(mrp) : null };
    try {
      if (!(body.price > 0)) throw new Error("Rate likhiye");
      await api(id ? `/dukaan/items/${id}` : "/dukaan/items", { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
      await onSaved();
    } catch (err) { setError(message(err)); setBusy(false); }
  }
  async function remove() {
    if (!id || !window.confirm(`${item.name} hata dein?`)) return;
    setBusy(true);
    try { await api(`/dukaan/items/${id}`, { method: "DELETE" }); await onSaved(); }
    catch (err) { setError(message(err)); setBusy(false); }
  }

  return <div className={styles.backdrop} onClick={onClose}>
    <section className={styles.sheet} role="dialog" aria-modal="true" aria-label="Saaman" onClick={e => e.stopPropagation()}>
      <header className={styles.sheetHead}><h2>{id ? "Saaman badlein" : "Naya saaman"}</h2><button type="button" className={styles.close} onClick={onClose} aria-label="Band karein">×</button></header>
      <form className={styles.form} onSubmit={save}>
        <div className={styles.photoPick}>
          <div className={styles.thumb} aria-hidden="true">{item.photo ? <img src={photoUrl(item.photo)} alt="" /> : (item.emoji || categoryEmoji(item.category))}</div>
          <div style={{ display: "grid", gap: 6 }}>
            <label className={styles.ghost} style={{ cursor: "pointer" }}>
              {uploading ? "Photo chadh rahi hai…" : item.photo ? "📷 Photo badlein" : "📷 Photo daalein"}
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploading} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ""; }} />
            </label>
            {item.photo && <button type="button" className={styles.ghost} onClick={() => set({ photo: "" })}>Photo hatayein</button>}
            <small className={styles.small}>Photo zaroori nahi. Na ho to icon dikhega.</small>
          </div>
        </div>
        <label className={styles.field}>Naam<input required maxLength={120} value={item.name} onChange={e => set({ name: e.target.value })} placeholder="Jaise: Chakki Atta" /></label>
        <div className={styles.row2}>
          <label className={styles.field}>Hindi naam <small>(zaroori nahi)</small><input maxLength={120} value={item.nameHi} onChange={e => set({ nameHi: e.target.value })} placeholder="चक्की आटा" /></label>
          <label className={styles.field}>Matra<input maxLength={40} value={item.unit} onChange={e => set({ unit: e.target.value })} placeholder="5 kg, 1 L, 6 pc" /></label>
        </div>
        <div className={styles.row2}>
          <label className={styles.field}>Aapka rate (₹)<input required inputMode="decimal" value={price} onChange={e => setPrice(e.target.value.replace(/[^\d.]/g, ""))} placeholder="245" /></label>
          <label className={styles.field}>MRP (₹) <small>(zaroori nahi)</small><input inputMode="decimal" value={mrp} onChange={e => setMrp(e.target.value.replace(/[^\d.]/g, ""))} placeholder="275" /></label>
        </div>
        <label className={styles.field}>Category<select value={item.category} onChange={e => set({ category: e.target.value })}>
          {CATEGORIES.map(c => <option key={c.label} value={c.label}>{c.emoji} {c.label}</option>)}
        </select></label>
        <label className={styles.toggle}><input type="checkbox" checked={item.inStock} onChange={e => set({ inStock: e.target.checked })} /> Stock mein hai</label>
        {error && <div className={styles.error}>{error}</div>}
        <button className={styles.primary} disabled={busy || uploading}>{busy ? "Save ho raha hai…" : "Save karein"}</button>
        {id && <button type="button" className={`${styles.ghost} ${styles.danger}`} disabled={busy} onClick={() => void remove()}>🗑 Saaman hatayein</button>}
      </form>
    </section>
  </div>;
}

function StarterSheet({ existing, onClose, onAdded }: { existing: DukaanItem[]; onClose: () => void; onAdded: () => Promise<void> }) {
  const have = useMemo(() => new Set(existing.map(item => item.name.toLowerCase())), [existing]);
  const options = STARTER_ITEMS.filter(item => !have.has(item.name.toLowerCase()));
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [prices, setPrices] = useState<Record<string, string>>(() => Object.fromEntries(options.map(item => [item.name, String(item.price)])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const chosen = options.filter(item => picked[item.name]);
  const groups = CATEGORIES.map(c => ({ ...c, items: options.filter(item => item.category === c.label) })).filter(g => g.items.length);

  async function add() {
    setBusy(true); setError("");
    try {
      const items = chosen.map((item, index) => {
        const price = Number(prices[item.name]);
        if (!(price > 0)) throw new Error(`${item.name} ka rate likhiye`);
        return { ...item, price, mrp: item.mrp && item.mrp > price ? item.mrp : null, sortOrder: existing.length + index };
      });
      await api("/dukaan/items/bulk", { method: "POST", body: JSON.stringify({ items }) });
      await onAdded();
    } catch (err) { setError(message(err)); setBusy(false); }
  }

  return <div className={styles.backdrop} onClick={onClose}>
    <section className={styles.sheet} role="dialog" aria-modal="true" aria-label="Tayaar saaman" onClick={e => e.stopPropagation()}>
      <header className={styles.sheetHead}><h2>Tayaar saaman 📋</h2><button type="button" className={styles.close} onClick={onClose} aria-label="Band karein">×</button></header>
      <p className={styles.small}>Jo saaman aap bechte hain unpar tick kariye aur apna rate likhiye. Rate baad mein bhi badal sakte hain.</p>
      {!options.length && <p className={styles.empty}>Saara tayaar saaman jud chuka hai 👍</p>}
      {options.length > 0 && <button type="button" className={styles.ghost} onClick={() => setPicked(Object.fromEntries(options.map(item => [item.name, chosen.length < options.length])))}>{chosen.length < options.length ? "✓ Sab chunein" : "Sab hatayein"}</button>}
      <div className={styles.pickList}>
        {groups.map(group => <div key={group.label}>
          <div className={styles.pickCat}>{group.emoji} {group.label}</div>
          {group.items.map(item => <label key={item.name} className={styles.pick}>
            <input type="checkbox" checked={Boolean(picked[item.name])} onChange={e => setPicked(p => ({ ...p, [item.name]: e.target.checked }))} />
            <span aria-hidden="true" style={{ fontSize: 24 }}>{item.emoji}</span>
            <span><b>{item.name}</b><br /><small>{item.unit}</small></span>
            <input type="number" inputMode="decimal" min={0} aria-label={`${item.name} ka rate`} value={prices[item.name] ?? ""} onChange={e => { setPrices(p => ({ ...p, [item.name]: e.target.value })); setPicked(p => ({ ...p, [item.name]: true })); }} />
          </label>)}
        </div>)}
      </div>
      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.stickyAction}><button type="button" className={`${styles.primary} ${styles.green}`} style={{ width: "100%" }} disabled={busy || !chosen.length} onClick={() => void add()}>{busy ? "Jod rahe hain…" : `${chosen.length} saaman jodein`}</button></div>
    </section>
  </div>;
}

const STATUS: Array<{ key: DukaanOrder["status"]; label: string }> = [
  { key: "new", label: "Naya" }, { key: "accepted", label: "Pakka" }, { key: "delivered", label: "Pahuncha diya" }, { key: "cancelled", label: "Radd" },
];

function OrdersTab({ newCount, onChange }: { newCount: number; onChange: () => void }) {
  const [orders, setOrders] = useState<DukaanOrder[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setOrders((await api<{ items: DukaanOrder[] }>("/dukaan/orders")).items); setError(""); }
    catch (err) { setError(message(err)); }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(load);
    const again = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", again);
    return () => document.removeEventListener("visibilitychange", again);
  }, [load]);
  // The 30 s check in Manage saw a change in new orders: show them here too.
  useEffect(() => { void Promise.resolve().then(load); }, [newCount, load]);
  async function setStatus(order: DukaanOrder, status: DukaanOrder["status"]) {
    try { await api(`/dukaan/orders/${order.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); await load(); onChange(); }
    catch (err) { setError(message(err)); }
  }
  return <section>
    <div className={styles.toolbar}><button type="button" className={styles.ghost} onClick={() => void load()}>↻ Naye order dekhein</button></div>
    {error && <div className={styles.error}>{error}</div>}
    {orders === null ? <p className={styles.empty}>Order aa rahe hain…</p>
      : !orders.length ? <p className={styles.empty}>Abhi koi order nahi. Dukaan ka link WhatsApp status aur groups mein bhejiye 🙂<br /><small>Grahak jab order karega, wo aapke WhatsApp par bhi aayega.</small></p>
      : orders.map(order => {
        const to = order.phone.length === 10 ? `91${order.phone}` : order.phone;
        return <article key={order.id} className={`${styles.order} ${order.status === "new" ? styles.newOrder : ""}`}>
          <div className={styles.orderTop}><b>#{order.orderNo} · {order.name}</b><span>{rupee(order.total)}</span></div>
          <p className={styles.small}>{new Date(order.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {order.payment === "upi" ? "UPI" : "Cash"}</p>
          <p>📍 {order.address}</p>
          <ul>{order.items.map(line => <li key={line.id}>{line.qty} × {line.name}{line.unit ? ` (${line.unit})` : ""} — {rupee(line.amount)}</li>)}</ul>
          {order.deliveryFee > 0 && <p className={styles.small}>Delivery {rupee(order.deliveryFee)}</p>}
          <div className={styles.orderActions}>
            {STATUS.map(s => <button key={s.key} type="button" aria-pressed={order.status === s.key} onClick={() => void setStatus(order, s.key)}>{s.label}</button>)}
            {to && <a href={`https://wa.me/${to}`} target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>}
            {order.phone && <a href={`tel:${order.phone}`}>📞 Call</a>}
          </div>
        </article>;
      })}
  </section>;
}

function ShopTab({ shop, reload }: { shop: DukaanShop; reload: (refresh?: boolean) => Promise<void> }) {
  const [form, setForm] = useState({ ...shop, deliveryFee: String(shop.deliveryFee), freeDeliveryFrom: String(shop.freeDeliveryFrom), minOrder: String(shop.minOrder) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const set = (changes: Partial<typeof form>) => { setForm(current => ({ ...current, ...changes })); setSaved(false); };
  const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (form.slug !== shop.slug && !window.confirm(`Dukaan ka link badal kar invoicewala.shop/shop/${form.slug} karein?\n\nPurana link aur chhapa hua QR naye link par le jayenge. Phir bhi naya QR download karke laga dena behtar hai.`)) return;
    setBusy(true); setError("");
    try {
      await api("/dukaan/shop", { method: "PUT", body: JSON.stringify({ ...form, deliveryFee: num(form.deliveryFee), freeDeliveryFrom: num(form.freeDeliveryFrom), minOrder: num(form.minOrder) }) });
      await reload(); setSaved(true);
    } catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }
  return <section className={styles.card}>
    <h2>Dukaan ki jaankari</h2>
    <form className={styles.form} onSubmit={save}>
      <label className={styles.field}>Dukaan ka naam<input required maxLength={120} value={form.name} onChange={e => set({ name: e.target.value })} /></label>
      <label className={styles.field}>Dukaan ka link<input maxLength={60} value={form.slug} onChange={e => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /><small>invoicewala.shop/shop/{form.slug || "…"} · link badla to purana link bhi naye par le jayega</small></label>
      <label className={styles.field}>WhatsApp number (order isi par aayenge)<input required inputMode="tel" maxLength={14} value={form.whatsapp} onChange={e => set({ whatsapp: e.target.value })} /></label>
      <label className={styles.field}>Pata<input maxLength={300} value={form.address} onChange={e => set({ address: e.target.value })} /></label>
      <div className={styles.row3}>
        <label className={styles.field}>Khulne ka samay<input type="time" value={form.openTime} onChange={e => set({ openTime: e.target.value })} /></label>
        <label className={styles.field}>Band hone ka<input type="time" value={form.closeTime} onChange={e => set({ closeTime: e.target.value })} /></label>
        <label className={styles.field}>Delivery kitni der mein<input maxLength={40} value={form.deliveryTime} onChange={e => set({ deliveryTime: e.target.value })} placeholder="30-45 min" /></label>
      </div>
      <div className={styles.row3}>
        <label className={styles.field}>Delivery charge (₹)<input inputMode="numeric" value={form.deliveryFee} onChange={e => set({ deliveryFee: e.target.value.replace(/\D/g, "") })} /><small>0 = free</small></label>
        <label className={styles.field}>Itne ke upar free (₹)<input inputMode="numeric" value={form.freeDeliveryFrom} onChange={e => set({ freeDeliveryFrom: e.target.value.replace(/\D/g, "") })} /><small>0 = kabhi nahi</small></label>
        <label className={styles.field}>Kam se kam order (₹)<input inputMode="numeric" value={form.minOrder} onChange={e => set({ minOrder: e.target.value.replace(/\D/g, "") })} /></label>
      </div>
      <label className={styles.field}>UPI ID <small>(zaroori nahi; ho to grahak UPI se bhi pay kar payega)</small><input maxLength={80} value={form.upiId} onChange={e => set({ upiId: e.target.value.trim() })} placeholder="9876543210@ybl" /></label>
      <label className={styles.toggle}><input type="checkbox" checked={form.published} onChange={e => set({ published: e.target.checked })} /> Dukaan chalu hai (grahak order kar sakte hain)</label>
      {error && <div className={styles.error}>{error}</div>}
      {saved && <div className={styles.ok}>✓ Save ho gaya</div>}
      <button className={styles.primary} disabled={busy}>{busy ? "Save ho raha hai…" : "Save karein"}</button>
    </form>
  </section>;
}

function PlanTab({ subscription, reload }: { subscription: DukaanSubscription & { billingLive?: boolean }; reload: (refresh?: boolean) => Promise<void> }) {
  const [busy, setBusy] = useState<string>("");
  const [error, setError] = useState("");
  const paid = subscription.status === "active" || subscription.status === "authenticated";
  async function subscribe(planKey: "monthly" | "yearly") {
    setBusy(planKey); setError("");
    try {
      const { checkoutUrl } = await api<{ checkoutUrl: string }>("/dukaan/billing/subscribe", { method: "POST", body: JSON.stringify({ planKey }) });
      window.location.href = checkoutUrl;
    } catch (err) { setError(message(err)); setBusy(""); }
  }
  return <section className={styles.card}>
    <h2>Aapka plan</h2>
    {paid ? <p>✅ Plan chalu hai ({subscription.planKey === "yearly" ? `₹${DUKAAN_PRICE.yearly}/saal` : `₹${DUKAAN_PRICE.monthly}/mahina`}). {subscription.paidUntil ? `Agla payment: ${new Date(subscription.paidUntil).toLocaleDateString("en-IN")}` : ""}</p>
      : !subscription.billingLive ? <>
        <p>🎉 Abhi aapki dukaan <b>free</b> chal rahi hai. Online payment shuru hone par {DUKAAN_PRICE.trialDays} din ka free trial milega, uske baad yeh plan:</p>
        <div className={styles.plans}>
          <div className={styles.plan}><span>Mahina</span><b>₹{DUKAAN_PRICE.monthly}</b><small className={styles.small}>har mahine UPI autopay se</small></div>
          <div className={`${styles.plan} ${styles.best}`}><span>Saal · sabse sasta</span><b>₹{DUKAAN_PRICE.yearly}</b><small className={styles.small}>₹{Math.round(DUKAAN_PRICE.yearly / 12)}/mahina padta hai · 2 mahine free</small></div>
        </div>
      </>
      : subscription.hasAccess ? <p>Free trial: <b>{subscription.trialDaysLeft} din baaki</b>. Trial ke baad dukaan chalti rahe, iske liye plan le lijiye.</p>
      : <p className={styles.error}>Free trial khatam ho gaya, isliye grahak abhi order nahi kar pa rahe. Plan lete hi dukaan turant chalu ho jayegi.</p>}
    {!paid && subscription.billingLive && <div className={styles.plans}>
      <div className={styles.plan}><span>Mahina</span><b>₹{DUKAAN_PRICE.monthly}</b><small className={styles.small}>har mahine UPI autopay se</small>
        <button type="button" className={styles.primary} disabled={Boolean(busy)} onClick={() => void subscribe("monthly")}>{busy === "monthly" ? "Khul raha hai…" : "Ye plan lein"}</button></div>
      <div className={`${styles.plan} ${styles.best}`}><span>Saal · sabse sasta</span><b>₹{DUKAAN_PRICE.yearly}</b><small className={styles.small}>₹{Math.round(DUKAAN_PRICE.yearly / 12)}/mahina padta hai · 2 mahine free</small>
        <button type="button" className={`${styles.primary} ${styles.green}`} disabled={Boolean(busy)} onClick={() => void subscribe("yearly")}>{busy === "yearly" ? "Khul raha hai…" : "Ye plan lein"}</button></div>
    </div>}
    {error && <div className={styles.error}>{error}</div>}
    {subscription.subscriptionId && !paid && <button type="button" className={styles.ghost} style={{ marginTop: 10 }} onClick={() => void reload(true)}>Payment kar diya? Status dobara dekhein</button>}
  </section>;
}
