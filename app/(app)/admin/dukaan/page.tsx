"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { categoryEmoji, photoUrl } from "@/lib/dukaan";
import { EmptyState, PageHeader, StatCard } from "@/components/ui";

type Row = Record<string, string | number | null>;
type OrderLine = { name?: string; qty?: number; price?: number; unit?: string };
type Detail = { shop: Row; owner: Row | null; subscription: Row | null; items: Row[]; orders: Array<Row & { items: unknown }> };

const SITE = "https://invoicewala.shop";
const date = (value: unknown) => value ? new Date(String(value)).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
const rupee = (value: unknown) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const panel = "rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900";
const button = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800";
const pill = (tone: "green" | "slate" | "amber" | "red") => `inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${{
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  amber: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100",
  red: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
}[tone]}`;
const isLive = (s: Row) => Number(s.published) === 1;
const daysSince = (value: unknown) => value ? Math.floor((Date.now() - new Date(String(value)).getTime()) / 86400000) : null;

const steps = (s: Row) => [
  { label: "Dukaan bani", done: true },
  { label: "Saaman joda", done: Number(s.item_count) > 0 },
  { label: "Dukaan live", done: isLive(s) },
  { label: "Pehla order", done: Number(s.order_count) > 0 },
];
const nextAction = (s: Row) => !Number(s.item_count) ? "Saaman aur rates judwayein" : !isLive(s) ? "Dukaan chalu karwayein" : Number(s.new_orders) > 0 ? "Naye orders sambhalne hain" : !Number(s.order_count) ? "Link aur QR grahakon se share karwayein" : "Orders aa rahe hain · owner se feedback lein";
const filters = [
  { key: "all", label: "Sab dukaanein", test: () => true },
  { key: "live", label: "🟢 Live", test: isLive },
  { key: "off", label: "Band", test: (s: Row) => !isLive(s) },
  { key: "no-items", label: "Bina saaman", test: (s: Row) => Number(s.item_count) === 0 },
  { key: "no-orders", label: "Abhi koi order nahi", test: (s: Row) => Number(s.order_count) === 0 },
  { key: "new-orders", label: "📦 Naye orders", test: (s: Row) => Number(s.new_orders) > 0 },
  { key: "sleeping", label: "Owner 3+ din se nahi aaye", test: (s: Row) => (daysSince(s.owner_last_seen) ?? Infinity) >= 3 },
  { key: "paid", label: "✅ Paid plan", test: (s: Row) => s.plan_status === "active" },
  { key: "trial", label: "⏳ Trial", test: (s: Row) => s.plan_status === "trial" },
];

function planLabel(s: Row) {
  const status = String(s.plan_status ?? s.status ?? "");
  if (!status) return <span className={pill("slate")}>No plan row</span>;
  if (status === "active") return <span className={pill("green")}>Paid{s.plan_key ? ` · ${s.plan_key}` : ""}</span>;
  if (status === "trial") {
    const left = s.trial_ends_at ? Math.ceil((new Date(String(s.trial_ends_at)).getTime() - Date.now()) / 86400000) : 0;
    return <span className={pill(left > 0 ? "amber" : "red")}>{left > 0 ? `Trial · ${left}d left` : "Trial over"}</span>;
  }
  return <span className={pill("red")}>{status}</span>;
}

function orderLines(items: unknown): OrderLine[] {
  try { const parsed = typeof items === "string" ? JSON.parse(items) : items; return Array.isArray(parsed) ? parsed : []; }
  catch { return []; }
}

