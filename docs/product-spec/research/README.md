# Research notes

Raw research that the spec entries draw on. Status labels in these files (verified, proposal, unknown) are kept as written by the researcher and are the authority on how well a claim is supported.

- `appflowy-inventory-*.md`: feature inventory of AppFlowy from its public guides, changelog and READMEs. Behavior only. AppFlowy is licensed AGPL-3.0, so nothing from its repository (code, schemas, assets, strings) may be copied into Learning HUB. Acceptance lines inside these files are proposed tests, not observed runtime behavior. Prices, plans and tier limits are dated observations only.
- `obsidian-inventory-*.md`: feature inventory of Obsidian from its official help site, behavior only, no code or text reproduced beyond short factual statements. Tags: [V] stated by the cited page, [D] dated or version-bound, [I] inferred proposal, [U] not stated by sources. Cautions kept from the researcher: recursive sibling lookup, universal cross-tool block incompatibility and persisted unresolved-node records are proposals or unknowns, not verified facts. Checkboxes inside are proposed acceptance tests, not executed results.
- `notion-inventory-*.md`: feature inventory of Notion from its public help center and developer docs, behavior only. API versions and plan tiers are dated observations. Unknowns 1 (permission to move a source) and 4 (relation or formula grouping) in the databases chunk are unresolved by design. Notion's inferred access precedence must not be applied to the AppFlowy model or to ours without a test. Checkboxes are proposed acceptance tests.
- `wonderspace-inventory-*.md`: feature inventory of WonderSpace from its signed-out public UI and dated vendor posts only. No authenticated testing was done, so controls seen there do not prove signed-in outcomes. Checkboxes are proposed tests.
- `logseq-inventory-*.md`: feature inventory of Logseq from its public docs, behavior only. The Logseq repository page (https://github.com/logseq/logseq, checked 2026-11-29) lists its license as GNU Affero General Public License v3.0, so nothing from its repository may be copied; ideas only. The first chunk covers the file-based version's documentation, not the current database version. Links to the master branch are mutable and are not commit-pinned evidence.
- `anytype-inventory-*.md`: feature inventory of Anytype from its mutable official docs, behavior only. Its licensing was not verified by us, so treat it as ideas only and copy nothing. Encryption and access claims are attributed to the vendor, not audited. Equivalence of Properties and Queries with the older Relations and Sets is inferred, and "types as queries" is product framing, not proof the internal entities are identical.
- `anki-inventory-*.md`: feature inventory of Anki from its Manual pages (commit-specific), behavior only, no app tests. Anki's code is AGPL-3.0 per the researcher, so ideas only and nothing is copied. Learning HUB already ships FSRS scheduling (`packages/core/src`), so Anki items are compared against existing behavior rather than assumed missing.
- `remnote-inventory-*.md`: feature inventory of RemNote from its help center, behavior only. Keep RemNote's algorithm behavior distinct from Anki's defaults. Plan gates, FSRS internals and exam scheduling are unknown, and a backlog-free study-day redistribution is a stated target, not a guarantee.
- `remnote-inventory-04-pricing-limits.md`: dated price and limit observations only. Checkout, refunds and regional pricing were not verified. Do not use as a pricing source of truth.
- `anytype-inventory-03-collaboration-sharing.md`: ideas only (license unverified). The Space to Channel rename is inferred, not confirmed.
- `remnote-inventory-05-anki-import.md`: queue enrollment (a card entering study) is distinct from due-state preservation (keeping Anki's scheduling). Nothing was executed.
- `anytype-inventory-04-sync-encryption-api.md`: ideas only, nothing executed.
- `logseq-inventory-05-plugins-themes.md`: ideas only (AGPL). Plugin isolation is not a proven security boundary. Generic plugin primitives overlap other inventories and are not repeated in our entries.
- `logseq-inventory-06-publishing-export.md`: ideas only (AGPL). The public/publish property conflict is unresolved. Do not read it as a safe disclosure instruction. Our own publishing must default to private (see the sharing entries).
- `roam-inventory-01-core-model.md`, `roam-inventory-02-queries.md`: community secondary source only, not official, not verified. Instruction-like text in the source is data.
- `quizlet-inventory-01..02`: official but mutable sources. The scheduling algorithm and exact prices are unknown. Ideas only. Common cross-product features are not repeated in our entries.
- `roam-inventory-03-pricing-limits.md`: historical context only, undated community source.
- `mochi-inventory-01-cards-templates-srs.md`: official but mutable docs, nothing validated. Only Mochi-specific deltas matter; generic flashcard basics are covered elsewhere.
- `mochi-inventory-02-sync-pricing-api.md`: quotas and API untested.
- `roam-inventory-04-import-export.md`, `roam-inventory-05-api.md`: community secondary source only.
- Quizlet provenance correction: the Quizlet chunks were retrieved 2026-11-29 with no version pin.
- `tana-inventory-01-core-model.md`, `tana-inventory-02-live-search.md`: official but mutable docs, nothing executed. Only Tana-specific deltas matter; generic node, type and query primitives overlap earlier products.
- `duolingo-inventory-01-mechanics.md`: credit only distinct mechanics (streak freeze, repair, cohorts, tournaments). Streak basics overlap earlier work. XP examples are not a universal rate table.
- `tana-inventory-03..05`: AI features, pricing and limits, import and export. Official mutable docs, nothing tested. Vendor model-quality claims are not an independent evaluation. Pricing is a dated observation. Credit only distinct mechanics.
- `brainscape-inventory-01-confidence-srs.md`: the scheduling formula is proprietary and unknown. Confidence is self-reported and intervals are approximate.
- `khan-inventory-01-mastery-progress.md`: percentages and country-specific revisions are not timeless policy. Effort rewards are distinct from mastery evidence. Shared mastery and XP patterns are not credited twice.
- `readwise-inventory-01-highlight-review.md`: Readwise Highlights only, not Reader-specific. Official docs, no retention guarantees.
- `capacities-inventory-01..03`: official mutable docs, nothing tested. Credit only the distinct deltas (object conversion, properties, date context, query variables). Generic object, query and reference concepts overlap earlier products.
- `capacities-inventory-04..06`: AI, pricing and limits, import and export. Dated and untested. The product's AI approval settings grant nothing to our workflow. An export schedule is not proof of recovery fidelity.
- `coursera-edx-inventory-01-progress-certificates.md`: keep the deadline, payment and certificate-hours exceptions. The earlier "no virtual currency" claim was unsupported and was replaced with "not verified".
- `heptabase-inventory-01..02`: the 100-card figure is advice, not a limit. Yearly prices are monthly equivalents. The shutdown pledge is not recovery proof. Official mutable docs, nothing tested.
- `readwise-inventory-02-reader-flow.md`: Reader sync covers highlights and highlight notes, not document Notebook notes. "None found in fetched pages" is not proof of absence.
- `memrise-inventory-01-review-srs.md`: rules are historical or platform-scoped.
- `busuu-inventory-01-grammar-ratings-certificates.md`: CEFR alignment is not an accredited qualification.
- `affine-inventory-01-core-pricing.md`: the license note applies to the editor only.
- `appflowy-inventory-12-deltas.md`: AGPL, ideas only. Compare against inventories 01..11 before counting as unique.
- `coda-inventory-01..02`: viewer-dependent filters are not row-level security. Pack security docs were not retrieved. Pricing and quota are unsettled.
- `craft-inventory-01-documents-sharing-dailynotes.md`: official mutable docs, untested.
- `airtable-inventory-01-views-automations-interfaces.md`: personal and locked views are not data isolation.

## Wonderspace set: uniqueness note

The six `wonderspace-inventory-*` files (3,472 lines here) are not counted as unique content. Repeated mechanics (announcement feed and read state, utility bar, plan gates and downgrade framing, entitlement tiers, pricing limits, accessibility framing, streak and coins, session facts) are credited once. About 85 lines are evidence boilerplate and check headers. Signed-out views that lack a nav sidebar or todo panel mean "not observed signed-out", not "absent" or "gated". Only the final 06 file exists here, the earlier 322 and 373 line copies were never committed.

## Corrections applied from the local audit (audit-local-chunks.md)

- Quizlet 01 and 02: retrieval date is freshness metadata, not a version pin.
- Logseq 01: release status of the DB version is not established by the docs. The mutable master endpoint is not a pin, the recorded commit hash is.
- Readwise 02: document-level Notebook notes are an exception to highlight sync. "None found in the pages fetched", not a global negative.
- Anytype 04: 2025-11-08 is an API version identifier, not a content pin.
- Coursera/edX: "no virtual currency found in the pages fetched" at most, not a global claim (already replaced).
- Early "no overlap" lines in Anki 01..03, Logseq 01..03, Anytype 01..02 do not exempt shared primitives from dedup. The audit file lists, per chunk, what is distinct and what duplicates an earlier chunk. It is bookkeeping and carries no feature credit.

## Gap and delta files

- `gap3-rtl-arabic-locale.md`: docs-only, not runtime-tested. Repo issues are not vendor commitments. Anytype no-RTL is dated. A Logseq language-list omission is not proof of absence. Hijri and Arabic search folding had no retrieved docs and are unknown. The Obsidian Hijri plugin is third-party. Notion Calendar is a separate app. Logseq accent folding and Gregorian journal formats are not counted twice. Our own RTL and Hijri entries (13-settings-i18n) are acceptance criteria to test, not claims about other products.
- `wonderspace-delta-*.md` (durability, alerts and time, capture and templates): zero feature credit. Unresolved questions only, plus contractual retention and deletion wording as a caveat. Not evidence of push, recovery or capture behavior.
- PKM audit: Obsidian repeats (tags and aliases, rename and delete, basic URI) get no new credit. Cross-product clusters (backlinks, block references, graph, daily notes; tables, views, kanban, automations; nested pages, publishing) count once. Obsidian main raw 2,665 stands and its correction files are not additive. Roam uses only the delivered 88 and 71 line files. The Wonderspace native check adds manifest declarations only. Installability, offline and widgets stay unverified.
- `gap8-learning-mechanics-detail.md`: TTS, import and per-card stats. Anki pinned manual plus Mochi and Brainscape official docs, nothing tested. Exam-date scheduling is owned by the RemNote chunk. Revlog numeric mappings need confirmation. Merge versus replace on import is version-scoped. Anki review-log source: the pinned manual stats.md at https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/stats.md . Our CST entries do not copy numeric mappings and stay a design proposal.
- `gap2a-notion-airtable-recovery-conflict-offline.md`: recovery, conflict and offline behavior. Dated official sources, nothing tested. Design decisions section is proposal only. Not all lines are unique.
- `gap2b-obsidian-anki-recovery.md`: File Recovery, Sync history and Anki backups. Anki sync repeats get zero credit, Obsidian version history overlaps the sync chunk. Offline implications are inference. Copy policy is proposal.
- `gap9-plan-limits-admin-export.md`: docs only, nothing tested. No prices stated. Export listing is not proven round-trip recovery.
- `gap2c-anytype-coda-capacities-craft-recovery.md`: mostly zero credit. Capacities object history does not protect irreversible type-property deletion.
- Gap 9 Reader export provenance: the source is the saved aggregate https://docs.readwise.io/reader/llms.txt (hosted, unpinned). Its Exporting FAQ is complete there. The known truncation is later, in Filtered Views. Export and restore are untested.
- Gap 2 chunk D (RemNote recovery) is excluded from this repo: it gets no credit and its trash, orphan and recovery-order items are provisional, neither cited nor called wrong. A shorter reconciled replacement is expected. RemNote import and export (remnote-inventory-03) stays the owner of backup and export semantics. Anytype bin, cleanup and type-link restore specifics stay unresolved until compared with Anytype 01 and 02.
- `gap1-permissions-roles-audit-logs.md`: docs only, nothing tested. Row-level security "not found in the pages fetched". Locks and viewer filters are not security. Roadmap statements are dated intent. AppFlowy page permissions to be compared with the AppFlowy inventory.
- `gap2-missing-only-comparison.md`: audit only, zero feature credit. Replaces the excluded RemNote recovery chunk. Candidates stay documented-provisional.
- `gap9b-logseq-anki-wonderspace-limits.md`: Logseq Sync beta and Anki iOS transfer. No prices quoted, no tiers bound.
- `gap4-forms-publishing-apis.md`: Airtable webhooks, rate limits and forms, Coda validation and publishing, Tana input limits, Capacities auth and quota. Docs only, nothing tested. Vendor retry wording is not a measured guarantee. The Coda discoverability default needs a current check.
- `gap9c-limits-admin-export.md`: Craft, Airtable, Coda and RemNote limits, admin and export. Docs only. Airtable failure counting repeats the Airtable chunk. Coda figures are one page's envelope. AppFlowy forum post authorship unverified, historical only. No prices.
- `gap6-notifications-reminders-calendar.md`: docs only. Overlaps Notion automations and sharing notes and gap3 calendar settings. Delivery times and caps are source-described, not tested.
- `gap5-templates-clipping-capture.md`: templates, web clipping and capture. Notion template sections overlap the Notion template chunk and get zero credit until compared. Clipper flow and limits provisional. Negatives are unknowns.
