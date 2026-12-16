"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronDown, ListPlus, IndianRupee, Search, ImagePlus, LockKeyhole, Pencil, Plus, ArrowLeft, ArrowRight, ArrowUpRight, ClipboardList, CreditCard, LayoutDashboard, LogOut, Menu, Package, QrCode, Settings, Store, X } from "lucide-react";
import ShopPoster from "./ShopPoster";
import { ApiError, api, clearSession, getToken, setSession } from "@/lib/api";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import {
  CATEGORIES, DUKAAN_PRICE, STARTER_ITEMS, rupee, shopLink,
  type DukaanItem, type DukaanItemInput, type DukaanOrder, type DukaanShop, type DukaanSubscription,
} from "@/lib/dukaan";
import { DukaanAccount, DukaanBrand, DukaanEmailForm } from "./DukaanAccount";
import Storefront, { ShopPhoto } from "./Storefront";
import { useDialogFocus } from "./useDialogFocus";
import styles from "./dashboard.module.css";

type Me = { shop: DukaanShop | null; items: DukaanItem[]; subscription: (DukaanSubscription & { billingLive?: boolean }) | null; orders?: { total: number; new: number } };
const sections = {
  overview: { title: "Overview", description: "Dukaan ka status, link aur QR code", icon: LayoutDashboard },
  items: { title: "Saaman", description: "Catalog, rate aur stock sambhaliye", icon: Package },
  sharing: { title: "Link aur QR", description: "Storefront WhatsApp par bhejein ya counter par QR lagaiye", icon: QrCode },
  orders: { title: "Orders", description: "Grahakon ke orders dekhein aur sambhaliye", icon: ClipboardList },
  shop: { title: "Shop settings", description: "Dukaan ki details, delivery aur UPI", icon: Settings },
  plan: { title: "Plan", description: "Apni dukaan ka plan dekhein", icon: CreditCard },
};
type Tab = keyof typeof sections;
const phoneTabs = [
  ["overview", "Home"], ["items", "Saaman"], ["orders", "Orders"],
  ["sharing", "Link & QR"], ["shop", "Settings"],
] as const;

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
  const [loaded, setLoaded] = useState<{ token: string; me: Me } | null>(null);
  const [loadError, setLoadError] = useState<{ token: string; message: string } | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const me = loaded?.token === token ? loaded.me : null;
  const error = loadError?.token === token ? loadError.message : "";

  const load = useCallback(async (refresh = false) => {
    const requestToken = getToken();
    if (!requestToken) return;
    try {
      const me = await api<Me>(`/dukaan/me${refresh ? "?refresh=1" : ""}`);
      if (getToken() !== requestToken) return;
      setLoaded({ token: requestToken, me });
      setLoadError(null);
      setNeedsSignIn(false);
    } catch (err) {
      if (getToken() !== requestToken) return;
      if (err instanceof ApiError && err.status === 401) {
        setNeedsSignIn(true);
        setLoaded(null);
        clearSession();
        return;
      }
      setLoadError({ token: requestToken, message: message(err) });
    }
  }, []);

  useEffect(() => { if (token) void Promise.resolve().then(() => load(true)); }, [token, load]);

  function logout() {
    setNeedsSignIn(false);
    setLoaded(null);
    setLoadError(null);
    clearSession();
  }

  if (token && me?.shop) {
    return <div className={`${styles.root} kirana-demo-root`}>
      <Manage key={token} me={{ ...me, shop: me.shop }} reload={load} onLogout={logout} loadError={error} />
    </div>;
  }

  return <main className={`${styles.root} ${styles.account} kirana-demo-root`}>
    <header className={styles.bar}><div className={`${styles.wrap} ${styles.barIn}`}>
      <DukaanBrand />
      <div className={styles.barRight}>
        {token ? <Link className={styles.ghost} href="/dashboard">InvoiceWala</Link> : <Link className={styles.ghost} href="/demo/kirana">Demo dukaan</Link>}
        {token && <button type="button" className={styles.ghost} onClick={logout}>Logout</button>}
      </div>
    </div></header>
    <div className={styles.wrap}>
      {token === null ? <p className={styles.empty}>Khul raha hai…</p>
        : !token ? <Landing needsSignIn={needsSignIn} />
        : error ? <div className={styles.error}>{error} <button type="button" className={styles.ghost} onClick={() => void load()}>Dobara</button></div>
        : !me ? <p className={styles.empty}>Aapki dukaan khul rahi hai…</p>
        : <Setup onDone={() => void load()} />}
    </div>
  </main>;
}

/** Instagram, Facebook and similar in-app browsers: Google refuses sign-in inside them. */
const inAppBrowser = () => typeof navigator !== "undefined" && /Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|Twitter/i.test(navigator.userAgent);
const isAndroid = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

function Landing({ needsSignIn }: { needsSignIn: boolean }) {
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const googleAvailable = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
  // The user agent is only needed once the signed-out screen renders in the browser.
  const [inApp] = useState(inAppBrowser);

  async function authenticate(method: "login" | "signup" | "google", fields: Record<string, FormDataEntryValue | null>) {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ token: string; user: unknown }>(`/auth/${method}`, { method: "POST", body: JSON.stringify(fields) });
      setSession(data.token, data.user);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    void authenticate(signup ? "signup" : "login", {
      email: fields.get("email"),
      password: fields.get("password"),
      ...(signup ? { name: fields.get("name") } : {}),
    });
  }

  function switchMode(next: boolean) {
    setSignup(next);
    setError("");
  }

  return <DukaanAccount>
    <section className={styles.loginCard}>
      <h2>{signup ? "Apna account banaiye" : needsSignIn ? "Dobara login karein" : "Dukaan mein login karein"}</h2>
      {needsSignIn && !signup && <p className={styles.sessionNotice} role="status">Aapka session ab valid nahi hai. Usi account se login karke apni dukaan par wapas jaayein.</p>}
      <div className={styles.accountSwitch} role="group" aria-label="Dukaan account">
        <button type="button" aria-pressed={signup} disabled={busy} onClick={() => switchMode(true)}>Naya account</button>
        <button type="button" aria-pressed={!signup} disabled={busy} onClick={() => switchMode(false)}>Login</button>
      </div>
      {googleAvailable && <>
        {inApp ? <p className={styles.inAppNote}>
          Instagram ya Facebook ke andar email se login karein.
          {isAndroid() && <a className={styles.ghost} href="intent://invoicewala.shop/dukaan#Intent;scheme=https;package=com.android.chrome;end">Chrome mein kholein</a>}
        </p> : <>
          <GoogleSignInButton disabled={busy} onCredential={credential => authenticate("google", { credential })} />
          <div className={styles.or}>ya email se</div>
        </>}
      </>}
      <DukaanEmailForm signup={signup} busy={busy} error={error} onSubmit={submit} />
    </section>
  </DukaanAccount>;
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
      onDone();
    } catch (err) { setError(message(err)); setBusy(false); }
  }
  return <DukaanAccount setup><section className={styles.loginCard}>
    <h2>Dukaan ki details</h2>
    <p className={styles.small}>Bas teen cheezein. Baaki sab baad mein badal sakte hain.</p>
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.field}>Dukaan ka naam<input required minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Jaise: Sharma Kirana Store" /></label>
      <label className={styles.field}>Dukaan ka WhatsApp number<input required inputMode="tel" maxLength={14} value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="10 digit mobile number" /></label>
      <label className={styles.field}>Dukaan ka pata<input maxLength={300} value={address} onChange={e => setAddress(e.target.value)} placeholder="Jaise: Main Bazaar, Gali no. 3" /></label>
      {error && <div className={styles.error}>{error}</div>}
      <button className={styles.primary} disabled={busy}>{busy ? "Bana rahe hain…" : "Dukaan banayein →"}</button>
    </form>
  </section></DukaanAccount>;
}