export default function AdminDukaanPage() {
  const [shops, setShops] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncedAt, setSyncedAt] = useState("");
  const [stage, setStage] = useState("all");
  const refreshing = useRef(false);

  const loadShops = useCallback(async () => {
    if (refreshing.current) return;
    refreshing.current = true;
    setSyncing(true);
    try { setShops(await api<Row[]>("/admin/dukaan")); setError(""); setSyncedAt(new Date().toLocaleTimeString("en-IN")); }
    catch (err) { setError(err instanceof Error ? err.message : "Admin access required"); }
    finally { refreshing.current = false; setSyncing(false); }
  }, []);
  useEffect(() => {
    const initial = window.setTimeout(() => void loadShops(), 0);
    const refresh = () => { if (document.visibilityState === "visible") void loadShops(); };
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [loadShops]);
  useEffect(() => {
    if (!selected) return;
    let active = true;
    api<Detail>(`/admin/dukaan/${selected}`).then(d => { if (active) setDetail(d); }).catch(e => { if (active) setDetailError(e.message); });
    return () => { active = false; };
  }, [selected]);

  async function setPublished(id: string, published: boolean) {
    if (!published && !window.confirm("Is dukaan ko band karein? Grahak order nahi kar payenge.")) return;
    setBusy(true);
    try {
      await api(`/admin/dukaan/${id}/published`, { method: "PATCH", body: JSON.stringify({ published }) });
      await loadShops();
      if (selected === id) setDetail(d => d ? { ...d, shop: { ...d.shop, published: published ? 1 : 0 } } : d);
    } catch (err) { window.alert(err instanceof Error ? err.message : "Update failed"); }
    finally { setBusy(false); }
  }

  const all = shops ?? [];
  const searched = all.filter(s => [s.name, s.slug, s.owner_name, s.owner_email, s.whatsapp].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const visible = searched.filter(s => (filters.find(f => f.key === filter)?.test(s) ?? true)
    && (stage === "all" || (stage === "complete" ? steps(s).every(step => step.done) : steps(s).find(step => !step.done)?.label === stage)));

  return <div className="grid min-w-0 gap-5">
    <PageHeader title="Dukaan admin" description="Har dukaan ka setup, orders, plan aur agla kadam. Count par tap karke filter karein; naam se details kholein." />
    {error && <div role="alert" className={panel}><EmptyState title="Dukaan data refresh nahi hua" body={error} /><button className={button} onClick={() => void loadShops()}>Retry</button></div>}
    {<>
      <div className="grid gap-4 md:grid-cols-5">
        <StatCard label="Dukaanein" value={shops ? String(all.length) : "..."} />
        <StatCard label="Live" value={shops ? String(all.filter(isLive).length) : "..."} tone="green" />
        <StatCard label="Bina saaman" value={shops ? String(all.filter(s => Number(s.item_count) === 0).length) : "..."} tone="amber" />
        <StatCard label="Total orders" value={shops ? String(all.reduce((n, s) => n + Number(s.order_count || 0), 0)) : "..."} tone="slate" />
        <StatCard label="Order value" value={shops ? rupee(all.reduce((n, s) => n + Number(s.order_value || 0), 0)) : "..."} tone="slate" />
      </div>

      <section className={`${panel} min-w-0`}>
        <div className="mb-4 flex flex-wrap gap-3">
          <input aria-label="Search shops" placeholder="Dukaan, owner, email ya number…" value={query} onChange={e => setQuery(e.target.value)} className={`${button} min-w-0 flex-1`} />
          <button className={button} disabled={syncing} onClick={() => void loadShops()}>{syncing ? "Refreshing…" : "↻ Refresh"}</button>
        </div>
        <p className="mb-4 text-xs text-slate-500" role="status">{syncedAt ? `Updated ${syncedAt} · ` : ""}Har 30 sec auto-refresh</p>
        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5" role="group" aria-label="Dukaan filters">
          {filters.map(f => <button key={f.key} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)} className={`rounded-xl border p-3 text-left ${filter === f.key ? "border-blue-500 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100" : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"}`}><strong className="block text-2xl">{shops ? searched.filter(f.test).length : "…"}</strong><span className="text-xs">{f.label}</span></button>)}
        </div>
        <label className="mb-4 flex flex-wrap items-center gap-2 text-sm">Setup mein kahan ruke
          <select value={stage} onChange={e => setStage(e.target.value)} className={`${button} bg-white dark:bg-slate-900`}>
            <option value="all">Sab stages</option>
            {steps({}).slice(1).map(step => <option key={step.label} value={step.label}>{step.label}</option>)}
            <option value="complete">Saare steps poore</option>
          </select>
        </label>
        <p className="mb-3 text-sm text-slate-500">{visible.length} / {all.length} dukaanein {(filter !== "all" || stage !== "all" || query) && <button className="ml-2 text-blue-600 hover:underline" onClick={() => { setFilter("all"); setStage("all"); setQuery(""); }}>Clear filters ×</button>}</p>
        <div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-sm">
          <thead className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><tr>{["Dukaan", "Owner", "Status", "Saaman", "Orders", "Setup / agla kadam", "Plan", "Bani", ""].map((h, i) => <th className="p-3" key={i}>{h}</th>)}</tr></thead>
          <tbody>
            {visible.map(s => {
              const idle = daysSince(s.owner_last_seen);
              return <tr key={s.id} className="border-t border-slate-200 align-top dark:border-slate-800">
                <td className="p-3 font-medium"><button className="text-left hover:text-blue-600 hover:underline" onClick={() => { setSelected(String(s.id)); setDetail(null); setDetailError(""); }}>{s.name} →</button><div className="text-xs"><a className="text-blue-600 hover:underline" href={`${SITE}/shop/${s.slug}`} target="_blank" rel="noopener noreferrer">/shop/{s.slug}</a></div></td>
                <td className="p-3">{s.owner_name ?? "—"}<div className="text-xs text-slate-500">{s.owner_email}</div>{s.whatsapp && <div className="text-xs"><a className="text-emerald-700 hover:underline" href={`https://wa.me/${String(s.whatsapp).length === 10 ? `91${s.whatsapp}` : s.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp {s.whatsapp}</a></div>}<div className="mt-1 text-xs text-slate-500">Last active {date(s.owner_last_seen)}</div>{idle !== null && idle > 14 && <div className="text-xs text-amber-600">{idle} din se nahi aaye</div>}</td>
                <td className="p-3">{isLive(s) ? <span className={pill("green")}>● Live</span> : <span className={pill("slate")}>Band</span>}</td>
                <td className="p-3">{s.item_count}</td>
                <td className="p-3">{s.order_count}{Number(s.new_orders) > 0 && <span className={`${pill("amber")} ml-2`}>{s.new_orders} new</span>}<div className="text-xs text-slate-500">{rupee(s.order_value)}{s.last_order_at ? ` · last ${date(s.last_order_at)}` : ""}</div></td>
                <td className="min-w-56 p-3">
                  <strong>{steps(s).filter(step => step.done).length}/4 steps</strong>
                  <div className="my-2 flex gap-1" aria-hidden="true">{steps(s).map(step => <span key={step.label} className={`h-1.5 flex-1 rounded ${step.done ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-700"}`} />)}</div>
                  <div className="text-xs text-slate-500">{steps(s).map(step => `${step.done ? "✓" : "○"} ${step.label}`).join(" · ")}</div>
                  <p className="mt-2 text-xs text-blue-600 dark:text-blue-300">→ {nextAction(s)}</p>
                </td><td className="p-3">{planLabel(s)}</td>
                <td className="p-3">{date(s.created_at)}</td>
                <td className="p-3"><div className="flex flex-wrap gap-2">
                  <button className={button} onClick={() => { setSelected(String(s.id)); setDetail(null); setDetailError(""); }}>Details</button>
                  <button className={button} disabled={busy} onClick={() => void setPublished(String(s.id), !isLive(s))}>{isLive(s) ? "Band karein" : "Chalu karein"}</button>
                </div></td>
              </tr>;
            })}
            {!visible.length && <tr><td colSpan={9} className="p-6 text-center text-slate-500">{shops ? "Koi dukaan nahi mili." : "Loading…"}</td></tr>}
          </tbody>
        </table></div>
      </section>

      {selected && <section className={panel} aria-label="Dukaan details">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{detail ? String(detail.shop.name) : "Dukaan"}</h2>
          <div className="flex flex-wrap gap-2">
            {detail && <a className={button} href={`${SITE}/shop/${detail.shop.slug}`} target="_blank" rel="noopener noreferrer">Dukaan kholein ↗</a>}
            <button className={button} onClick={() => { setSelected(null); setDetail(null); }}>Close</button>
          </div>
        </div>
        {detailError ? <p role="alert">{detailError}</p> : !detail ? <p>Loading…</p> : <div className="grid gap-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-800">
              <h3 className="mb-2 font-semibold">Dukaan</h3>
              <p>{isLive(detail.shop) ? <span className={pill("green")}>● Live</span> : <span className={pill("slate")}>Band</span>}</p>
              <p className="mt-2">{detail.shop.address || "Pata nahi diya"}</p>
              <p className="mt-1 text-slate-500">Timing {detail.shop.open_time}–{detail.shop.close_time} · Delivery {detail.shop.delivery_time}</p>
              <p className="mt-1 text-slate-500">Delivery fee {rupee(detail.shop.delivery_fee)} · Free above {rupee(detail.shop.free_delivery_from)} · Min {rupee(detail.shop.min_order)}</p>
              <p className="mt-1 text-slate-500">UPI {detail.shop.upi_id || "—"}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-800">
              <h3 className="mb-2 font-semibold">Owner</h3>
              {detail.owner ? <>
                <p>{detail.owner.name}</p>
                <p className="text-slate-500">{detail.owner.email}</p>
                <p className="mt-1 text-slate-500">Account bana {date(detail.owner.created_at)}</p>
                <p className="text-slate-500">Last active {date(detail.owner.last_seen_at)}</p>
              </> : <p>Owner account nahi mila</p>}
            </div>
            <div className="rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-800">
              <h3 className="mb-2 font-semibold">Plan</h3>
              {detail.subscription ? <>
                <p>{planLabel(detail.subscription)}</p>
                <p className="mt-2 text-slate-500">Trial ends {date(detail.subscription.trial_ends_at)}</p>
                <p className="text-slate-500">Paid till {date(detail.subscription.current_period_end)}</p>
                {detail.subscription.razorpay_subscription_id && <p className="text-slate-500">Razorpay {detail.subscription.razorpay_subscription_id}</p>}
              </> : <p>Plan row nahi bani</p>}
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">Saaman ({detail.items.length})</h3>
            {!detail.items.length ? <p className="text-sm text-slate-500">Abhi koi saaman nahi.</p> : <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {detail.items.map(item => <div key={item.id} className={`flex items-center gap-3 rounded-lg border border-slate-200 p-2 text-sm dark:border-slate-700 ${Number(item.in_stock) ? "" : "opacity-50"}`}>
                <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-md bg-slate-100 text-xl dark:bg-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {item.photo ? <img src={photoUrl(String(item.photo))} alt="" className="h-full w-full object-cover" /> : (item.emoji || categoryEmoji(String(item.category)))}
                </div>
                <div className="min-w-0"><div className="truncate font-medium">{item.name}</div><div className="text-xs text-slate-500">{[item.unit, rupee(item.price), item.category, Number(item.in_stock) ? "" : "stock khatam"].filter(Boolean).join(" · ")}</div></div>
              </div>)}
            </div>}
          </div>

          <div>
            <h3 className="mb-3 font-semibold">Orders (latest {detail.orders.length})</h3>
            {!detail.orders.length ? <p className="text-sm text-slate-500">Abhi tak koi order nahi.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm">
              <thead><tr>{["#", "Grahak", "Saaman", "Total", "Payment", "Status", "Kab"].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead>
              <tbody>{detail.orders.map(o => <tr key={o.id} className="border-t border-slate-200 align-top dark:border-slate-800">
                <td className="p-2">{o.order_no}</td>
                <td className="p-2">{o.customer_name}<div className="text-xs text-slate-500">{o.customer_phone}</div><div className="text-xs text-slate-500">{o.address}</div></td>
                <td className="p-2 text-xs">{orderLines(o.items).map((line, i) => <div key={i}>{line.qty ?? 1} × {line.name}</div>)}</td>
                <td className="p-2">{rupee(o.total)}{Number(o.delivery_fee) > 0 && <div className="text-xs text-slate-500">incl. delivery {rupee(o.delivery_fee)}</div>}</td>
                <td className="p-2 uppercase">{o.payment}</td>
                <td className="p-2"><span className={pill(o.status === "delivered" ? "green" : o.status === "cancelled" ? "red" : o.status === "new" ? "amber" : "slate")}>{o.status}</span></td>
                <td className="p-2">{date(o.created_at)}</td>
              </tr>)}</tbody>
            </table></div>}
          </div>
        </div>}
      </section>}
    </>}
  </div>;
}
