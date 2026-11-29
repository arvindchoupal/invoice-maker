import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText } from "lucide-react";
import { PublicFooterLinks } from "@/components/PublicFooterLinks";
import { JsonLd } from "@/components/seo/JsonLd";
import { ProformaInvoiceGeneratorClient } from "./ProformaInvoiceGeneratorClient";

const siteUrl = "https://invoicewala.shop";
const faqs: Array<[string, string]> = [
  ["What is a proforma invoice?", "A proforma invoice is a preliminary commercial document shared before the final sale. It shows expected items, prices, tax, total and terms for approval or advance planning."],
  ["Is a proforma invoice a GST tax invoice?", "No. A proforma invoice may show estimated GST, but it is not the final tax invoice and should not be used to claim input tax credit."],
  ["Can I download the proforma invoice as a PDF?", "Yes. Add the real transaction details, review the preview and download a clean PDF without creating an account."],
  ["Can I request an advance with a proforma invoice?", "You can show the requested advance and expected balance. The tax and receipt treatment of an advance depends on the transaction, so confirm it with your accountant."],
  ["Can I convert a proforma invoice into a final invoice?", "Yes. This tool transfers the business, customer, item, GST, advance and terms into InvoiceWala's final invoice editor."],
  ["What is the difference between a quotation and a proforma invoice?", "A quotation mainly offers a price. A proforma invoice is closer to an invoice-style preview and is often used for internal approval, advance payment or order confirmation."],
  ["When should I issue a proforma invoice?", "Issue one when the buyer has shown serious intent but needs an invoice-style document before the final supply—for example, for purchase approval, an advance request, a custom order or an export enquiry."],
  ["Does a proforma invoice need a separate number?", "Use a separate reference such as PI-2026-001. Do not treat that reference as the final tax-invoice sequence; issue the final invoice under the numbering process used by your business."],
  ["Can a buyer claim input tax credit from a proforma invoice?", "A proforma is not the final GST tax invoice. The buyer should not use it to claim input tax credit; the appropriate tax invoice or prescribed tax-paying document is needed."],
  ["What happens after the customer accepts the proforma?", "Confirm any changes, record the approval, collect the agreed advance where applicable, complete the supply and issue the correct final invoice or tax invoice at the required stage."],
  ["Is a proforma invoice legally binding?", "A proforma is usually a preliminary commercial document, but its practical effect depends on the wording, acceptance, contract and transaction. Use a separate agreement or purchase order when binding obligations matter."],
  ["Can I revise a proforma invoice?", "Yes. Use a clear revision label or new reference, keep the earlier version for context and make sure the customer knows which version is current before paying or approving."],
  ["Can exporters use this proforma invoice generator?", "Yes, as a working commercial preview. Exporters may need additional buyer, shipment, currency, Incoterm, banking and product information, followed by the correct final export and tax documents."],
];

const useCases = [
  ["Buyer or procurement approval", "A company may need an invoice-style document before it can create a purchase order, approve a budget or add a new vendor. The proforma gives accounts and procurement one structured summary of the proposed transaction."],
  ["Advance-payment request", "Show the expected order value, requested advance and remaining balance before starting work. Once money is actually received, review whether a receipt voucher or other prescribed document is required for your GST situation."],
  ["Custom or made-to-order work", "Confirm specifications, quantities, rates, taxes, delivery expectations and payment milestones before purchasing material or beginning production."],
  ["Export or international enquiry", "Give an overseas buyer a commercial preview for order confirmation, internal approval or banking discussion. Add currency, Incoterm, shipment and country-specific details outside this basic India-focused format when required."],
  ["Freelance and agency projects", "Translate an approved scope into an invoice-style amount for retainers, milestone advances, website work, design packages, consulting or recurring services."],
  ["Stock reservation or large order", "Show the buyer the expected total and validity window before reserving inventory, arranging transport or committing supplier capacity."],
];