function Manage({ me, reload, onLogout, loadError }: { me: Me & { shop: DukaanShop }; reload: (refresh?: boolean) => Promise<void>; onLogout: () => void; loadError: string }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [preview, setPreview] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  useEffect(() => {
    if (menuOpen) navigation.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus();
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
    menuToggle.current?.focus();
  }
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 761px)");
    function syncMenu() { if (desktop.matches) setMenuOpen(false); }
    desktop.addEventListener("change", syncMenu);
    return () => desktop.removeEventListener("change", syncMenu);
  }, []);
  const active = sections[tab];
  const ActiveIcon = active.icon;
  const { shop, subscription } = me;
  const link = shopLink(shop.slug);
  const [copyMessage, setCopyMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function publish(published: boolean) {
    setBusy(true); setError("");
    try { await api("/dukaan/shop", { method: "PUT", body: JSON.stringify({ ...shop, published }) }); await reload(); }
    catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopyMessage("Link copy ho gaya.");
    } catch {
      setCopyMessage("Copy nahi hua. Link ko select karke copy karein.");
    }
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
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) await reload();
      }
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
  const hasStock = me.items.some(item => item.inStock);
  const readyToOrder = shop.published && !(subscription?.billingLive && !subscription.hasAccess);
  const steps = [
    { label: "Dukaan ki details", done: true },
    { label: "Saaman aur rates", done: hasStock },
    { label: "Dukaan chalu", done: shop.published },
    { label: "Pehla order", done: (me.orders?.total ?? 0) > 0 },
  ];
  const trialLeft = subscription && !subscription.canUploadPhotos && subscription.billingLive ? subscription.trialDaysLeft : null;

  if (preview) return <Storefront
    shop={subscription?.canUploadPhotos ? shop : { ...shop, logo: "", cover: "" }}
    items={me.items.filter(item => item.inStock).map(item => subscription?.canUploadPhotos ? item : { ...item, photo: "" })}
    preview
    top={<div className={styles.previewBar}><strong>Storefront preview</strong><button className={styles.ghost} type="button" onClick={() => setPreview(false)}>Dashboard par wapas</button></div>}
  />;

  return <div className={styles.workspace}>
    <aside id="dukaan-sidebar" className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""}`}
      onKeyDown={event => { if (menuOpen && event.key === "Escape") closeMenu(); }}
    >
      <DukaanBrand />
      <div className={styles.shopIdentity}>
        <span className={styles.shopIcon}><Store size={19} aria-hidden="true" /></span>
        <div><strong>{shop.name}</strong><small>{shop.published ? "Online dukaan" : "Abhi band"}</small></div>
      </div>
      <nav ref={navigation} className={styles.navigation} aria-label="Dukaan">
        {Object.entries(sections).map(([key, { title, icon: Icon }]) => <button
          key={key}
          type="button"
          aria-current={tab === key ? "page" : undefined}
          onClick={() => { setTab(key as Tab); if (menuOpen) closeMenu(); }}
        >
          <Icon size={18} aria-hidden="true" />
          {title}
          {key === "orders" && newOrders > 0 && <span className={styles.badge}>{newOrders}</span>}
        </button>)}
      </nav>
      <div className={styles.sidebarFoot}>
        <Link href="/dashboard"><ArrowLeft size={17} aria-hidden="true" /> InvoiceWala</Link>
        <button type="button" onClick={onLogout}><LogOut size={17} aria-hidden="true" /> Logout</button>
      </div>
    </aside>
    {menuOpen && <button type="button" className={styles.menuScrim} tabIndex={-1} aria-label="Menu band karein" onClick={closeMenu} />}
    <div className={styles.workspaceMain}>
      <header className={styles.topbar}>
        <button type="button" ref={menuToggle} className={styles.menuButton} aria-controls="dukaan-sidebar" aria-expanded={menuOpen} aria-label={menuOpen ? "Menu band karein" : "Menu kholein"} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <span className={styles.pageIcon}><ActiveIcon size={20} aria-hidden="true" /></span>
        <div className={styles.pageTitle}><h1>{active.title}</h1><small>{shop.name}</small></div>
        {shop.published ? <a className={`${styles.ghost} ${styles.storeLink}`} inert={menuOpen} href={`/shop/${shop.slug}`} target="_blank" rel="noopener noreferrer">
          Dukaan dekhein <ArrowUpRight size={16} aria-hidden="true" />
        </a> : <button type="button" className={`${styles.ghost} ${styles.storeLink}`} inert={menuOpen} onClick={() => setPreview(true)}>Preview</button>}
      </header>
      <main className={styles.workspaceContent} inert={menuOpen}>
        {tab !== "plan" && <p className={styles.sectionDescription}>{active.description}</p>}
        {loadError && <div className={styles.refreshNotice} role="status">
          <span>Dukaan ki nayi jaankari load nahi hui.</span>
          <button type="button" className={styles.ghost} onClick={() => void reload(true)}>Dobara load karein</button>
        </div>}
        {error && <div className={styles.error} role="alert">{error}</div>}
        {tab === "overview" && <>
          <div className={styles.metrics}>
            <button type="button" onClick={() => setTab("orders")}><span>Naye orders</span><strong>{newOrders}</strong></button>
            <button type="button" onClick={() => setTab("orders")}><span>Total orders</span><strong>{me.orders?.total ?? 0}</strong></button>
            <button type="button" onClick={() => setTab("items")}><span>Stock mein</span><strong>{me.items.filter(item => item.inStock).length}</strong></button>
            <button type="button" onClick={() => setTab("sharing")}><span>Online orders</span><strong>{readyToOrder ? "Chalu" : "Band"}</strong></button>
          </div>
          {(!readyToOrder || !me.orders?.total) && <section className={`${styles.card} ${styles.nextStep}`}>
            <h2>{!hasStock ? "Saaman aur rates jodiye" : !shop.published ? "Dukaan publish karein" : readyToOrder ? "Apni dukaan share karein" : "Online orders phir se chalu karein"}</h2>
            <p>{!hasStock ? "Tayaar catalog se chunein ya apna saaman jodein." : !shop.published ? "Publish karne se pehle storefront aur rates dekh lijiye." : readyToOrder ? "Link WhatsApp par share karein ya counter ke liye QR download karein." : "Apne plan ka status dekhein."}</p>
            <ol className={styles.setupProgress}>
              {steps.map(step => <li key={step.label} data-done={step.done}><span aria-hidden="true">{step.done ? "✓" : "○"}</span> {step.label}{step.done && <span className="sr-only"> — poora</span>}</li>)}
            </ol>
            <div className={styles.toolbar}>
              {!hasStock ? <button className={styles.primary} onClick={() => setTab("items")}>Saaman jodein</button>
                : !shop.published ? <>
                  <button type="button" className={styles.ghost} onClick={() => setPreview(true)}>Storefront preview</button>
                  <button className={styles.primary} disabled={busy} onClick={() => void publish(true)}>{busy ? "Publish ho raha hai…" : "Dukaan publish karein"}</button>
                </> : <button className={styles.primary} onClick={() => setTab(readyToOrder ? "sharing" : "plan")}>{readyToOrder ? "Link aur QR dekhein" : "Plan dekhein"}</button>}
            </div>
          </section>}
          {Boolean(me.orders?.total) && <OrdersTab newCount={newOrders} onChange={() => void reload()} recent onSeeAll={() => setTab("orders")} />}
          {shop.published && subscription && !subscription.canUploadPhotos && <section className={`${styles.card} ${styles.priceCard}`}>
            <div><b>{subscription.billingLive ? trialLeft && subscription.hasAccess ? `Free trial · ${trialLeft} din baaki` : "Plan status dekhein" : "Dukaan free chal rahi hai"}</b><span>Mahina ₹{DUKAAN_PRICE.monthly} · Saal ₹{DUKAAN_PRICE.yearly}</span></div>
            <button type="button" className={styles.ghost} onClick={() => setTab("plan")}>Plan dekhein</button>
          </section>}
        </>}
        {tab === "sharing" && <section className={`${styles.card} ${styles.sharingCard}`}>
          <div className={styles.shopHead}>
            <h2>{shop.name}</h2>
            <span className={`${styles.pill} ${readyToOrder ? styles.live : styles.off}`}>{readyToOrder ? "Online orders chalu" : "Online orders band"}</span>
          </div>
          <div className={styles.linkRow}>
            <input className={styles.link} aria-label="Dukaan ka link" readOnly value={link} onFocus={event => event.currentTarget.select()} />
            <button type="button" className={styles.ghost} onClick={() => void copyLink()}>Link copy karein</button>
            <a className={styles.ghost} href={share} target="_blank" rel="noopener noreferrer">WhatsApp par share karein</a>
          </div>
          {copyMessage && <p className={styles.small} role="status">{copyMessage}</p>}
          <ShopPoster name={shop.name} slug={shop.slug} link={link} live={readyToOrder} />
        </section>}
        {tab === "items" && <ItemsTab canUploadPhotos={Boolean(subscription?.canUploadPhotos)} items={me.items} reload={reload} onReview={() => setTab("overview")} unpublished={!shop.published} />}
        {tab === "orders" && <OrdersTab newCount={newOrders} onChange={() => void reload()} />}
        {tab === "shop" && <ShopTab canUploadPhotos={Boolean(subscription?.canUploadPhotos)} shop={shop} reload={reload} />}
        {tab === "plan" && (subscription
          ? <PlanTab subscription={subscription} reload={reload} shopPublished={shop.published} onNavigate={setTab} />
          : <p className={styles.empty}>Abhi koi plan nahi hai.</p>)}
      </main>
      <nav className={styles.phoneTabs} aria-label="Dukaan shortcuts" inert={menuOpen}>
        {phoneTabs.map(([key, label]) => {
          const Icon = sections[key].icon;
          return <button key={key} type="button" aria-current={tab === key ? "page" : undefined}
            onClick={() => { setTab(key); window.scrollTo({ top: 0, behavior: "instant" }); }}>
            <Icon size={21} aria-hidden="true" />
            {label}
            {key === "orders" && newOrders > 0 && <span className={styles.badge} aria-label={`${newOrders} naye orders`}>{newOrders > 99 ? "99+" : newOrders}</span>}
          </button>;
        })}
      </nav>
    </div>
  </div>;
}

const emptyItem = (): DukaanItemInput => ({ name: "", nameHi: "", category: "Other", unit: "", price: 0, mrp: null, photo: "", emoji: "", inStock: true, sortOrder: 0 });

function ItemsTab({ canUploadPhotos, items, reload, onReview, unpublished }: { canUploadPhotos: boolean; items: DukaanItem[]; reload: (refresh?: boolean) => Promise<void>; onReview: () => void; unpublished: boolean }) {
  const [editing, setEditing] = useState<{ id?: number; item: DukaanItemInput } | null>(null);
  const [starter, setStarter] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [editingRates, setEditingRates] = useState(false);
  const categories = [...new Set(items.map(item => item.category))].sort();
  const shown = items.filter(item =>
    (!category || item.category === category)
    && (!stock || item.inStock === (stock === "in"))
    && `${item.name} ${item.nameHi}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  async function toggle(item: DukaanItem) {
    setError("");
    try { await api(`/dukaan/items/${item.id}/stock`, { method: "PATCH", body: JSON.stringify({ inStock: !item.inStock }) }); await reload(); }
    catch (err) { setError(message(err)); }
  }

  return <section className={styles.catalog}>
    <div className={styles.toolbar}>
      <button type="button" className={styles.primary} onClick={() => setEditing({ item: emptyItem() })}><Plus size={17}/>Naya saaman</button>
      <button type="button" className={styles.ghost} onClick={() => setStarter(true)} aria-label="Tayaar list se jodein"><ListPlus size={17} aria-hidden="true"/>List se jodein</button>
      {shown.length > 0 && <button type="button" className={styles.ghost} onClick={() => setEditingRates(true)}><IndianRupee size={16} aria-hidden="true"/>Rates badlein</button>}
      {unpublished && items.some(item => item.inStock) && <button type="button" className={`${styles.ghost} ${styles.review}`} onClick={onReview}>Publish review karein</button>}
    </div>
    {items.length > 0 && <div className={styles.filters}>
      <label className={`${styles.field} ${styles.catalogSearch}`}><Search size={18} aria-hidden="true"/><input aria-label="Saaman dhoondhiye" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Saaman ka naam dhoondhein" /></label>
      <label className={styles.field}>Category<select value={category} onChange={event => setCategory(event.target.value)}><option value="">Sabhi categories</option>{categories.map(value => <option key={value}>{value}</option>)}</select><ChevronDown size={16} aria-hidden="true"/></label>
      <label className={styles.field}>Stock<select value={stock} onChange={event => setStock(event.target.value)}><option value="">Sabhi</option><option value="in">Stock mein</option><option value="out">Khatam</option></select><ChevronDown size={16} aria-hidden="true"/></label>
    </div>}
    {error && <div className={styles.error}>{error}</div>}
    {!items.length && <p className={styles.empty}>Abhi koi saaman nahi. “Tayaar list se jodein” dabaiye: 40+ aam saaman ek click mein.</p>}
    {items.length > 0 && !shown.length && <p className={styles.empty}>Is filter mein saaman nahi mila.</p>}
    {shown.length > 0 && <div className={styles.listHead}><span>Saaman ({shown.length})</span><span>Rate</span><span>Stock / Edit</span></div>}
    <div className={styles.items}>
      {shown.map(item => <div key={item.id} className={`${styles.item} ${item.inStock ? "" : styles.outOfStock}`}>
        <div className={styles.itemSummary}>
          <span className={styles.thumbnail} aria-hidden="true">
            {item.emoji || <Package size={20} />}
            {canUploadPhotos && item.photo && <ShopPhoto path={item.photo} className={styles.thumbnailImage} lazy />}
          </span>
          <div className={styles.itemText}><b>{item.name}</b><small><strong>{rupee(item.price)}</strong>{[item.unit, item.category].filter(Boolean).join(" · ")}</small></div>
        </div>
        <strong className={styles.rate}>{rupee(item.price)}</strong>
        <div className={styles.itemActions}>
          <button type="button" className={styles.switch} aria-pressed={item.inStock} onClick={() => void toggle(item)} aria-label={item.name + " ka stock"} title="Stock">{item.inStock ? "Stock ✓" : "Khatam"}</button>
          <button type="button" className={styles.iconBtn} aria-label={`${item.name} badlein`} onClick={() => { const { id, ...rest } = item; setEditing({ id, item: rest }); }}><Pencil size={16}/></button>
        </div>
      </div>)}
    </div>
    {editingRates && <RateSheet items={shown} onClose={() => setEditingRates(false)} onSaved={() => reload()} />}
    {editing && <ItemSheet canUploadPhotos={canUploadPhotos} initial={editing.item} id={editing.id} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload(); }} />}
    {starter && <StarterSheet existing={items} onClose={() => setStarter(false)} onAdded={async () => { setStarter(false); await reload(); }} />}
  </section>;
}

