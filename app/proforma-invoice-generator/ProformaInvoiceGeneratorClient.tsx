"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FileCheck2, ImagePlus, Plus, Printer, RotateCcw, Trash2 } from "lucide-react";
import { jsPDF } from "jspdf";
import { savePublicInvoiceDraft } from "@/lib/public-invoice-draft";
import type { Invoice, InvoiceItem, TaxMode } from "@/types";

type Party = { name: string; address: string; email: string; phone: string; gstin: string };
type ProformaItem = InvoiceItem & { id: number };

const fieldClass =
  "mt-2 min-h-11 min-w-0 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60";
const labelClass = "text-xs font-semibold uppercase tracking-wide text-slate-400";

const sampleSeller: Party = {
  name: "Aarav Digital Services",
  address: "Indiranagar, Bengaluru, Karnataka 560038",
  email: "hello@aaravdigital.example",
  phone: "+91 98765 43210",
  gstin: "29ABCDE1234F1Z5",
};

const sampleBuyer: Party = {
  name: "Sunrise Retail Pvt Ltd",
  address: "Andheri East, Mumbai, Maharashtra 400069",
  email: "accounts@sunriseretail.example",
  phone: "+91 91234 56780",
  gstin: "27XYZAB1234C1Z8",
};

const sampleItems: ProformaItem[] = [
  { id: 1, name: "Website design and development", description: "Responsive business website, five pages", quantity: 1, unitPrice: 45000, taxRate: 18, discountRate: 0 },
  { id: 2, name: "Annual maintenance", description: "Updates, backups and technical support", quantity: 1, unitPrice: 12000, taxRate: 18, discountRate: 0 },
];

function money(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number.isFinite(value) ? value : 0);
}

function compactMoney(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0);
}

function isoDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function readImage(file: File, callback: (value: string) => void) {
  if (!file.type.startsWith("image/")) return;
  const reader = new FileReader();
  reader.onload = () => callback(String(reader.result || ""));
  reader.readAsDataURL(file);
}

