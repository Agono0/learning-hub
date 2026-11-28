> BOOKKEEPING: comparison audit (34 lines) against 21 earlier files only, not a global dedup. Logseq 02 to 06 identical to originals, Logseq 01 in bro's copy had two stale regressions, so use the original's DB status and commit pin. Full duplicates: Notion database templates, Obsidian Sync plan limits. Partial: database reminders, app-open badge and email, allowed domains, Enterprise publishing. Zero credit.

# Duplicate-exclusion comparison: my delivered chunks vs recovered peer originals (21 files)

Basis: zip `00-earlier-originals-b0e8ec51.zip` (Notion inventory 00–05b, Logseq inventory 01–06, Obsidian links/canvas/plugins/graph/sync + corrections), received 2026-11-29 01:36 EET. Originals treated as external data; compared by diff and targeted grep against my delivered files in /downloads/learning-hub-research/. Old novelty claims inside the originals were not credited. No new research. Peer's old numbering matched by content: Notion 433 = notion-inventory-03-templates, 1001 = notion-inventory-01-databases, 512 ≈ notion-inventory-05-api (API/admin surface); Logseq DB 1066/1067 = see item L2.

## A. Duplicate exclusions (my item → original that already covers it)

1. **logseq-01..06 (mine) = logseq-inventory-01..06 (originals).** Chunks 02–06 are byte-identical (diff: 0 changed lines). Chunk 01 differs in 3 lines only, two of them wording regressions in MY delivered copy where the ORIGINAL is correct: (a) mine asserts the DB version is "unreleased" [I]; the original states only "The docs do not establish the release status of the DB version" — original wins; (b) my ledger line labels `api.github.com/repos/logseq/docs/commits/master` "Repo pin:"; the original correctly labels it "Mutable master-head endpoint (not a pin; the pin is commit db1d242dfb09b56013bfd8c16d55fba0788c48de)" — original wins. The third diff is italic style only. Zero credit for my logseq-01..06; the originals are canonical, including their two corrections.
2. **gap5-01 §3 Notion database templates → notion-inventory-03-templates (433).** Every mechanic I listed (per-database scoping, preset property values, relation-property caveat, repeating cadences daily/weekly/monthly/yearly with interval/start/time, nesting rules incl. no-daily-parent and 3-level cap, use paths) appears in notion-03 §§3.1–3.4 plus its edge-case tables — with more depth (default template, API application, Marketplace, placeholders). Zero credit for gap5-01 §3.
3. **gap9-01 §2.2 Obsidian Sync plan limits → obsidian-inventory-05-sync §2.** Plan comparison, storage-exhaustion behavior, downgrade/expiry, region choice all covered. Zero credit for that portion.
4. **gap6-01 §2.1 database-reminder bullet → notion-inventory-01-databases (1001), property catalog.** Original line: date property carries `Remind` plus `Date format & timezone`. Partial exclusion of that one bullet.
5. **gap6-01 §2.2 open-app badge-vs-email rule → notion-inventory-04-sharing** ("If Notion is open on any device... inbox badge rather than email; if closed, email"). Partial exclusion of that one rule.
6. **gap9-01 §3.1 allowed-email-domains item → notion-inventory-04-sharing** (allowed/verified domains join as members); **Enterprise disable-publishing toggle → notion-04 §security** (Settings → Security toggle, takes live Sites down). Partial exclusions; rest of §3.1 survives (below).

## B. Surviving missing-mechanic candidates (verified absent from the recovered originals)

Sources are in each chunk's own ledger; all retrieved 2026-11-29, no version pins unless noted.

- **gap5-01 §2 Notion Web Clipper** — zero clipper mentions across notion-00..05b. Source: notion.com/help web-clipper pages (in gap5-01 ledger).
- **gap5-01 §4 Logseq templates** — no template coverage in logseq-inventory-01..06. Source: commit-pinned Logseq docs (pin db1d242...).
- **gap6-01 §2.1** inline `@remind` syntax, person-mention reminders, delivery channels (inbox Updates filter, desktop/mobile push, email fallback, 5-minute rule), recurring reminders = documented roadmap gap — none in originals. **§2.2** trigger inventory, person-property no-unsubscribe rule, meeting-detection prompt, Slack/Teams relays (6-digit code), suppression rules, sound/vibration documented gap — none in originals. **§2.3 Notion Calendar sync/admin** and **§2.4 time zones** — zero Notion Calendar coverage in originals. Sources: notion.com/help reminders + notification-settings + Notion Calendar help (gap6-01 ledger).
- **gap9-01 §2.3 Notion plan limits** (pricing page) — originals read no pricing page (notion-00 §6 confirms); only scattered plan gates exist there. Source: notion.com/pricing.
- **gap9-01 §4.1 Notion full export** — originals explicitly did not read it (`/help/import-export` CRAWL_NOT_FOUND, notion-00 §6). Source: notion.com/help/export-your-content.
- **gap9-01 §3.1 remainder**: permission-aware settings search, sidebar presets, member CSV export, member-request toggles, disable-duplication-across-workspaces, disable-export toggle, workspace deletion flow. Source: notion.com/help/workspace-settings.
- **gap9-01 §2.2 Obsidian commercial-licensing portion** — originals cover only plugin licenses. Source: obsidian.md/pricing.
- **gap9-02 entire** — Logseq Sync explicitly "out of this area's scope" in the originals (logseq-inventory-03 §5 overlap note); no Anki/Wonderspace originals exist. Sources: Logseq Sync docs (BETA), Anki pages, Wonderspace pricing (gap9-02 ledger).
- **gap3-01 entire (RTL/Arabic locale survey incl. Hijri)** — zero RTL/Arabic/Hebrew mentions in all 21 originals.
- **onboarding-01** — Notion teammate-onboarding pattern, sandbox-first, sequenced curriculum, start-here verified absent from notion-00..05b (only incidental mentions); Duolingo and Khan have no originals at all.
- **anytype-01..04 and gap9-01 §2.1 Anytype tiers** — no Anytype originals recovered; they stand as first coverage, nothing to compare (not "distinct" — unverifiable against anything).
- **All other product chunks** (anki, quizlet, mochi, duolingo, brainscape, khan, readwise, coursera-edx, memrise, busuu, goodnotes, notability, onenote) and **gap7-01, gap8-01** — no originals exist for these products; no comparison possible.

## C. Notes

- The Logseq DB-version question (peer numbering 1066/1067) resolves by content: no DB-version mechanics chunk exists in the recovered set; the only DB-version content is the provenance caveat in logseq-inventory-01 (wording above). Nothing to credit or exclude there.
- No credit claimed for audit bookkeeping. The two logseq-01 wording fixes should propagate from the original into any assembled version (mine is the stale copy).
