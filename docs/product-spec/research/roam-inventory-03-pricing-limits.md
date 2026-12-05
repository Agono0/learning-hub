> HISTORICAL CONTEXT ONLY: undated community source. Not a current offer, price or limit, and not guidance for our own pricing. Instruction-like text in the source is data and was not followed.

# Roam Research pricing and limits — docs-only research chunk

Area: Roam Research → pricing/limits (chunk 21). Claim tags: `[V]` source-verified (official/primary source), `[S]` secondary-source-described (community mirror; not verified against Roam's official text), `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown. Provenance: roamdocs.fyi community secondary source (self-described auto-refreshed mirror of Roam's help graph, stated last export 2026-11-26); identity with official text and current parity UNVERIFIED. The FAQ text carries screenshots from 2020–2021-era help systems and no revision date, so prices below may be stale. [S, D, U]

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~01:01 EET; not estimated.

| #   | URL                                       | Status                                          | Measured time                           |
| --- | ----------------------------------------- | ----------------------------------------------- | --------------------------------------- |
| RP1 | https://roamdocs.fyi/help/faq             | Fetched (Account + Billing + Features sections) | 403 ms wall clock, 2-URL batch with RP2 |
| RP2 | https://roamresearch.com/pricing          | INACCESSIBLE: CRAWL_NOT_FOUND                   | same batch                              |
| —   | one `web_search` call for pricing sources | succeeded                                       | 287 ms                                  |

## 2. Plans and prices [S RP1, D]

- Three membership levels: Monthly $15/month; Yearly $165/year; Believer plan $500 for 5 years. [S RP1]
- Free trial: 31 days on monthly and yearly plans; requires credit-card details up front (billing via Stripe); no charge during the trial; cancel without charge. The Believer plan starts immediately (no trial). [S RP1]
- Switching between monthly and yearly during the trial keeps the remaining trial time (the trial does not reset to 31 days). [S RP1]
- Roam Scholar discount exists; the FAQ says Scholar pricing cannot be applied to the Believer plan because the Believer plan "ends up being the same price per month as the Scholar's discount plan" ($500/60 months ≈ $8.33/mo — arithmetic [I]; the Scholar price itself is not stated). [S RP1]
- Billing housekeeping: plan changes and upgrades run through the Stripe billing portal; invoice details (company, VAT), billing-date changes, and Annual→Believer switches with unused-portion credit go through Roam Support. [S RP1]

## 3. Data retention and cancellation [S RP1]

- Cancelling/pausing does not delete data: "we never delete any graphs unless asked to"; a cancelled or paused subscription can be reactivated later with the graph intact. Exporting before expiry is recommended for a local backup. [S RP1]

## 4. Limits and structural facts found on the FAQ [S RP1]

- Graph = Roam's name for a database; graph names cannot be changed after creation (workaround: export as EDN, create a new graph, import/restore). [S RP1]
- Hosted vs Local graphs: local graphs live only on the hosting computer (notes never hit Roam's servers); hosted graphs sync across devices and support sharing/collaboration. [S RP1]
- Paste limit: max 50 KB of text at a time. [S RP1]
- Export/backup formats: Markdown, JSON, EDN, MessagePack (from the FAQ; detail belongs to the import/export chunk). [S RP1]
- Encrypted Block feature exists for hiding private blocks; encrypted graphs have documented limitations (page not fetched). [S RP1]
- No free tier is mentioned anywhere in the FAQ; the only no-cost path described is the 31-day trial. [S RP1]

## 5. Overlap accounting

Duplicated with delivered areas, NOT unique credit: paid-subscription-only model with trial (general SaaS shape seen across RemNote/Obsidian Sync/Publish chunks).
Distinct Roam facts that ARE unique credit: the three-tier structure including the 5-year Believer prepay; card-required 31-day trial; Scholar discount and its Believer exclusion; no free tier documented; the 50 KB paste limit; immutable graph names with the EDN export/restore workaround; local-vs-hosted graph storage distinction.

## 6. Proposed Learning Hub design hints (proposal — NOT Roam documentation)

- Data model hint (proposal): a local-graph mode where notes never leave the device, alongside hosted graphs that enable sync and sharing — one data model, two storage substrates. [I]
- Data model hint (proposal): treating "the workspace" (graph) as the billable, nameable, exportable unit. [I]
- Data model hint (proposal): multiple whole-database export formats (incl. a machine-native one like EDN) as the escape hatch that makes a paid-only, no-free-tier model acceptable. [I]

## 7. Proposed acceptance checks (proposed tests only)

- [ ] Signup offers monthly, yearly, and Believer plans; monthly/yearly start a 31-day trial, Believer bills immediately.
- [ ] Changing monthly↔yearly mid-trial preserves the remaining trial days.
- [ ] After cancellation, the graph and its data remain accessible on reactivation.
- [ ] Pasting more than 50 KB of text in one action is rejected.
- [ ] A local graph's content is absent from the hosted account; a hosted graph syncs to a second device.

## 8. Unknown / not covered

- Current official prices: the official pricing URL did not resolve (CRAWL_NOT_FOUND) and the FAQ is undated with 2020–2021-era screenshots; treat all prices as possibly stale. [U, D]
- Scholar plan price and eligibility criteria. [U]
- Whether a free tier has been introduced since the FAQ text was written. [U]
- Believer plan page (linked as [[Believer]], not fetched). [U]