function RateSheet({ items, onClose, onSaved }: { items: DukaanItem[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const [changes, setChanges] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useDialogFocus(true, () => { if (!busy) onClose(); });

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const edited = items.filter(item => changes[item.id] !== undefined && Number(changes[item.id]) !== item.price);
    const failed: number[] = [];
    for (const item of edited) {
      try {
        await api(`/dukaan/items/${item.id}/price`, { method: "PATCH", body: JSON.stringify({ price: Number(changes[item.id]) }) });
      } catch { failed.push(item.id); }
    }
    await onSaved();
    setBusy(false);
    if (failed.length) {
      setChanges(current => Object.fromEntries(failed.map(id => [id, current[id]])));
      setError(`${failed.length} rates save nahi hue. In rates ko dobara save karein.`);
    } else onClose();
  }

  return <div className={styles.backdrop}>
    <section ref={dialog} className={styles.sheet} role="dialog" aria-modal="true" aria-label="Rates badlein">
      <header className={styles.sheetHead}><h2>Rates badlein</h2><button type="button" className={styles.close} disabled={busy} onClick={onClose} aria-label="Band karein">×</button></header>
      <form className={styles.form} onSubmit={save}>
        {items.map(item => <label className={`${styles.field} ${styles.rateField}`} key={item.id}>
          <span>{item.name} <small>{item.unit}</small></span>
          <input aria-label={`${item.name} ka rate`} type="number" inputMode="decimal" min="0" max="1000000" step="0.01" required value={changes[item.id] ?? item.price} onChange={event => setChanges(current => ({ ...current, [item.id]: event.target.value }))} />
        </label>)}
        <div className={styles.stickyAction}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.primary} disabled={busy || !Object.keys(changes).length}>{busy ? "Save ho raha hai…" : "Rates save karein"}</button>
        </div>
      </form>
    </section>
  </div>;
}

