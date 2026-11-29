<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Verification commands

- Do not run `npm run build`, `next build`, or any production build after code changes unless the user explicitly asks for a build in the current request.
- Prefer targeted linting, type checks, `git diff --check`, and focused browser verification when they are sufficient.

## InvoiceWala SEO change discipline

- Read `SEO_CHANGELOG.md` before changing `/free-invoice`, `/free-invoice-generator`, or related SEO content.
- Keep `/free-invoice` and `/free-invoice-generator` as separate URLs. `/free-invoice` is the functional invoice maker; its complete tool must remain above all long-form SEO content and images.
- Do not change an existing URL, title, meta description, canonical, H1, tool calculation, PDF flow, signup behavior, or existing SEO section unless the user explicitly authorizes that exact change.
- Verify logged-out PDF behavior before changing download or login claims.
- Keep GST examples illustrative, state that rates and treatment vary, and avoid duplicating the dedicated GST landing pages.
- Append every SEO edit to `SEO_CHANGELOG.md` with an IST timestamp, exact files, additions/removals, unchanged elements, rationale, tests, deployment status, live verification, and GSC review dates.
- Never mark a prepared or merged change as deployed without verifying the live page and recording the deployment identifier.

## Public tool page layout and mobile rules

- On public tool and generator landing pages, render the working tool near the top, before long-form SEO explanations, examples, FAQs, and other supporting content. The page title and a short, useful introduction may precede the tool; do not force users to scroll through a long hero or promotional block to reach it.
- Keep the SEO content after the functional tool in the document order. Do not hide, defer, or remove that content to achieve the tool-first layout; preserve useful headings, explanatory copy, FAQs, and structured data so search engines and visitors can still understand the page.
- Make the page responsive from narrow mobile widths upward. Avoid fixed/minimum widths that cause horizontal page overflow; use min-width: 0 on grid/flex children, allow text and controls to wrap, and make genuinely wide tables or previews scroll within their own container.
- On mobile, keep form fields, buttons, document previews, and tool actions usable without sideways scrolling. Ensure the primary tool action is visible and comfortably tappable, and verify the full page at a phone-sized viewport after layout changes.
- When changing a tool page, retain its canonical URL, metadata, H1 intent, working behavior, and SEO sections unless the user explicitly authorizes a change to those elements. Add relevant internal links between adjacent tools and format guides without creating duplicate or competing pages for the same search intent.
