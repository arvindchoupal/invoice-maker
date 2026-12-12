"use client";

import { useMemo, useState } from "react";
import styles from "./kirana.module.css";

type Item = { id: string; name: string; hindi: string; unit: string; price: number; mrp?: number; emoji: string; cat: string; tag?: string };

const CATEGORIES = [
  { id: "all", label: "Sab kuch", emoji: "🛒" },
  { id: "atta", label: "Atta-Chawal", emoji: "🌾" },
  { id: "dal", label: "Dal", emoji: "🫘" },
  { id: "tel", label: "Tel-Ghee", emoji: "🛢️" },
  { id: "masala", label: "Masale", emoji: "🌶️" },
  { id: "doodh", label: "Doodh-Bread", emoji: "🥛" },
  { id: "snacks", label: "Namkeen-Biscuit", emoji: "🍪" },
  { id: "safai", label: "Saaf-Safai", emoji: "🧼" },
];

const ITEMS: Item[] = [
  { id: "atta", name: "Chakki Atta", hindi: "चक्की आटा", unit: "5 kg", price: 245, mrp: 275, emoji: "🌾", cat: "atta", tag: "Sabse zyada bikta" },
  { id: "basmati", name: "Basmati Chawal", hindi: "बासमती चावल", unit: "1 kg", price: 110, mrp: 130, emoji: "🍚", cat: "atta" },
  { id: "chawal", name: "Sona Masoori Chawal", hindi: "चावल", unit: "5 kg", price: 299, emoji: "🍚", cat: "atta" },
  { id: "besan", name: "Besan", hindi: "बेसन", unit: "500 g", price: 55, emoji: "🟡", cat: "atta" },
  { id: "arhar", name: "Arhar Dal", hindi: "अरहर दाल", unit: "1 kg", price: 165, mrp: 180, emoji: "🫘", cat: "dal" },
  { id: "moong", name: "Moong Dal", hindi: "मूंग दाल", unit: "1 kg", price: 128, emoji: "🫛", cat: "dal" },
  { id: "chana", name: "Kala Chana", hindi: "काला चना", unit: "1 kg", price: 95, emoji: "🟤", cat: "dal" },
  { id: "rajma", name: "Rajma", hindi: "राजमा", unit: "500 g", price: 85, emoji: "🫘", cat: "dal" },
  { id: "sarso", name: "Sarson Tel", hindi: "सरसों तेल", unit: "1 L", price: 165, mrp: 185, emoji: "🛢️", cat: "tel", tag: "Offer" },
  { id: "refined", name: "Refined Tel", hindi: "रिफाइंड तेल", unit: "1 L", price: 142, emoji: "🫗", cat: "tel" },
  { id: "ghee", name: "Desi Ghee", hindi: "देसी घी", unit: "500 ml", price: 315, emoji: "🧈", cat: "tel" },
  { id: "haldi", name: "Haldi Powder", hindi: "हल्दी", unit: "200 g", price: 48, emoji: "🟨", cat: "masala" },
  { id: "mirch", name: "Lal Mirch Powder", hindi: "लाल मिर्च", unit: "200 g", price: 62, emoji: "🌶️", cat: "masala" },
  { id: "garam", name: "Garam Masala", hindi: "गरम मसाला", unit: "100 g", price: 58, emoji: "🧂", cat: "masala" },
  { id: "jeera", name: "Jeera", hindi: "जीरा", unit: "100 g", price: 45, emoji: "🌿", cat: "masala" },
  { id: "doodh", name: "Toned Doodh", hindi: "दूध", unit: "1 L", price: 56, emoji: "🥛", cat: "doodh", tag: "Roz subah" },
  { id: "bread", name: "Brown Bread", hindi: "ब्रेड", unit: "400 g", price: 45, emoji: "🍞", cat: "doodh" },
  { id: "dahi", name: "Dahi", hindi: "दही", unit: "400 g", price: 40, emoji: "🥣", cat: "doodh" },
  { id: "paneer", name: "Paneer", hindi: "पनीर", unit: "200 g", price: 90, emoji: "🧀", cat: "doodh" },
  { id: "anda", name: "Ande", hindi: "अंडे", unit: "6 pc", price: 42, emoji: "🥚", cat: "doodh" },
  { id: "namkeen", name: "Aloo Bhujia", hindi: "आलू भुजिया", unit: "400 g", price: 99, emoji: "🥨", cat: "snacks" },
  { id: "biscuit", name: "Glucose Biscuit", hindi: "बिस्कुट", unit: "pack of 4", price: 40, emoji: "🍪", cat: "snacks" },
  { id: "maggi", name: "Noodles", hindi: "नूडल्स", unit: "pack of 4", price: 56, emoji: "🍜", cat: "snacks" },
  { id: "chai", name: "Chai Patti", hindi: "चाय पत्ती", unit: "250 g", price: 135, mrp: 150, emoji: "🍵", cat: "snacks" },
  { id: "sabun", name: "Nahane ka Sabun", hindi: "साबुन", unit: "pack of 4", price: 120, emoji: "🧼", cat: "safai" },
  { id: "surf", name: "Kapde ka Powder", hindi: "डिटर्जेंट", unit: "1 kg", price: 110, emoji: "🫧", cat: "safai" },
  { id: "bartan", name: "Bartan Bar", hindi: "बर्तन साबुन", unit: "pack of 3", price: 30, emoji: "🧽", cat: "safai" },
  { id: "phenyl", name: "Floor Cleaner", hindi: "फ़र्श क्लीनर", unit: "1 L", price: 99, emoji: "🧴", cat: "safai" },
];

