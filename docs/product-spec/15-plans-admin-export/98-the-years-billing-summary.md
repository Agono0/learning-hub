# 15.98 The year's billing summary

Header: repo read at branch head `68ab76f2` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the one document an owner downloads at accounting time: a summary of a year's invoices with totals. The invoices themselves are `92-the-invoice-list.md` (IVL-001), the bulk archive is `54-downloading-all-invoices-at-once.md`, and the tax on each line is `71-sales-tax-on-invoices.md`; this file adds only the per-year roll-up.

Read in the tree before writing:

- the invoice storage behind `74-invoice-numbering.md` (NUM family)

### YBS-001 A yearly statement lists the year's invoices with net, tax and gross totals, matching the invoices exactly

- **Parent / sub-features:** IVL-001. Children YBS-001.1 (content), YBS-001.2 (correctness).
- **What it does:** For a chosen year, the owner downloads a single document naming every invoice of that year with its number, date, net, tax and gross, plus the year's totals, in the workspace's billing currency and language.
- **Rules and edge cases:**
  - 1. The year is the billing-timezone year (BIL-003), so an invoice issued at 00:30 on January 1 belongs to the year its number says (NUM-002 rule 2), and the summary agrees with the numbering.
  - 2. The totals are computed from the stored invoice rows, never from a separately maintained counter, so the summary can never disagree with the archive (54's family).
  - 3. Credit notes and voided invoices appear in the list with their effect on the totals shown as a separate line, per the corrections family (20), because a total that hides them invites a reconciliation call.
  - 4. The summary carries the seller identity (73's family) and the buyer's billing details (16's family) as of generation, with a note that historical invoices carry their own issue-time details.
  - 5. The document is a PDF in the invoice language (70's family), generated on request, never stored, because a stored summary goes stale the day a correction lands.
  - 6. A year with no invoices produces a one-line statement saying so, because an accountant needs the negative too.
  - 7. The summary is available to the owner and the billing contacts (16's family), nobody else, and its download is audited like an invoice download.
  - 8. A workspace on any plan, including free with past paid history, can download its summaries, per the billing hygiene rule that data access never depends on payment state (BIL-004).
  - 9. A dispute-open invoice (CBK-001) is marked in the list, because the summary is what the accountant works from.
  - 10. The currency is the year's billing currency; a currency change mid-year (46's family) splits the summary by currency with a subtotal each, never a converted merge.
- **Data:** none new; the summary reads the invoice rows.
- **API and events:** a summary-generation route (`new`); the download lands in the audit trail (PRM-040).
- **UI:** a Year summary download on the billing screen next to the invoice list.
- **Repo placement:** the generator next to the invoice rendering code (`new` module); shares the PDF pipeline with the invoices.
- **Dependencies:** IVL-001, NUM-002, BIL-003, BIL-004, the families of 16, 20, 46, 54, 70, 71, 73, CBK-001, PRM-040.
- **Acceptance:**
  - [ ] Totals derive from the invoice rows and agree with the archive.
  - [ ] Corrections show as their own lines; a currency change splits the year.
  - [ ] Access follows billing-contact rules on every plan.
- **Test plan:** a totals-agreement test; a timezone-boundary year test; a correction-line test; a split-currency test.
- **Sources:** our design; the annual statement is the standard accounting ask.
- **Baseline:** [ ] verify the invoice rows carry net, tax and gross as separate stored fields before deriving totals.
- **Arabic and RTL:** the PDF follows the invoice language rule; Arabic summaries use the same number formats as the invoices.