function ItemSheet({ canUploadPhotos, initial, id, onClose, onSaved }: { canUploadPhotos: boolean; initial: DukaanItemInput; id?: number; onClose: () => void; onSaved: () => Promise<void> }) {
  const dialog = useDialogFocus(true, onClose);
  const [item, setItem] = useState(initial);
  const [price, setPrice] = useState(initial.price ? String(initial.price) : "");
  const [mrp, setMrp] = useState(initial.mrp ? String(initial.mrp) : "");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const set = (changes: Partial<DukaanItemInput>) => setItem(current => ({ ...current, ...changes }));

  async function upload(file: File) {
    if (file.size > 8 * 1024 * 1024) { setError("8 MB se chhoti photo chunein"); return; }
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
    <section ref={dialog} className={styles.sheet} role="dialog" aria-modal="true" aria-label="Saaman" onClick={e => e.stopPropagation()}>
      <header className={styles.sheetHead}><h2>{id ? "Saaman badlein" : "Naya saaman"}</h2><button type="button" className={styles.close} onClick={onClose} aria-label="Band karein">×</button></header>
      <form className={styles.form} onSubmit={save}>
        <div className={styles.itemPhoto}>
          {item.photo && canUploadPhotos
            ? <ShopPhoto path={item.photo} className={styles.photoPreview} />
            : <span className={styles.photoPlaceholder}><ImagePlus size={24} aria-hidden="true" /></span>}
          <div className={styles.photoDetails}>
            <div className={styles.photoTitle}>Saaman ki photo
              <span>{!canUploadPhotos && <LockKeyhole size={12} aria-hidden="true" />}Paid plan</span>
            </div>
            <small id="item-photo-help">{canUploadPhotos
              ? "JPG, PNG ya WebP · Max 8 MB. Photo chunne ke baad Save karein."
              : "Photo upload ke liye paid plan chahiye. Bina photo ke bhi save kar sakte hain."}</small>
            <div className={styles.photoButtons}>
              <label className={styles.ghost}>
                {item.photo && canUploadPhotos ? "Photo badlein" : "Photo upload karein"}
                <input type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="item-photo-help"
                  disabled={!canUploadPhotos || uploading || busy}
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file && canUploadPhotos) void upload(file);
                    e.target.value = "";
                  }} />
              </label>
              {canUploadPhotos && item.photo && <button type="button" disabled={uploading || busy} className={styles.ghost} onClick={() => set({ photo: "" })}>Photo hatayein</button>}
            </div>
            {uploading && <small role="status">Photo upload ho rahi hai…</small>}
          </div>
        </div>
        <label className={styles.field}>Naam<input required maxLength={120} value={item.name} onChange={e => set({ name: e.target.value })} placeholder="Jaise: Chakki Atta" /></label>
        <div className={styles.row2}>
          <label className={styles.field}><span>Hindi naam <small>(optional)</small></span><input maxLength={120} value={item.nameHi} onChange={e => set({ nameHi: e.target.value })} placeholder="चक्की आटा" /></label>
          <label className={styles.field}>Matra<input maxLength={40} value={item.unit} onChange={e => set({ unit: e.target.value })} placeholder="5 kg, 1 L, 6 pc" /></label>
        </div>
        <div className={styles.row2}>
          <label className={styles.field}>Aapka rate (₹)<input required inputMode="decimal" value={price} onChange={e => setPrice(e.target.value.replace(/[^\d.]/g, ""))} placeholder="245" /></label>
          <label className={styles.field}><span>MRP (₹) <small>(optional)</small></span><input inputMode="decimal" value={mrp} onChange={e => setMrp(e.target.value.replace(/[^\d.]/g, ""))} placeholder="275" /></label>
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
  const dialog = useDialogFocus(true, onClose);
  const have = useMemo(() => new Set(existing.map(item => item.name.toLowerCase())), [existing]);
  const options = STARTER_ITEMS.filter(item => !have.has(item.name.toLowerCase()));
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [prices, setPrices] = useState<Record<string, string>>(() => Object.fromEntries(options.map(item => [item.name, String(item.price)])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const chosen = options.filter(item => picked[item.name]);
  const [reviewed, setReviewed] = useState(false);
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
    <section ref={dialog} className={styles.sheet} role="dialog" aria-modal="true" aria-label="Tayaar saaman" onClick={e => e.stopPropagation()}>
      <header className={styles.sheetHead}><h2>Tayaar saaman 📋</h2><button type="button" className={styles.close} onClick={onClose} aria-label="Band karein">×</button></header>
      <p className={styles.small}>Suggested rates diye gaye hain. Saaman chuniye aur add karne se pehle har rate check karein.</p>
      {!options.length && <p className={styles.empty}>Saara tayaar saaman jud chuka hai 👍</p>}
      {options.length > 0 && <button type="button" className={styles.ghost} onClick={() => { setReviewed(false); setPicked(Object.fromEntries(options.map(item => [item.name, chosen.length < options.length]))); }}>{chosen.length < options.length ? "✓ Sab chunein" : "Sab hatayein"}</button>}
      <div className={styles.pickList}>
        {groups.map(group => <div key={group.label}>
          <div className={styles.pickCat}>{group.emoji} {group.label}</div>
          {group.items.map(item => <label key={item.name} className={styles.pick}>
            <input type="checkbox" checked={Boolean(picked[item.name])} onChange={e => { setReviewed(false); setPicked(p => ({ ...p, [item.name]: e.target.checked })); }} />
            <span aria-hidden="true" style={{ fontSize: 24 }}>{item.emoji}</span>
            <span><b>{item.name}</b><br /><small>{item.unit}</small></span>
            <input type="number" inputMode="decimal" min={0} aria-label={`${item.name} ka rate`} value={prices[item.name] ?? ""} onChange={e => { setReviewed(false); setPrices(p => ({ ...p, [item.name]: e.target.value })); setPicked(p => ({ ...p, [item.name]: true })); }} />
          </label>)}
        </div>)}
      </div>
      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.stickyAction}>{chosen.length > 0 && <label className={styles.toggle}><input type="checkbox" checked={reviewed} onChange={event => setReviewed(event.target.checked)} /> Maine chune hue saaman ke rates check kar liye hain</label>}<button type="button" className={styles.primary} style={{ width: "100%" }} disabled={busy || !chosen.length || !reviewed} onClick={() => void add()}>{busy ? "Jod rahe hain…" : `${chosen.length} saaman jodein`}</button></div>
    </section>
  </div>;
}