const SHOP = "Sharma Kirana Store";
const FREE_DELIVERY_FROM = 299;
const DELIVERY_FEE = 20;
const DM_LINK = "https://ig.me/m/arviiind_choupal";

const rupee = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default function KiranaDemo() {
  const [cat, setCat] = useState("all");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [sheet, setSheet] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [pay, setPay] = useState<"cash" | "upi">("cash");
  const [nextNo, setNextNo] = useState(1247);
  const [placed, setPlaced] = useState<{ no: number; lines: { item: Item; qty: number }[]; total: number; delivery: number } | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ITEMS.filter(item => (cat === "all" || item.cat === cat) && (!q || `${item.name} ${item.hindi}`.toLowerCase().includes(q)));
  }, [cat, query]);
  const lines = ITEMS.filter(item => cart[item.id]).map(item => ({ item, qty: cart[item.id] }));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.item.price, 0);
  const delivery = subtotal >= FREE_DELIVERY_FROM || subtotal === 0 ? 0 : DELIVERY_FEE;
  const saved = lines.reduce((s, l) => s + l.qty * ((l.item.mrp ?? l.item.price) - l.item.price), 0);

  const change = (id: string, by: number) => setCart(c => {
    const next = { ...c, [id]: Math.max(0, Math.min(20, (c[id] ?? 0) + by)) };
    if (!next[id]) delete next[id];
    return next;
  });

  function placeOrder() {
    setPlaced({ no: nextNo, lines, total: subtotal + delivery, delivery });
    setNextNo(n => n + 1);
    setSheet(false);
    setCart({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (placed) return <div className={`${styles.kiranaDemo} kirana-demo-root`}>
    <DemoRibbon />
    <main className={styles.done}>
      <div className={styles.tick} aria-hidden="true">✓</div>
      <h1>Order mil gaya! 🎉</h1>
      <p className={styles.doneSub}>Order #{placed.no} · {SHOP} 30–45 minute mein ghar pahuncha dega.</p>

      <section className={styles.phone} aria-label="Dukaandaar ke WhatsApp par order aisa aayega">
        <header className={styles.phoneHead}><span className={styles.phoneAvatar}>SK</span><div><b>{SHOP}</b><small>WhatsApp · abhi</small></div></header>
        <div className={styles.chat}>
          <div className={styles.bubble}>
            <b>🛒 Naya order #{placed.no}</b>
            <span>👤 {name || "Ramesh ji"}</span>
            <span>📍 {address || "Gali no. 4, Shiv Mandir ke paas"}</span>
            <hr />
            {placed.lines.map(l => <span key={l.item.id}>{l.qty} × {l.item.name} ({l.item.unit}) — {rupee(l.qty * l.item.price)}</span>)}
            <hr />
            {placed.delivery > 0 && <span>Delivery — {rupee(placed.delivery)}</span>}
            <b>Total: {rupee(placed.total)} · {pay === "cash" ? "Cash on delivery" : "UPI"}</b>
            <time>abhi ✓✓</time>
          </div>
        </div>
      </section>
      <p className={styles.phoneNote}>👆 Dukaandaar ke phone par order seedha WhatsApp par aisa aata hai. Na likhna, na bhoolna.</p>

      <Pitch />
      <button type="button" className={styles.again} onClick={() => setPlaced(null)}>← Dukaan par wapas jaayein</button>
    </main>
  </div>;

  return <div className={`${styles.kiranaDemo} kirana-demo-root`}>
    <DemoRibbon />
    <header className={styles.hero}>
      <div className={styles.heroTop}>
        <div className={styles.logo} aria-hidden="true">🏪</div>
        <div className={styles.heroText}>
          <h1>{SHOP}</h1>
          <p>📍 Main Bazaar, Gali no. 3 · ⭐ 4.8 (320+ grahak)</p>
        </div>
      </div>
      <div className={styles.chips}>
        <span className={styles.open}><i /> Abhi khula hai · 7am–10pm</span>
        <span>🛵 30–45 min delivery</span>
        <span>🎁 {rupee(FREE_DELIVERY_FROM)}+ par free delivery</span>
      </div>
      <label className={styles.search}>
        <span aria-hidden="true">🔍</span>
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Atta, dal, doodh… dhoondhiye" aria-label="Saaman dhoondhiye" />
      </label>
    </header>

    <nav className={styles.cats} aria-label="Category">
      {CATEGORIES.map(c => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}><span aria-hidden="true">{c.emoji}</span>{c.label}</button>)}
    </nav>

    <main className={styles.grid}>
      {shown.map(item => {
        const qty = cart[item.id] ?? 0;
        return <article key={item.id} className={styles.card}>
          {item.tag && <em className={styles.tag}>{item.tag}</em>}
          <div className={styles.art} aria-hidden="true">{item.emoji}</div>
          <h2>{item.name}</h2>
          <small className={styles.hindi}>{item.hindi} · {item.unit}</small>
          <div className={styles.buy}>
            <div className={styles.price}><b>{rupee(item.price)}</b>{item.mrp && <s>{rupee(item.mrp)}</s>}</div>
            {qty === 0
              ? <button type="button" className={styles.add} onClick={() => change(item.id, 1)} aria-label={`${item.name} cart mein daalein`}>ADD</button>
              : <div className={styles.stepper}>
                  <button type="button" onClick={() => change(item.id, -1)} aria-label={`${item.name} ek kam`}>−</button>
                  <span aria-live="polite">{qty}</span>
                  <button type="button" onClick={() => change(item.id, 1)} aria-label={`${item.name} ek aur`}>+</button>
                </div>}
          </div>
        </article>;
      })}
      {!shown.length && <p className={styles.empty}>“{query}” nahi mila. Dukaan wale ko WhatsApp par likh dijiye, wo mangwa denge 🙂</p>}
    </main>

    <Pitch />

    {count > 0 && <button type="button" className={styles.cartBar} onClick={() => setSheet(true)}>
      <span><b>{count} item</b> · {rupee(subtotal)}{saved > 0 && <small> · {rupee(saved)} bache</small>}</span>
      <span>Cart dekhein →</span>
    </button>}

    {sheet && <div className={styles.backdrop} onClick={() => setSheet(false)}>
      <section className={styles.sheet} role="dialog" aria-modal="true" aria-label="Aapka cart" onClick={e => e.stopPropagation()}>
        <header className={styles.sheetHead}><h2>Aapka cart 🛒</h2><button type="button" onClick={() => setSheet(false)} aria-label="Band karein">×</button></header>
        <ul className={styles.lines}>
          {lines.map(l => <li key={l.item.id}>
            <span className={styles.lineArt} aria-hidden="true">{l.item.emoji}</span>
            <div><b>{l.item.name}</b><small>{l.item.unit} · {rupee(l.item.price)}</small></div>
            <div className={styles.stepper}>
              <button type="button" onClick={() => change(l.item.id, -1)} aria-label={`${l.item.name} ek kam`}>−</button>
              <span>{l.qty}</span>
              <button type="button" onClick={() => change(l.item.id, 1)} aria-label={`${l.item.name} ek aur`}>+</button>
            </div>
          </li>)}
        </ul>
        {count === 0 && <p className={styles.empty}>Cart khaali hai.</p>}
        {delivery > 0 && <p className={styles.nudge}>🎁 {rupee(FREE_DELIVERY_FROM - subtotal)} ka aur saaman lijiye, delivery free ho jayegi.</p>}
        <div className={styles.bill}>
          <span>Saaman</span><span>{rupee(subtotal)}</span>
          <span>Delivery</span><span>{delivery ? rupee(delivery) : <b className={styles.free}>FREE</b>}</span>
          {saved > 0 && <><span>Aapki bachat</span><span className={styles.free}>−{rupee(saved)}</span></>}
          <b>Total</b><b>{rupee(subtotal + delivery)}</b>
        </div>
        <label className={styles.field}>Aapka naam<input value={name} onChange={e => setName(e.target.value)} placeholder="Jaise: Ramesh ji" /></label>
        <label className={styles.field}>Ghar ka pata<input value={address} onChange={e => setAddress(e.target.value)} placeholder="Gali, makaan no., landmark" /></label>
        <div className={styles.payRow} role="radiogroup" aria-label="Payment">
          <button type="button" role="radio" aria-checked={pay === "cash"} onClick={() => setPay("cash")}>💵 Cash on delivery</button>
          <button type="button" role="radio" aria-checked={pay === "upi"} onClick={() => setPay("upi")}>📱 UPI / PhonePe</button>
        </div>
        <button type="button" className={styles.place} disabled={count === 0} onClick={placeOrder}>Order bhejein · {rupee(subtotal + delivery)}</button>
        <small className={styles.demoNote}>Ye demo hai: koi asli order ya payment nahi hoga.</small>
      </section>
    </div>}
  </div>;
}

function DemoRibbon() {
  return <div className={styles.ribbon}>✨ DEMO · Aapki dukaan ka app aisa dikhega <a href={DM_LINK} target="_blank" rel="noopener noreferrer">Banwayein →</a></div>;
}

function Pitch() {
  return <section className={styles.pitch}>
    <h2>Apni dukaan ka aisa app chahiye?</h2>
    <div className={styles.priceTag}><small>Pura app, setup ke saath</small><b>₹2,999</b><span>ek baar · ₹1,000 advance, baaki app chalu hone par</span></div>
    <ul>
      <li>✅ Aapki dukaan ka naam, aapka saaman, aapke rate</li>
      <li>✅ Grahak ghar baithe order kare, order seedha aapke WhatsApp par</li>
      <li>✅ Rate badlein ya saaman jodein, khud apne phone se</li>
      <li>✅ 3 din mein live, koi technical jhanjhat nahi</li>
    </ul>
    <a className={styles.pitchCta} href={DM_LINK} target="_blank" rel="noopener noreferrer">📩 Instagram par message karein</a>
    <small>@arviiind_choupal · “APP” likh kar bhejiye</small>
  </section>;
}