export function ProformaInvoiceGeneratorClient() {
  const router = useRouter();
  const logoInput = useRef<HTMLInputElement>(null);
  const signatureInput = useRef<HTMLInputElement>(null);
  const [proformaNumber, setProformaNumber] = useState("PI-2026-001");
  const [issueDate, setIssueDate] = useState(() => isoDate());
  const [validUntil, setValidUntil] = useState(() => isoDate(15));
  const [seller, setSeller] = useState<Party>(sampleSeller);
  const [buyer, setBuyer] = useState<Party>(sampleBuyer);
  const [items, setItems] = useState<ProformaItem[]>(sampleItems);
  const [taxMode, setTaxMode] = useState<Extract<TaxMode, "intra" | "inter">>("inter");
  const [discount, setDiscount] = useState(0);
  const [advance, setAdvance] = useState(15000);
  const [notes, setNotes] = useState("This proforma invoice is issued for approval and advance-payment planning only.");
  const [terms, setTerms] = useState("50% advance to begin work. Balance is payable before final handover. Valid for 15 days.");
  const [logo, setLogo] = useState("");
  const [signature, setSignature] = useState("");
  const [message, setMessage] = useState("");

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const taxable = Math.max(subtotal - Math.max(discount, 0), 0);
    const base = subtotal || 1;
    const gst = items.reduce((sum, item) => {
      const line = item.quantity * item.unitPrice;
      const lineTaxable = Math.max(line - Math.max(discount, 0) * (line / base), 0);
      return sum + lineTaxable * (item.taxRate / 100);
    }, 0);
    const total = taxable + gst;
    return { subtotal, taxable, gst, total, balance: Math.max(total - Math.max(advance, 0), 0) };
  }, [advance, discount, items]);

  function updateParty(kind: "seller" | "buyer", key: keyof Party, value: string) {
    const setter = kind === "seller" ? setSeller : setBuyer;
    setter((current) => ({ ...current, [key]: value }));
  }

  function updateItem(id: number, patch: Partial<ProformaItem>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((current) => [...current, { id: Date.now(), name: "", description: "", quantity: 1, unitPrice: 0, taxRate: 18, discountRate: 0 }]);
  }

  function removeItem(id: number) {
    setItems((current) => current.length > 1 ? current.filter((item) => item.id !== id) : current);
  }

  function loadSample() {
    setProformaNumber("PI-2026-001");
    setIssueDate(isoDate());
    setValidUntil(isoDate(15));
    setSeller(sampleSeller);
    setBuyer(sampleBuyer);
    setItems(sampleItems);
    setTaxMode("inter");
    setDiscount(0);
    setAdvance(15000);
    setNotes("This proforma invoice is issued for approval and advance-payment planning only.");
    setTerms("50% advance to begin work. Balance is payable before final handover. Valid for 15 days.");
    setLogo("");
    setSignature("");
    setMessage("Sample data loaded.");
  }

  function invoiceDraft(): Invoice {
    return {
      invoiceNumber: "",
      documentTitle: "INVOICE",
      status: "Draft",
      issueDate,
      dueDate: validUntil,
      currency: "INR",
      businessName: seller.name,
      businessEmail: seller.email,
      businessTaxId: seller.gstin,
      businessAddress: seller.address,
      customerName: buyer.name,
      customerEmail: buyer.email,
      customerTaxId: buyer.gstin,
      customerAddress: buyer.address,
      taxMode,
      logoData: logo || null,
      amountPaid: advance,
      notes: `Converted from proforma ${proformaNumber}. ${notes}`.trim(),
      terms,
      items: items.map((item) => ({
        name: item.name,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate,
        discountRate: item.discountRate,
      })),
      pdfStyle: "classic",
    };
  }

  function convertToInvoice() {
    try {
      savePublicInvoiceDraft(invoiceDraft());
      router.push("/free-invoice?source=proforma-invoice-generator");
    } catch {
      setMessage("This browser could not transfer the draft. Please download the proforma PDF first.");
    }
  }

  function downloadPdf() {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const right = pageWidth - 16;
    doc.setFillColor(8, 145, 178);
    doc.rect(0, 0, pageWidth, 8, "F");
    if (logo) {
      try { doc.addImage(logo, 16, 16, 26, 18, undefined, "FAST"); } catch { /* Keep PDF usable when an image is unsupported. */ }
    }
    doc.setTextColor(8, 145, 178);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.text("PROFORMA INVOICE", right, 23, { align: "right" });
    doc.setTextColor(90, 100, 115);
    doc.setFontSize(8);
    doc.text("NOT A TAX INVOICE", right, 29, { align: "right" });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(13);
    doc.text(seller.name || "Your business", 16, 43);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const sellerLines = doc.splitTextToSize([seller.address, seller.email, seller.phone, `GSTIN: ${seller.gstin || "-"}`].filter(Boolean).join(" | "), 105);
    doc.text(sellerLines, 16, 49);
    doc.setFont("helvetica", "bold");
    doc.text(proformaNumber || "PI reference", right, 43, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.text(`Issue: ${issueDate}`, right, 49, { align: "right" });
    doc.text(`Valid until: ${validUntil}`, right, 54, { align: "right" });

    doc.setFillColor(242, 246, 250);
    doc.roundedRect(16, 68, pageWidth - 32, 27, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.text("PROFORMA FOR", 21, 76);
    doc.setFontSize(11);
    doc.text(buyer.name || "Customer", 21, 83);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(doc.splitTextToSize(`${buyer.address} | ${buyer.email} | GSTIN: ${buyer.gstin || "-"}`, 155), 21, 89);

    let y = 106;
    doc.setFillColor(15, 23, 42);
    doc.rect(16, y, pageWidth - 32, 9, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text("ITEM", 20, y + 6);
    doc.text("QTY", 119, y + 6);
    doc.text("RATE", 142, y + 6, { align: "right" });
    doc.text("GST", 158, y + 6, { align: "right" });
    doc.text("AMOUNT", right - 1, y + 6, { align: "right" });
    y += 14;
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "normal");
    items.slice(0, 10).forEach((item) => {
      doc.setFont("helvetica", "bold");
      doc.text(item.name || "Item", 20, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text(doc.splitTextToSize(item.description || "", 85), 20, y + 4);
      doc.setTextColor(15, 23, 42);
      doc.text(String(item.quantity), 121, y);
      doc.text(money(item.unitPrice).replace("₹", "Rs. "), 142, y, { align: "right" });
      doc.text(`${item.taxRate}%`, 158, y, { align: "right" });
      doc.text(money(item.quantity * item.unitPrice).replace("₹", "Rs. "), right - 1, y, { align: "right" });
      doc.setDrawColor(226, 232, 240);
      doc.line(16, y + 9, right, y + 9);
      y += 15;
    });

    y = Math.max(y + 3, 180);
    const labelX = 122;
    const valueX = right;
    const totalLine = (label: string, value: number, bold = false) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.text(label, labelX, y);
      doc.text(money(value).replace("₹", "Rs. "), valueX, y, { align: "right" });
      y += bold ? 9 : 7;
    };
    totalLine("Subtotal", totals.subtotal);
    totalLine("Discount", discount);
    if (taxMode === "intra") {
      totalLine("CGST", totals.gst / 2);
      totalLine("SGST", totals.gst / 2);
    } else totalLine("IGST", totals.gst);
    doc.setDrawColor(8, 145, 178);
    doc.line(labelX, y - 3, valueX, y - 3);
    totalLine("Estimated total", totals.total, true);
    totalLine("Advance requested", advance);
    totalLine("Balance after advance", totals.balance, true);

    const footerY = Math.min(Math.max(y + 5, 232), 252);
    doc.setFillColor(242, 246, 250);
    doc.roundedRect(16, footerY, 84, 29, 2, 2, "F");
    doc.roundedRect(105, footerY, 89, 29, 2, 2, "F");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("NOTES", 20, footerY + 7);
    doc.text("TERMS", 109, footerY + 7);
    doc.setFont("helvetica", "normal");
    doc.text(doc.splitTextToSize(notes, 75), 20, footerY + 13);
    doc.text(doc.splitTextToSize(terms, 80), 109, footerY + 13);
    if (signature) {
      try { doc.addImage(signature, 154, footerY - 20, 34, 15, undefined, "FAST"); } catch { /* Optional signature must not block PDF. */ }
    }
    doc.setTextColor(100, 116, 139);
    doc.text("This proforma is a preliminary commercial document, not a final tax invoice.", pageWidth / 2, 289, { align: "center" });
    doc.save(`${(proformaNumber || "proforma-invoice").replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}.pdf`);
    setMessage("Proforma PDF downloaded.");
  }

  return (
    <section className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-12" id="proforma-tool">
      <div className="grid min-w-0 gap-5 sm:gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:rounded-[2rem] sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300 sm:text-sm">Free browser tool</p><h1 className="mt-2 text-2xl font-semibold leading-tight sm:mt-3 sm:text-3xl">Create your proforma invoice</h1></div>
            <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
              <button className="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-white/15 px-2 text-sm font-semibold sm:px-4" onClick={loadSample} type="button"><RotateCcw className="h-4 w-4 shrink-0" /><span>Load sample</span></button>
              <button className="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-2 text-sm font-semibold text-slate-950 sm:px-4" onClick={downloadPdf} type="button"><Printer className="h-4 w-4 shrink-0" /><span>Download PDF</span></button>
            </div>
          </div>
          {message ? <p className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-100" role="status">{message}</p> : null}

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <label><span className={labelClass}>Proforma number</span><input className={fieldClass} value={proformaNumber} onChange={(event) => setProformaNumber(event.target.value)} /></label>
            <label><span className={labelClass}>Issue date</span><input className={fieldClass} type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} /></label>
            <label><span className={labelClass}>Valid until</span><input className={fieldClass} type="date" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} /></label>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {(["seller", "buyer"] as const).map((kind) => {
              const party = kind === "seller" ? seller : buyer;
              return <div className="min-w-0 rounded-2xl border border-white/10 bg-slate-950/50 p-4 sm:rounded-3xl" key={kind}><h3 className="font-semibold">{kind === "seller" ? "Your business" : "Customer"}</h3>{(["name", "address", "email", "phone", "gstin"] as const).map((key) => <label className="mt-3 block min-w-0" key={key}><span className={labelClass}>{key === "gstin" ? "GSTIN" : key}</span><input className={fieldClass} value={party[key]} onChange={(event) => updateParty(kind, key, event.target.value)} /></label>)}</div>;
            })}
          </div>

          <div className="mt-6 rounded-3xl border border-white/10 bg-slate-950/50 p-4">
            <div className="flex items-center justify-between"><h3 className="font-semibold">Items</h3><button className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-cyan-300 px-3 text-sm font-semibold text-slate-950" onClick={addItem} type="button"><Plus className="h-4 w-4" />Add item</button></div>
            <div className="mt-4 grid gap-4">{items.map((item, index) => <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={item.id}><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-300">Item {index + 1}</p><button aria-label="Remove item" className="rounded-xl border border-red-400/30 p-2 text-red-300" onClick={() => removeItem(item.id)} type="button"><Trash2 className="h-4 w-4" /></button></div><div className="mt-3 grid gap-3 md:grid-cols-[1fr_1fr_76px_110px_76px]"><label><span className={labelClass}>Name</span><input className={fieldClass} value={item.name} onChange={(event) => updateItem(item.id, { name: event.target.value })} /></label><label><span className={labelClass}>Description</span><input className={fieldClass} value={item.description} onChange={(event) => updateItem(item.id, { description: event.target.value })} /></label><label><span className={labelClass}>Qty</span><input className={fieldClass} min="0" type="number" value={item.quantity} onChange={(event) => updateItem(item.id, { quantity: Number(event.target.value) })} /></label><label><span className={labelClass}>Rate</span><input className={fieldClass} min="0" type="number" value={item.unitPrice} onChange={(event) => updateItem(item.id, { unitPrice: Number(event.target.value) })} /></label><label><span className={labelClass}>GST %</span><input className={fieldClass} min="0" type="number" value={item.taxRate} onChange={(event) => updateItem(item.id, { taxRate: Number(event.target.value) })} /></label></div></div>)}</div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <label><span className={labelClass}>Tax treatment</span><select className={fieldClass} value={taxMode} onChange={(event) => setTaxMode(event.target.value as "intra" | "inter")}><option value="intra">CGST + SGST</option><option value="inter">IGST</option></select></label>
            <label><span className={labelClass}>Discount amount</span><input className={fieldClass} min="0" type="number" value={discount} onChange={(event) => setDiscount(Number(event.target.value))} /></label>
            <label><span className={labelClass}>Advance requested</span><input className={fieldClass} min="0" type="number" value={advance} onChange={(event) => setAdvance(Number(event.target.value))} /></label>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2"><label><span className={labelClass}>Notes</span><textarea className={`${fieldClass} min-h-24 py-3`} value={notes} onChange={(event) => setNotes(event.target.value)} /></label><label><span className={labelClass}>Terms</span><textarea className={`${fieldClass} min-h-24 py-3`} value={terms} onChange={(event) => setTerms(event.target.value)} /></label></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input accept="image/*" className="hidden" onChange={(event) => event.target.files?.[0] && readImage(event.target.files[0], setLogo)} ref={logoInput} type="file" />
            <input accept="image/*" className="hidden" onChange={(event) => event.target.files?.[0] && readImage(event.target.files[0], setSignature)} ref={signatureInput} type="file" />
            <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 text-sm font-semibold" onClick={() => logoInput.current?.click()} type="button"><ImagePlus className="h-4 w-4" />{logo ? "Change logo" : "Add logo"}</button>
            <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 text-sm font-semibold" onClick={() => signatureInput.current?.click()} type="button"><ImagePlus className="h-4 w-4" />{signature ? "Change signature" : "Add signature"}</button>
          </div>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-4">
            <div className="min-w-0 overflow-hidden rounded-3xl bg-white p-4 text-slate-950 shadow-2xl sm:p-5">
              <div className="flex items-start justify-between gap-4"><div>{logo ? <Image alt="Business logo preview" className="h-12 max-w-28 object-contain object-left" height={48} src={logo} unoptimized width={112} /> : <div className="h-11 w-11 rounded-2xl bg-cyan-600" />}<h3 className="mt-3 text-xl font-bold">{seller.name || "Your business"}</h3><p className="text-xs text-slate-500">{seller.address}</p><p className="text-xs text-slate-500">GSTIN: {seller.gstin || "-"}</p></div><div className="text-right"><p className="text-xl font-bold text-cyan-700">PROFORMA INVOICE</p><p className="mt-1 text-[10px] font-bold tracking-widest text-amber-600">NOT A TAX INVOICE</p><p className="mt-2 text-sm text-slate-500">{proformaNumber}</p></div></div>
              <div className="mt-6 grid gap-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2"><div><p className="text-xs font-semibold uppercase text-slate-400">Proforma for</p><p className="mt-2 font-semibold">{buyer.name || "Customer"}</p><p className="text-xs text-slate-500">{buyer.address}</p><p className="text-xs text-slate-500">GSTIN: {buyer.gstin || "-"}</p></div><div className="sm:text-right"><p><span className="text-slate-500">Issue:</span> {issueDate}</p><p className="mt-2"><span className="text-slate-500">Valid until:</span> {validUntil}</p></div></div>
              <div className="mt-5 min-w-0 overflow-hidden rounded-2xl border border-slate-200 text-xs sm:text-sm"><div className="grid min-w-0 grid-cols-[minmax(0,1fr)_34px_42px_70px] bg-slate-950 px-2 py-2 text-[10px] font-semibold uppercase text-white sm:grid-cols-[minmax(0,1fr)_50px_80px_80px] sm:px-3 sm:text-xs"><span>Item</span><span>Qty</span><span>GST</span><span className="text-right">Amount</span></div>{items.map((item) => <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_34px_42px_70px] border-t border-slate-100 px-2 py-3 sm:grid-cols-[minmax(0,1fr)_50px_80px_80px] sm:px-3" key={item.id}><span className="min-w-0 pr-1"><span className="block break-words font-semibold">{item.name || "Item"}</span><span className="mt-1 block break-words text-[11px] leading-4 text-slate-500 sm:text-xs">{item.description}</span></span><span>{item.quantity}</span><span>{item.taxRate}%</span><span className="whitespace-nowrap text-right font-semibold"><span className="sm:hidden">{compactMoney(item.quantity * item.unitPrice)}</span><span className="hidden sm:inline">{money(item.quantity * item.unitPrice)}</span></span></div>)}</div>
              <div className="ml-auto mt-5 max-w-xs space-y-2 text-sm"><div className="flex justify-between"><span>Subtotal</span><strong>{money(totals.subtotal)}</strong></div><div className="flex justify-between"><span>Discount</span><strong>{money(discount)}</strong></div>{taxMode === "intra" ? <><div className="flex justify-between"><span>CGST</span><strong>{money(totals.gst / 2)}</strong></div><div className="flex justify-between"><span>SGST</span><strong>{money(totals.gst / 2)}</strong></div></> : <div className="flex justify-between"><span>IGST</span><strong>{money(totals.gst)}</strong></div>}<div className="flex justify-between border-t border-slate-200 pt-3 text-lg"><span>Estimated total</span><strong>{money(totals.total)}</strong></div><div className="flex justify-between text-emerald-700"><span>Advance requested</span><strong>{money(advance)}</strong></div><div className="flex justify-between"><span>Balance</span><strong>{money(totals.balance)}</strong></div></div>
              <div className="mt-6 rounded-2xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">Preliminary document for approval. This is not a final GST tax invoice.</div>
              {signature ? <Image alt="Signature preview" className="ml-auto mt-4 h-12 max-w-32 object-contain" height={48} src={signature} unoptimized width={128} /> : null}
            </div>
            <button className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300" onClick={convertToInvoice} type="button"><FileCheck2 className="h-4 w-4" />Convert to final invoice</button>
            <p className="mt-3 text-center text-xs leading-5 text-slate-400">Transfers the parties, items, GST, advance and terms into InvoiceWala&apos;s invoice editor.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