const workflowSteps = [
  ["01", "Agree the commercial scope", "Confirm what is being sold, quantity, rate, delivery expectation, tax assumption and payment schedule. A proforma should reflect the current proposal, not introduce surprise charges."],
  ["02", "Create a separate proforma reference", "Use a reference such as PI-2026-001 so emails, revisions and approvals can be traced without confusing the document with your final invoice series."],
  ["03", "Send the PDF for review", "Ask the buyer to verify the legal name, GSTIN, address, item description, quantity, amount, tax estimate, validity and payment terms before approving or paying."],
  ["04", "Record approval and advance", "Keep written approval or the customer's purchase order. If an advance is received, record it properly and check whether your transaction requires a receipt voucher and GST reporting."],
  ["05", "Issue the correct final document", "After the relevant supply or billing event, create the final invoice or tax invoice using the actual quantities, dates, tax treatment and amount already received."],
];

const documentComparison = [
  ["Quotation", "Offer a price and scope", "Before approval", "Usually less invoice-like", "Move to approval, PO or proforma"],
  ["Proforma invoice", "Preview the expected transaction", "Before final supply/invoice", "No—clearly label it preliminary", "Convert to final invoice after confirmation"],
  ["Tax invoice", "Record a taxable supply and tax charged", "At the applicable invoicing stage", "Yes, when valid and applicable", "Use for accounting, payment and GST records"],
  ["Receipt voucher", "Evidence an advance received", "After receiving the advance", "A prescribed GST document, not a proforma", "Adjust or link it when the final invoice is issued"],
];

const requiredFields = [
  ["Document label", "Write “Proforma Invoice” and “Not a Tax Invoice” prominently."],
  ["Unique reference", "Use a separate PI number and keep revisions traceable."],
  ["Issue and validity dates", "Tell the buyer when the proposal was created and when pricing expires."],
  ["Seller details", "Add business name, address, email, phone and GSTIN where applicable."],
  ["Buyer details", "Use the legal or billing name, address, contact and GSTIN supplied by the customer."],
  ["Items or services", "Describe the product, scope or milestone clearly enough for approval."],
  ["Quantity and rate", "Show the commercial basis: unit, hour, project, licence, month or milestone."],
  ["Tax estimate", "Show the expected rate and CGST/SGST or IGST split only after checking the likely treatment."],
  ["Advance and balance", "State the requested amount and the expected remaining balance without presenting an unpaid advance as money already received."],
  ["Delivery and payment terms", "Add timeline, validity, exclusions, payment method and any approval conditions."],
];

const commonMistakes = [
  "Calling the document “Tax Invoice” or omitting the preliminary-document label.",
  "Reusing a final GST invoice number before the actual invoice is issued.",
  "Showing an assumed GST rate or interstate split without checking the transaction.",
  "Using a proforma as proof that an advance was received instead of reviewing receipt-voucher requirements.",
  "Leaving price validity, delivery assumptions or payment milestones unclear.",
  "Sending a revised version without a revision number, date or explanation of what changed.",
  "Failing to reconcile the advance when preparing the final invoice and balance due.",
  "Treating buyer approval of a proforma as a complete contract when important legal terms are missing.",
];

export const metadata: Metadata = {
  title: "Free Proforma Invoice Generator India | GST PDF",
  description: "Create a proforma invoice online with GST, advance payment, logo and signature. Download PDF free or convert it into a final invoice without retyping.",
  alternates: { canonical: "/proforma-invoice-generator" },
  openGraph: {
    title: "Free Proforma Invoice Generator | InvoiceWala",
    description: "Create a GST-ready proforma invoice, download PDF and convert it into a final invoice.",
    url: `${siteUrl}/proforma-invoice-generator`,
    siteName: "InvoiceWala",
  },
};

const schemas = [
  { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "InvoiceWala Proforma Invoice Generator", applicationCategory: "BusinessApplication", operatingSystem: "Web", url: `${siteUrl}/proforma-invoice-generator`, offers: { "@type": "Offer", price: "0", priceCurrency: "INR" } },
  { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) },
  { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: siteUrl }, { "@type": "ListItem", position: 2, name: "Tools", item: `${siteUrl}/tools` }, { "@type": "ListItem", position: 3, name: "Proforma Invoice Generator", item: `${siteUrl}/proforma-invoice-generator` }] },
  { "@context": "https://schema.org", "@type": "HowTo", name: "How to create a proforma invoice", step: ["Add the proforma number and validity.", "Enter seller and customer details.", "Add items, tax, discount and requested advance.", "Review and download the PDF.", "Convert the approved proforma into a final invoice."].map((name) => ({ "@type": "HowToStep", name })) },
];