const STATUS: Array<{ key: DukaanOrder["status"]; label: string }> = [
  { key: "new", label: "Naya" }, { key: "accepted", label: "Pakka" }, { key: "delivered", label: "Pahuncha diya" }, { key: "cancelled", label: "Radd" },
];

function OrdersTab({ newCount, onChange, recent = false, onSeeAll }: { newCount: number; onChange: () => void; recent?: boolean; onSeeAll?: () => void }) {
  const [orders, setOrders] = useState<DukaanOrder[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | DukaanOrder["status"]>("all");
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState<number | null>(null);
  const orderTrigger = useRef<HTMLButtonElement | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const dialog = useDialogFocus(opened !== null, () => { if (!busy) setOpened(null); }, orderTrigger);
  const selected = orders?.find(order => order.id === opened);
  const load = useCallback(async () => {
    try { setOrders((await api<{ items: DukaanOrder[] }>("/dukaan/orders")).items); setError(""); }
    catch (err) { setError(message(err)); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [newCount, load]);
  useEffect(() => {
    const again = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", again);
    return () => document.removeEventListener("visibilitychange", again);
  }, [load]);

  async function setStatus(order: DukaanOrder, status: DukaanOrder["status"]) {
    setBusy(true);
    try {
      await api(`/dukaan/orders/${order.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setConfirmCancel(false);
      await load();
      onChange();
    }
    catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }

  const shown = recent ? orders?.slice(0, 4) : orders?.filter(order =>
    (filter === "all" || order.status === filter)
    && `${order.orderNo} ${order.name} ${order.phone}`.toLowerCase().includes(query.trim().toLowerCase().replace(/^#/, ""))
  );
  const to = selected?.phone.length === 10 ? `91${selected.phone}` : selected?.phone;
  const statusLabel = (status: DukaanOrder["status"]) => STATUS.find(item => item.key === status)?.label;

  return <section className={styles.card}>
    <div className={styles.queueHeading}>
      <h2>{recent ? "Recent orders" : "Order queue"}</h2>
      {recent ? <button type="button" className={styles.ghost} onClick={onSeeAll}>Sabhi orders dekhein</button>
        : <button type="button" className={styles.ghost} onClick={() => void load()}>Refresh</button>}
    </div>
    {!recent && <div className={styles.filters}>
      <label className={styles.field}>Order search<input type="search" placeholder="Order number, naam ya mobile" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label className={styles.field}>Status<select value={filter} onChange={event => setFilter(event.target.value as typeof filter)}><option value="all">Sabhi orders</option>{STATUS.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
    </div>}
    {error && opened === null && <p className={styles.error} role="alert">{error}</p>}
    {shown === undefined ? !error && <p className={styles.empty} role="status">Orders load ho rahe hain…</p>
      : shown.length === 0 ? <p className={styles.empty}>{orders?.length ? "Is filter mein koi order nahi mila." : "Abhi koi order nahi aaya. Dukaan ka link grahakon ke saath share karein."}</p>
      : <div className={styles.queue} inert={opened !== null}>{shown.map(order => <button type="button" key={order.id} className={styles.queueRow} onClick={event => { orderTrigger.current = event.currentTarget; setConfirmCancel(false); setOpened(order.id); }}>
          <span><strong>#{order.orderNo} · {order.name}</strong><small>{new Date(order.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {order.payment === "upi" ? "UPI" : "Cash"}</small></span>
          <span className={`${styles.pill} ${order.status === "delivered" ? styles.live : order.status === "new" ? styles.warn : styles.off}`}>{statusLabel(order.status)}</span>
          <strong>{rupee(order.total)}</strong>
        </button>)}</div>}
    {selected && <div className={styles.backdrop}>
      <section ref={dialog} className={styles.sheet} role="dialog" aria-modal="true" aria-label={`Order #${selected.orderNo}`}>
        <header className={styles.sheetHead}><h2>Order #{selected.orderNo}</h2><button type="button" className={styles.close} disabled={busy} aria-label="Band karein" onClick={() => setOpened(null)}>×</button></header>
        <div className={styles.order}>
          <div className={styles.orderTop}><b>{selected.name}</b><span className={styles.pill}>{statusLabel(selected.status)}</span></div>
          <p>{selected.address}</p>
          <ul>{selected.items.map(line => <li key={line.id}>{line.qty} × {line.name}{line.unit ? ` (${line.unit})` : ""} · {rupee(line.amount)}</li>)}</ul>
          {selected.deliveryFee > 0 && <p>Delivery · {rupee(selected.deliveryFee)}</p>}
          <p><strong>Total · {rupee(selected.total)}</strong> · {selected.payment === "upi" ? "UPI chuna gaya" : "Cash on delivery"}</p>
          {selected.payment === "upi" && <p className={styles.small}>Payment apne UPI app mein check karein.</p>}
        </div>
        <div className={styles.toolbar}>
          {selected.status === "new" && <button type="button" className={styles.primary} disabled={busy} onClick={() => void setStatus(selected, "accepted")}>Order pakka karein</button>}
          {selected.status === "accepted" && <button type="button" className={styles.primary} disabled={busy} onClick={() => void setStatus(selected, "delivered")}>Pahuncha diya</button>}
          {(selected.status === "new" || selected.status === "accepted") && <button type="button" className={`${styles.ghost} ${styles.danger}`} disabled={busy} onClick={() => setConfirmCancel(true)}>Order radd karein</button>}
          {to && <a className={styles.ghost} href={`https://wa.me/${to}?text=${encodeURIComponent(`Aapka order #${selected.orderNo} · ${statusLabel(selected.status)}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          {selected.phone && <a className={styles.ghost} href={`tel:${selected.phone}`}>Call karein</a>}
        </div>
        {confirmCancel && <div className={styles.inAppNote} role="group" aria-label="Order radd karne ki confirmation">
          <b>Order #{selected.orderNo} radd karein?</b>
          <div className={styles.toolbar}>
            <button type="button" className={styles.ghost} disabled={busy} onClick={() => setConfirmCancel(false)}>Order chalu rakhein</button>
            <button type="button" className={`${styles.ghost} ${styles.danger}`} disabled={busy} onClick={() => void setStatus(selected, "cancelled")}>Haan, radd karein</button>
          </div>
        </div>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </section>
    </div>}
  </section>;
}

function ShopTab({ canUploadPhotos, shop, reload }: { canUploadPhotos: boolean; shop: DukaanShop; reload: (refresh?: boolean) => Promise<void> }) {
  const [form, setForm] = useState({ ...shop, deliveryFee: String(shop.deliveryFee), freeDeliveryFrom: String(shop.freeDeliveryFrom), minOrder: String(shop.minOrder) });
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const set = (changes: Partial<typeof form>) => { setForm(current => ({ ...current, ...changes })); setSaved(false); };
  const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));
  async function uploadBranding(field: "logo" | "cover", file: File) {
    if (file.size > 8 * 1024 * 1024) { setError("8 MB se chhoti photo chunein"); return; }
    setUploading(true); setError("");
    try {
      const body = new FormData(); body.append("photo", file);
      const result = await api<{ photo: string }>("/dukaan/photos", { method: "POST", body });
      set({ [field]: result.photo });
    } catch (err) { setError(message(err)); }
    finally { setUploading(false); }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (uploading || busy) return;
    if (form.slug !== shop.slug && !window.confirm(`Dukaan ka link badal kar invoicewala.shop/shop/${form.slug} karein?\n\nPurana link aur chhapa hua QR naye link par le jayenge. Phir bhi naya QR download karke laga dena behtar hai.`)) return;
    setBusy(true); setError("");
    try {
      await api("/dukaan/shop", { method: "PUT", body: JSON.stringify({ ...form, deliveryFee: num(form.deliveryFee), freeDeliveryFrom: num(form.freeDeliveryFrom), minOrder: num(form.minOrder) }) });
      await reload(); setSaved(true);
    } catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }
  return <section className={`${styles.card} ${styles.settings}`}>
    <h2>Dukaan ki jaankari</h2>
    <form className={styles.form} onSubmit={save}>
      <fieldset className={styles.settingsGroup}>
        <legend>Profile aur storefront</legend>
        <p className={canUploadPhotos ? styles.small : styles.planNote}>{canUploadPhotos ? "JPG, PNG ya WebP · max 8 MB. Photo chunne ke baad Save karein." : "Dukaan ka logo aur cover photo paid plan mein milte hain."}</p>
        {canUploadPhotos && (["logo", "cover"] as const).map(field => <div key={field} className={styles.field}>
          <span>{field === "logo" ? "Dukaan ka logo" : "Dukaan ki cover photo"}</span>
          <ShopPhoto path={form[field]} className={field === "logo" ? styles.photoPreview : styles.coverPreview} />
          <input aria-label={field === "logo" ? "Dukaan logo upload" : "Dukaan cover upload"} type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || busy} onChange={event => { const file = event.target.files?.[0]; if (file) void uploadBranding(field, file); event.target.value = ""; }} />
          {form[field] && <button type="button" className={styles.ghost} disabled={uploading || busy} onClick={() => set({ [field]: "" })}>Photo hatayein</button>}
        </div>)}
        {uploading && <p role="status" className={styles.small}>Photo upload ho rahi hai…</p>}

        <label className={styles.field}>Dukaan ka naam<input required maxLength={120} value={form.name} onChange={e => set({ name: e.target.value })} /></label>
        <label className={styles.field}>Dukaan ka link<input maxLength={60} value={form.slug} onChange={e => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /><small>invoicewala.shop/shop/{form.slug || "…"} · link badla to purana link bhi naye par le jayega</small></label>
        <label className={styles.field}>Dukaan ka WhatsApp number<input required inputMode="tel" maxLength={14} value={form.whatsapp} onChange={e => set({ whatsapp: e.target.value })} /></label>
        <label className={styles.field}>Pata<input maxLength={300} value={form.address} onChange={e => set({ address: e.target.value })} /></label>
      </fieldset>
      <fieldset className={styles.settingsGroup}>
        <legend>Timings aur delivery</legend>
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
      </fieldset>
      <fieldset className={styles.settingsGroup}>
        <legend>Payments aur order status</legend>
        <label className={styles.field}>UPI ID <small>(zaroori nahi; ho to grahak UPI se bhi pay kar payega)</small><input maxLength={80} value={form.upiId} onChange={e => set({ upiId: e.target.value.trim() })} placeholder="9876543210@ybl" /></label>
        <label className={styles.toggle}><input type="checkbox" checked={form.published} onChange={e => set({ published: e.target.checked })} /> Dukaan chalu hai (grahak order kar sakte hain)</label>
      </fieldset>
      {error && <div className={styles.error}>{error}</div>}
      {saved && <div className={styles.ok} role="status">✓ Save ho gaya</div>}
      <div className={styles.settingsActions}><button className={styles.primary} disabled={busy || uploading}>{busy ? "Save ho raha hai…" : "Save karein"}</button></div>
    </form>
  </section>;
}

const billingOptions = [
  { key: "monthly", name: "Monthly", price: DUKAAN_PRICE.monthly, interval: "mahina", detail: "Har mahine bill hoga." },
  { key: "yearly", name: "Yearly", price: DUKAAN_PRICE.yearly, interval: "saal", detail: `Lagbhag ₹${Math.round(DUKAAN_PRICE.yearly / 12)}/mahina.` },
] as const;
type BillingOption = (typeof billingOptions)[number]["key"];

function PlanTab({ subscription, reload, shopPublished, onNavigate }: {
  subscription: DukaanSubscription & { billingLive?: boolean };
  reload: (refresh?: boolean) => Promise<void>;
  shopPublished: boolean;
  onNavigate: (tab: Tab) => void;
}) {
  const [busy, setBusy] = useState<BillingOption | null>(null);
  const [error, setError] = useState("");
  const paid = subscription.canUploadPhotos;
  const complimentary = subscription.status === "complimentary";
  const pending = !paid && ["authenticated", "pending", "active"].includes(subscription.status);
  const earlyAccess = !paid && !subscription.billingLive;
  const hasAccess = earlyAccess || subscription.hasAccess;
  const currentPlan = billingOptions.find(option => option.key === subscription.planKey);
  const title = complimentary && !paid ? "Access khatam" : pending ? "Payment pending" : paid ? currentPlan ? `${currentPlan.name} plan` : "Paid plan" : earlyAccess ? "Free access" : hasAccess ? "Free trial" : "Free trial khatam";
  const paidUntil = subscription.paidUntil ? new Date(subscription.paidUntil) : null;
  const date = paidUntil && Number.isFinite(paidUntil.getTime()) ? new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
  }).format(paidUntil) : null;
  const billingNote = complimentary ? paid ? `Complimentary access ${date ?? ""} tak hai. Koi auto-debit nahi hoga.` : "Complimentary access khatam ho gaya. Orders ke liye plan chunein."
    : pending ? "Payment confirm hone par plan chalu hoga. Dobara payment na karein." : paid ? date ? `Paid access ${date} tak hai.` : "Aapka subscription record ho gaya hai."
    : earlyAccess ? `Paid plans launch hone par ${DUKAAN_PRICE.trialDays} din ka free trial milega.`
    : hasAccess ? "15 din ka trial khatam hone par bina paid plan ke online orders band ho jayenge."
    : "Online orders dobara lene ke liye plan chunein.";
  const savings = DUKAAN_PRICE.monthly * 12 - DUKAAN_PRICE.yearly;

  useEffect(() => {
    // Back from hosted checkout can restore a frozen page without remounting it.
    const onReturn = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setBusy(null);
        void reload(true);
      }
    };
    window.addEventListener("pageshow", onReturn);
    return () => window.removeEventListener("pageshow", onReturn);
  }, [reload]);

  async function subscribe(planKey: BillingOption) {
    setBusy(planKey);
    setError("");
    try {
      const { checkoutUrl } = await api<{ checkoutUrl: string }>("/dukaan/billing/subscribe", { method: "POST", body: JSON.stringify({ planKey }) });
      if (!checkoutUrl) throw new Error("Checkout link nahi mila.");
      window.location.assign(checkoutUrl);
    } catch (err) {
      setError(message(err));
      setBusy(null);
    }
  }

  return <div className={styles.billingWorkspace}>
    <section className={styles.billingSummary} data-state={paid ? "paid" : !hasAccess ? "expired" : "trial"} aria-labelledby="current-plan">
      <div className={styles.billingOverview}>
        <span className={styles.billingIcon}><CreditCard size={23} aria-hidden="true" /></span>
        <div>
          <p className={styles.currentPlanLabel}>Aapka current plan</p>
          <h2 id="current-plan">{title}</h2>
          <p>{billingNote}</p>
          {subscription.subscriptionId && !paid && <button type="button" className={styles.ghost} onClick={() => void reload(true)}>Payment status check karein</button>}
        </div>
      </div>
      <dl className={styles.billingFacts}>
        <div>
          <dt>{paid ? complimentary ? "Abhi ka charge" : "Plan ka rate" : earlyAccess ? "Abhi ka charge" : "Trial status"}</dt>
          <dd>{paid ? complimentary ? "₹0" : currentPlan ? `₹${currentPlan.price}/${currentPlan.interval}` : "Paid" : earlyAccess ? "₹0" : hasAccess ? `${subscription.trialDaysLeft} din baaki` : "Khatam"}</dd>
        </div>
        <div>
          <dt>Photo uploads</dt>
          <dd>{subscription.canUploadPhotos ? "Chalu" : "Paid plan"}</dd>
        </div>
        <div>
          <dt>Online orders</dt>
          <dd><span className={`${styles.billingDot} ${shopPublished && hasAccess ? styles.billingDotLive : ""}`} aria-hidden="true" />{shopPublished && hasAccess ? "Chalu" : "Band"}</dd>
        </div>
      </dl>
    </section>

    {!pending && <section className={styles.billingOptions} aria-labelledby="billing-options">
      <div className={styles.billingHeading}>
        <div><h2 id="billing-options">{paid ? "Aapka plan" : "Apna plan chunein"}</h2>
          <p>{earlyAccess ? "Billing abhi shuru nahi hui." : paid ? "Plan mein shamil suvidhayein" : "Payment hote hi plan shuru hoga aur bacha hua trial khatam ho jayega."}</p>
        </div>
        {!earlyAccess && <span className={styles.secure}><LockKeyhole size={14} />Secure payments by Razorpay</span>}
      </div>
      <div className={styles.billingGrid}>
        {billingOptions.map(option => {
          const yearly = option.key === "yearly";
          const mine = paid && subscription.planKey === option.key;
          return <article key={option.key} className={styles.billingOption} data-yearly={yearly} data-mine={mine}>
            {mine ? <b className={styles.ribbon}>✓ Current plan</b> : yearly && <b className={styles.ribbon}>★ Best value</b>}
            <h3>{option.name}</h3>
            <p className={styles.billingPrice}><strong>₹{option.price}</strong><span>/ {option.interval}</span></p>
            <p className={styles.planSub}>{option.detail}{yearly && <span className={styles.saveAmount}>₹{savings} ki bachat</span>}</p>
            <ul>
              <li>Online catalog aur orders</li>
              <li>Saaman ki photos</li>
              <li>Dukaan ka logo aur cover photo</li>
              <li>WhatsApp link aur QR poster</li>
            </ul>
            {mine && <div className={styles.onPlan}>✓ Aapka current plan</div>}
            {!paid && !earlyAccess && <>
              <p className={styles.billingDetail}>Abhi ₹{option.price}, phir har {yearly ? "saal" : "mahine"} ₹{option.price} auto-debit.</p>
              <button type="button" className={yearly ? styles.primary : styles.ghost} disabled={busy !== null} onClick={() => void subscribe(option.key)}>
                {busy === option.key ? "Checkout khul raha hai…" : `₹${option.price} pay karein`}
                {busy !== option.key && <ArrowRight size={16} aria-hidden="true" />}
              </button>
            </>}
          </article>;
        })}
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>}

    {hasAccess && <section className={styles.billingNext} aria-label="Dukaan ka agla kadam">
      <span className={styles.billingIcon}>{shopPublished ? <QrCode size={21} aria-hidden="true" /> : <Store size={21} aria-hidden="true" />}</span>
      <div>
        <h2>{shopPublished ? "Dukaan grahakon ke saath share karein" : "Dukaan setup poora karein"}</h2>
        <p>{shopPublished ? "WhatsApp link bhejein ya counter ke liye QR download karein." : "Catalog aur rates review karke dukaan publish karein."}</p>
      </div>
      <button type="button" className={styles.ghost} onClick={() => onNavigate(shopPublished ? "sharing" : "overview")}>
        {shopPublished ? "Link aur QR dekhein" : "Setup dekhein"}<ArrowRight size={16} aria-hidden="true" />
      </button>
    </section>}
  </div>;
}
