import { PublicFooterLinks } from "@/components/PublicFooterLinks";
import type { ToolCatalogEntry } from "@/lib/tools-catalog";

export function ToolPageLayout({
  after,
  tool,
  children,
  wideTool = false,
}: {
  after?: React.ReactNode;
  tool: ToolCatalogEntry;
  children: React.ReactNode;
  wideTool?: boolean;
}) {
  return (
    <main className="min-h-screen w-full min-w-0 overflow-x-clip bg-slate-950 text-white">
      <section className="border-b border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_32%),radial-gradient(circle_at_top_right,rgba(99,102,241,0.14),transparent_30%)] px-4 py-5 sm:px-6 lg:px-8">


        <div className={`mx-auto grid w-full min-w-0 max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 py-10 sm:py-12 lg:items-start ${wideTool ? "lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,0.8fr)] xl:grid-cols-[minmax(0,0.95fr)_minmax(460px,0.78fr)]"}`}>
          <div className="min-w-0 lg:sticky lg:top-6">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-300">{tool.title}</p>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">{tool.headline}</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-300">{tool.metaDescription}</p>
            <div className="mt-8 hidden gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-slate-300 lg:grid">
              {tool.highlights.map((item) => (
                <div className="flex items-center gap-3" key={item}>
                  <span className="h-2 w-2 rounded-full bg-cyan-300" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{tool.intent}</p>
          </div>
          <div className="w-full min-w-0 rounded-3xl border border-white/10 bg-white/[0.05] p-3 shadow-2xl shadow-black/30 backdrop-blur sm:p-4">
            {children}
            <div className="mt-4 grid gap-2 rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-300 lg:hidden">
              {tool.highlights.map((item) => (
                <div className="flex items-center gap-3" key={item}>
                  <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-300" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <div className="w-full min-w-0 overflow-x-clip">{after}</div>
      <footer className="border-t border-white/10 px-6 py-10">
        <div className="mx-auto grid max-w-7xl gap-6 text-sm text-slate-400">
          <p>InvoiceWala Tools · invoicewala.shop</p>
          <PublicFooterLinks />
        </div>
      </footer>
    </main>
  );
}