export default function ProformaInvoiceGeneratorPage() {
  return (
    <main className="min-h-screen w-full min-w-0 overflow-x-clip bg-slate-950 text-white">
      <JsonLd data={schemas} />
      <ProformaInvoiceGeneratorClient />

      <section className="mx-auto max-w-7xl px-5 py-6 sm:px-6">
        <div className="grid gap-10 py-12 lg:grid-cols-[1fr_430px] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Free proforma invoice generator India</p>
            <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">Create a proforma invoice and download PDF</h2>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">Prepare an invoice-style preview with GST, advance amount, validity and terms. Share the PDF for approval, then convert it into a final invoice without entering everything again.</p>
            <a className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200" href="#proforma-tool">Create free proforma <ArrowRight className="h-4 w-4" /></a>
            <div className="mt-5 flex flex-wrap gap-2">{["No signup", "GST ready", "Logo & signature", "PDF download"].map((badge) => <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-slate-300" key={badge}>✓ {badge}</span>)}</div>
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-6"><FileText className="h-10 w-10 text-cyan-300" /><p className="mt-5 text-xs font-semibold uppercase tracking-widest text-slate-400">Proforma PI-2026-001</p><h2 className="mt-2 text-2xl font-semibold">Approval before final billing</h2><div className="mt-5 space-y-3">{["Show estimated GST and total", "Request and record an advance", "Download a clearly labelled PDF", "Convert to the final invoice"].map((item) => <div className="flex items-center gap-3 text-sm text-slate-300" key={item}><CheckCircle2 className="h-4 w-4 text-cyan-300" />{item}</div>)}</div></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[0.78fr_1.22fr]">
          <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">When to use it</p><h2 className="mt-3 text-3xl font-semibold">When and why is a proforma invoice useful?</h2><p className="mt-4 leading-7 text-slate-400">Use a proforma when the buyer needs more than a casual price quote but the transaction is not ready for the final invoice. It creates a shared commercial reference before money, material, production or delivery starts moving.</p><p className="mt-4 leading-7 text-slate-400">It is most useful when approval involves several people. The buyer, accounts team, procurement manager and seller can review the same items, amount, tax assumption, advance and terms instead of reconstructing the deal from messages.</p></div>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">{useCases.map(([title, body]) => <article className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.04] p-5" key={title}><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{body}</p></article>)}</div>
        </div>
      </section>

      <section className="border-y border-white/10 bg-white/[0.025] px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Practical workflow</p>
          <h2 className="mt-3 max-w-3xl text-3xl font-semibold">From buyer enquiry to final invoice</h2>
          <p className="mt-4 max-w-3xl leading-7 text-slate-400">A proforma is a bridge, not the end of the billing process. Use this sequence to keep approval, advance and final billing separate.</p>
          <ol className="mt-8 grid gap-4 lg:grid-cols-5">{workflowSteps.map(([number, title, body]) => <li className="rounded-2xl border border-white/10 bg-slate-950/70 p-5" key={number}><span className="text-sm font-bold text-cyan-300">{number}</span><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{body}</p></li>)}</ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Choose the right document</p>
        <h2 className="mt-3 text-3xl font-semibold">Proforma invoice vs quotation, tax invoice and receipt voucher</h2>
        <p className="mt-4 max-w-4xl leading-7 text-slate-400">These documents may contain similar names, items and amounts, but they belong to different moments. Choosing the correct document makes it clearer whether the buyer is reviewing, approving, paying an advance or receiving the final bill.</p>
        <div className="mt-7 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-white/[0.07] text-slate-200"><tr>{["Document", "Main purpose", "Typical timing", "Final GST invoice?", "Next step"].map((heading) => <th className="px-4 py-4" key={heading}>{heading}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/10 text-slate-400">{documentComparison.map((row) => <tr key={row[0]}>{row.map((cell, index) => <td className={`px-4 py-4 align-top ${index === 0 ? "font-semibold text-slate-100" : ""}`} key={cell}>{cell}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Format checklist</p><h2 className="mt-3 text-3xl font-semibold">What should a proforma invoice include?</h2><p className="mt-4 leading-7 text-slate-400">The document should answer four questions without another phone call: who is involved, what is proposed, how much is expected and what must happen next.</p><p className="mt-4 leading-7 text-slate-400">The fields below improve clarity, but a proforma remains preliminary. The final invoice must reflect the actual supply and applicable legal requirements.</p></div>
          <div className="grid gap-3 sm:grid-cols-2">{requiredFields.map(([title, body]) => <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-4" key={title}><h3 className="font-semibold text-slate-100">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{body}</p></article>)}</div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6"><div className="rounded-[2rem] border border-amber-300/20 bg-amber-300/[0.06] p-6 sm:p-8"><p className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-300">GST and advance caution</p><h2 className="mt-3 text-3xl font-semibold">A proforma is not the final GST tax invoice</h2><div className="mt-5 grid gap-6 leading-7 text-slate-300 lg:grid-cols-2"><div className="space-y-4"><p>The generator can show estimated GST so the buyer can understand the expected commercial value. That estimate does not turn the document into a tax invoice, create input-tax-credit evidence or replace the invoice required for the actual taxable supply.</p><p>Use a clear “Not a Tax Invoice” label and a separate proforma reference. When the final billing event occurs, verify the actual place of supply, tax rate, taxable value, invoice date and required invoice fields.</p></div><div className="space-y-4"><p>If you receive an advance, a registered supplier may need to issue a receipt voucher or another prescribed document containing the relevant advance and tax particulars. A proforma sent before payment is not proof that the advance was received.</p><p>Read the official <a className="font-semibold text-amber-200 underline underline-offset-4" href="https://cbic-gst.gov.in/gst-invoice-rules.html" rel="noreferrer" target="_blank">CBIC invoice and receipt-voucher rules</a>, and ask your CA to review uncertain advance, export or place-of-supply treatment.</p></div></div></div></section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-2">
          <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Worked situations</p><h2 className="mt-3 text-3xl font-semibold">Proforma invoice examples by business type</h2><div className="mt-6 grid gap-4">{[["Freelancer or agency", "Website project ₹60,000: request 50% advance, state two milestones, show expected GST and convert the approved version into the final milestone invoice."], ["Manufacturer", "Custom components: list drawing reference, material, quantity, unit rate, production lead time, packing, freight and advance needed before manufacturing."], ["Trader or wholesaler", "Large order: confirm SKU, quantity, rate, stock validity, transport responsibility and expected interstate or intrastate tax treatment."], ["Exporter", "Overseas enquiry: add currency, buyer country, product details, Incoterm, shipment method, validity and bank information required for the commercial discussion."]].map(([title, body]) => <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5" key={title}><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{body}</p></article>)}</div></div>
          <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose-300">Avoid confusion</p><h2 className="mt-3 text-3xl font-semibold">Common proforma invoice mistakes</h2><ol className="mt-6 grid gap-3">{commonMistakes.map((mistake, index) => <li className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-6 text-slate-300" key={mistake}><span className="font-bold text-rose-300">{index + 1}</span><span>{mistake}</span></li>)}</ol></div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-6"><h2 className="text-3xl font-semibold">Proforma invoice FAQs</h2><div className="mt-6 space-y-3">{faqs.map(([question, answer]) => <details className="rounded-2xl border border-white/10 bg-white/[0.04] p-5" key={question}><summary className="cursor-pointer font-semibold">{question}</summary><p className="mt-3 text-sm leading-7 text-slate-400">{answer}</p></details>)}</div><div className="mt-8 flex flex-wrap gap-3"><Link className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold" href="/proforma-invoice-template">Proforma template guide</Link><Link className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold" href="/quotation-maker">Quotation maker</Link><Link className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold" href="/free-invoice">Final invoice maker</Link></div></section>
      <PublicFooterLinks />
    </main>
  );
}
