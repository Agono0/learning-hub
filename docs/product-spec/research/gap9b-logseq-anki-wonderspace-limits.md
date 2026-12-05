> CAUTION: Logseq Sync beta contract and Anki iOS transfer. Prices are dated and storefront-specific and are not quoted. A three-column pricing table lacks a header, so no tiers are bound from it. Wonderspace limits repeat account file 06 (no credit). AnkiWeb sync repeats get zero credit.

# Learning Hub research: Gap 9 chunk 2 — Logseq, Anki, Wonderspace plan limits, admin, export

Scope: gap 9 (plan limits, team admin, full export) for the three lane products not covered by gap9-01. Only missing distinct mechanics are retained; export mechanics already delivered in logseq-06 and gap8-01 are credited, not repeated.

## 1. Provenance and source state

- Official sources only: Logseq docs repo (commit-pinned raw), logseq.com, apps.ankiweb.net, docs.ankiweb.net FAQ, Apple App Store listing for AnkiMobile, wonderspace.app pages.
- Hosted pages: no version pin available; retrieved 2026-11-29. Logseq docs pages are commit-pinned raw files (immutable pins). [V][D]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (Logseq Sync.md pinned raw, logseq.com/pricing, wonderspace.app home, faqs.ankiweb.net page, apps.ankiweb.net): 01:16:36.382–01:16:40.072 (3.69 s, 5 URLs). Batch 2 (docs.ankiweb.net FAQ redirect target, www.wonderspace.app/pricing, wonderspace.app/track, App Store AnkiMobile, Export.md pinned raw): 01:16:48.599–01:16:49.540 (0.94 s, 5 URLs). Batch 3 (wonderspace.app/pricing apex retry): 01:17:35.390–01:17:40.289 (4.90 s, 1 URL). [V]
- Inaccessible or partial sources, reported:
  - logseq.com/pricing returned only the page title (JS-rendered shell, no pricing content). No Logseq marketing-page pricing claims are made here. [V — fetch result]
  - www.wonderspace.app/pricing returned undecodable compressed bytes; the apex retry (wonderspace.app/pricing) rendered, but its comparison table cuts off mid-list after the Spotify-widget row. Rows after that point were not seen. [V — fetch result]
  - faqs.ankiweb.net is a redirect stub; the target docs.ankiweb.net page was fetched instead. [V]
  - The App Store listing includes user reviews; those are third-party text and are not used as evidence for any claim below.

## 2. Plan limits and pricing

### 2.1 Logseq Sync (official docs, BETA)

- Logseq Sync is documented as a paid feature providing encrypted synchronization of graphs between devices, marked BETA on the pinned page. Platforms: all except Web and Publish Web. [V — Logseq Sync.md, pinned]
- Current access path documented on the pinned page: available to all active Open Collective contributors at the $5 or $15 per month tiers. [V][D — pinned page authored 2026-11-27; beta terms can change]
- Documented limits and shape: syncs up to 10 graphs across Desktop, Android, and iOS; sync is a per-graph choice, so some graphs can stay local-only; each graph is end-to-end encrypted with a password using age encryption, including file contents, file names, and paths; encrypted data is stored on AWS; sync runs automatically in the background with a manual "Sync now" force. [V — Logseq Sync.md, pinned]
- Documented exclusions: do not use Sync alongside third-party sync services (iCloud, Syncthing, Dropbox); using Sync with git is discouraged (a graphs-txid.edn file must not be committed). [V — Logseq Sync.md, pinned]

### 2.2 Anki pricing model (official pages)

- The computer version is free for all major platforms; the download page shows current desktop version 26.09.4 at retrieval. [V][D — apps.ankiweb.net]
- AnkiWeb synchronization is documented as a free service. [V — apps.ankiweb.net]
- AnkiMobile (official iOS app) is a paid one-time purchase: $24.99 on the US App Store at retrieval; the listing states sync is included at no extra cost ("no subscription, no sync fees"), purchase covers all devices on one Apple ID, Family Sharing is supported, and educational institutions can use Apple's Volume Purchase Program for bulk discounts. [V][D — App Store listing, US storefront, retrieved 2026-11-29]
- The official FAQ frames AnkiMobile as the funding mechanism for the free desktop version and free AnkiWeb sync ("my way of putting food on the table and supporting future development"). [V — docs.ankiweb.net FAQ]
- AnkiDroid (Android) pricing is not stated on any official page fetched here. [U]
- No usage caps or plan tiers are documented on the pages fetched; the marketing page states Anki handles decks of 100,000+ cards. [V — apps.ankiweb.net]

### 2.3 Wonderspace tiers (official pricing page)

- Three tiers are shown: Free ($0), Pro ($3.99/month billed yearly, listed usual price $5.99, "Annual 33% off"), Unlimited ($4.99/month billed yearly, listed usual price $7.99, "Annual 38% off"). [V][D — wonderspace.app/pricing, retrieved 2026-11-29; yearly-billing prices as displayed]
- Free tier includes, as displayed: limited todos, limited track sessions, 45 minutes/day of Live Background, no "Advance Analytics", no cloud sync. [V]
- The comparison table lists three ascending capability columns; the rendered header labels only "Free" and "Unlimited" are visible in the extraction, so binding the middle column to Pro is inferred from ascending values and price order. [I — column attribution]
- Limit rows visible before the table truncated (ascending Free / middle / top column): editable sessions 5 / 10 / unlimited; tags 3 / 10 / unlimited; minimum session duration for data saving 10 min / 5 min / no minimum (a second row shows 20 min / 5 min / no minimum, apparently for a different feature; the page does not label the difference in the extracted text [U]); live themes access 45 min/day / unlimited / unlimited; custom static background uploads 1 / 10 / 50; mood journal logs 30 / unlimited / unlimited; Pomodoro settings saved on device / saved on device / synced across devices; data storage/history last 7 days / unlimited / unlimited; cloud sync cadence every 7 days / daily / instantly; Spotify widget loads default playlist / loads last-used playlist / loads last-used playlist. [V — pricing page, partial table]

## 3. Team and workspace admin

- Logseq: the Sync FAQ answers "Can I use Sync with other users?" with "This isn't supported yet." No other team or multi-user admin surface appears in the pages fetched. [V][D — Logseq Sync.md, pinned]
- Anki: no team, organization, seat, or admin concept appears in the pages fetched (apps.ankiweb.net, official FAQ, App Store listing). Sharing is documented only as deck sharing (a community contribution route), not workspace administration. [V — scoped to pages fetched]
- Wonderspace: no team or admin surface appears in the pages fetched (home, /track, /pricing); the product presents as a single-user workspace there. [V — scoped to pages fetched]

## 4. Full export

- Logseq: full-export contract is already delivered in logseq-06-publishing-export (scope x format matrix: graph/page/block/selection x EDN/JSON/Standard Markdown/OPML/Roam JSON/HTML/PNG/text, per-format transform options). The Export.md pinned page was re-fetched here and matches; nothing distinct to add. [V]
- Anki: full-export contract (.apkg with media and scheduling, .colpkg full-collection backup) is already delivered in gap8-01. One distinct addition: the official App Store listing documents import and export over USB or AirDrop on iOS as an alternative to sync. [V — App Store listing]
- Wonderspace: no data-export surface appears in the pages fetched. [V — scoped to pages fetched]

## 5. Design ideas for Learning Hub (proposal, not product behavior)

- Paid sync as the single monetized feature, gated during beta through an external contributor membership (Logseq pattern: $5/$15 Open Collective tiers), with per-graph opt-in and E2E encryption as the paid value. [I — informed by 2.1]
- One-time-purchase mobile app funding a permanently free desktop and sync tier (Anki pattern), as an alternative to subscription gating. [I — informed by 2.2]
- Freemium differentiation through soft-usage limits rather than feature locks: session counts, tag counts, history windows (7 days vs unlimited), sync cadence (weekly vs instant), and upload quotas (Wonderspace pattern). [I — informed by 2.3]

## 6. Overlap with the delivered-chunk index

- Logseq export contract: owned by logseq-06-publishing-export; re-verified, no new semantics.
- Anki .apkg/.colpkg export: owned by gap8-01-learning-mechanics-detail. Anki FSRS/SM-2 scheduling mentions in the App Store listing duplicate anki-01..03 and are not credited here.
- Logseq encryption detail overlaps nothing in my partition's delivered chunks; the Sync feature itself was not covered by logseq-01..06 (checked: none of the six chunks covers Sync), so 2.1 is distinct.
- Wonderspace product chunks (focus, themes, audio, tasks, stats/journal, accounts) are owned by another worker; I did not inspect them. If that worker's accounts chunk already covers the pricing tiers, credit 2.3 to them.
- Distinct in this chunk: Logseq Sync access path, limits, and encryption contract; Anki free-desktop/free-sync/paid-iOS pricing model with figures; Wonderspace three-tier limits ladder.

## 7. Source ledger (exact URLs)

Commit-pinned raw (immutable pins):

1. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Logseq%20Sync.md (authored 2026-11-27T10:33:48Z)
2. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Export.md (same pin; re-verified against logseq-06)

Hosted pages (no version pin available; retrieved 2026-11-29): 3. https://logseq.com/pricing (JS shell, title only — no content usable) 4. https://apps.ankiweb.net/ (Anki official download/marketing page) 5. https://faqs.ankiweb.net/why-does-ankimobile-cost-more-than-a-typical-mobile-app.html (redirect stub) 6. https://docs.ankiweb.net/faqs/why-does-ankimobile-cost-more-than-a-typical-mobile-app (redirect target, fetched) 7. https://apps.apple.com/us/app/ankimobile-flashcards/id373493387 (US App Store listing; review text not used as evidence) 8. https://www.wonderspace.app/ (home) 9. https://www.wonderspace.app/track (track page) 10. https://www.wonderspace.app/pricing (undecodable response — inaccessible) 11. https://wonderspace.app/pricing (apex; rendered, comparison table truncated mid-list)
