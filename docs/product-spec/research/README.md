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
- `quarantine/duolingo-inventory-01-mechanics.md` QUARANTINED: credit only distinct mechanics (streak freeze, repair, cohorts, tournaments). Streak basics overlap earlier work. XP examples are not a universal rate table.
- `tana-inventory-03..05`: AI features, pricing and limits, import and export. Official mutable docs, nothing tested. Vendor model-quality claims are not an independent evaluation. Pricing is a dated observation. Credit only distinct mechanics.
- `brainscape-inventory-01-confidence-srs.md`: the scheduling formula is proprietary and unknown. Confidence is self-reported and intervals are approximate.
- `quarantine/khan-inventory-01-mastery-progress.md` QUARANTINED: percentages and country-specific revisions are not timeless policy. Effort rewards are distinct from mastery evidence. Shared mastery and XP patterns are not credited twice.
- `quarantine/readwise-inventory-01-highlight-review.md` QUARANTINED: Readwise Highlights only, not Reader-specific. Official docs, no retention guarantees.
- `capacities-inventory-01..03`: official mutable docs, nothing tested. Credit only the distinct deltas (object conversion, properties, date context, query variables). Generic object, query and reference concepts overlap earlier products.
- `capacities-inventory-04..06`: AI, pricing and limits, import and export. Dated and untested. The product's AI approval settings grant nothing to our workflow. An export schedule is not proof of recovery fidelity.
- `coursera-edx-inventory-01-progress-certificates.md`: keep the deadline, payment and certificate-hours exceptions. The earlier "no virtual currency" claim was unsupported and was replaced with "not verified".
- `heptabase-inventory-01..02`: the 100-card figure is advice, not a limit. Yearly prices are monthly equivalents. The shutdown pledge is not recovery proof. Official mutable docs, nothing tested.
- `quarantine/readwise-inventory-02-reader-flow.md` QUARANTINED: Reader sync covers highlights and highlight notes, not document Notebook notes. "None found in fetched pages" is not proof of absence.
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
- `gap6b-notifications-calendar-timezones.md`: reminder lifecycle and calendar edge cases across eleven PKM tools. Provisional novelty. Timing is vendor-described. AppFlowy forum demo gets no credit.
- Obsidian adjudication (by us, against `obsidian-inventory-05-sync.md`): the Sync history sidebar in gap2b is already in 05 section 7.1, zero credit. File Recovery snapshot mechanics (two intervals, device-local, `.md` and `.canvas` only) are a real delta, since 05 mentions File Recovery only as an exclusion and a plugin-table row elsewhere. Obsidian Sync plan, storage and version-history retention items in gap2b and gap9 repeat the 05 plan and storage sections, zero credit. The Obsidian licensing FAQ line in gap9 section 2.2 is unrelated to Sync and kept as context only, with no prices.
- `gap7-platform-accessibility-performance.md`: documented settings, policies and platform floors, not an audit. edX policy dated 2020. Coursera endpoint failed. Offline and AnkiMobile items are candidates.
- `moodle-inventory-01-assessment-release.md`: GPL, ideas only. Docs only, nothing executed. v5.3 items version-gated. Arabic and RTL unknown.
- `quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` QUARANTINED: docs only, no app tested. No RTL claim either way. No licensing claim cited.
- `moodle-inventory-01-assessment-release.md`: GPL, ideas only. Docs only, nothing executed. v5.3 items version-gated. Arabic and RTL unknown.
- `quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` QUARANTINED: docs only, no app tested. No RTL claim either way. No licensing claim cited.
- `moodle-inventory-01-assessment-release.md`: GPL, ideas only. Docs only, nothing executed. v5.3 items version-gated. Arabic and RTL unknown.
- `quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` QUARANTINED: docs only, no app tested. No RTL claim either way. No licensing claim cited.
- `todoist-inventory-01-task-workflow-recurrence.md`: proprietary, docs only, nothing tested. No license URL cited. Arabic support unknown. Plan gates source-dated. Compared against our `packages/core/src/tasks` module in 19-study-planning.
- `canvas-inventory-01-assessment-api.md`: AGPL, ideas only. API contract, unexecuted. Dedup against Moodle.
- `notability-inventory-01-ink-audio-math.md`: docs only. Arabic in transcription only. No license claim.
- `classroom-inventory-01-api-contract.md`: API contract, unexecuted. Header license claims disregarded.
- License repairs, no feature credit: Todoist terms https://todoist.com/terms and TickTick terms https://ticktick.com/about/tos are restricted-use grants only. TickTick license otherwise unknown. Goodnotes terms https://www.goodnotes.com/terms-and-conditions replace the earlier premature "EULA confirmed".
- `onenote-inventory-01-ink-audio-search-ocr.md`: docs only. Arabic unknown.
- `audit-family-d-todoist.md`: zero feature credit.
- `original-idea-01-arabic-text-engine.md`: original ideas, separate count, not research.
- `audit-family-d-todoist-v2.md`: zero feature credit, replaces earlier audit.
- `feature-type-coverage-matrix.md`: zero credit, drives gap-fill.
- `audit-learning-ink.md`: zero credit.
- `sunsama-inventory-01-planning.md`: sourced research, official help. No license or language claim.
- `typeform-inventory-01-forms.md`: docs only. Arabic unknown. No license claim.
- `evernote-inventory-01-notes.md`: docs only. Arabic not proven. No license claim.
- `evernote-inventory-01-notes.md`: replacement copy, docs only. Terms URL cited, restricted grant.
- `brilliant-inventory-01-assessment.md`: docs only. Docs gaps are not negatives.
- `ticktick-inventory-01-task-workflow.md`: docs only. Compare vs Todoist first.
- `gap5-templates-clipping-capture-v2.md`: possible repeat of gap5, zero extra credit.
- `audit-pkm-types.md`: zero credit.
- `excalidraw-inventory-01.md`: docs only. License observed on mutable HEAD.
- `bear-inventory-02-notes.md`: docs only.
- `google-forms-inventory-02.md`: docs only. RTL source is dated 2010.
- `moodle-inventory-02-gradebook-scorm-lti.md`: GPL ideas only. Unexecuted.
- `gap7-pkm-accessibility-offline-performance.md`: not an audit or benchmark.
- `canvas-inventory-02-gradebook-periods.md`: AGPL ideas only.
- `notion-calendar-inventory-03.md`: docs only. License unknown.
- `forest-inventory-03.md`: docs only. Arabic UI unproven.
- `quarantine/citations-writing-inventory.md`: docs only. Mendeley terms failed. Scrivener community wiki. QUARANTINED, no credit, no reuse.
- `quarantine/things-inventory-03-task-workflow.md` QUARANTINED: docs only. Credit deltas only.
- `focusmate-inventory-04.md`: vendor claims, dated pricing.
- `quarantine/readwise-inventory-03.md` QUARANTINED: re-read, dedup vs earlier Readwise.
- `google-calendar-inventory-04.md`: docs only.
- `motion-inventory-02.md`: docs only. Terms limited-use.
- `sunsama-inventory-01-planning.md`: REPLACED by newer copy, no added credit.
- `habitica-inventory-g1.md`: GPL ideas only. Wiki evidence.
- `pomofocus-inventory-05.md`: limits unknown.
- `tldraw-inventory-02.md`: docs only. License is not embed permission.
- `google-calendar-api-inventory-05.md`: docs only.
- `google-keep-inventory-04.md`: docs only. Arabic OCR conclusion disregarded.
- `onboarding-inventory-01.md`: docs only. Khan terms blocked.
- `nagwa-inventory-06.md`: terms restrict automated access.
- `crowdin-inventory-l10n-01.md`: docs only. Feeds I18N entries.
- `quarantine/duolingo-gamification-inventory-g2.md` QUARANTINED: docs only. Generic XP excluded.
- `habitica-inventory-g1.md`: REPLACED, full URLs, GPL ideas only.
- `pomofocus-inventory-05.md`: REPLACED copy.
- `apple-notes-inventory-05.md`: docs only. Arabic OCR unverified.
- `quarantine/discourse-moderation-inventory-01.md`: docs only. Source conflicts noted. QUARANTINED, no credit, no reuse.
- `synthesis-planning-zero-credit.md`: zero credit.
- `google-keep-inventory-04.md`: REPLACED copy.
- `apple-notes-inventory-05.md`: REPLACED copy, adds language list URL.
- `nagwa-inventory-06.md`: REPLACED copy.
- `quarantine/citations-deep-dive-inventory.md`: docs only. Licensing unresolved. QUARANTINED, no credit, no reuse.
- `edraak-inventory-07.md`: terms URL unresolved.
- `todoist-inventory-04-admin-billing-security.md`: vendor claims, dated prices.
- `arabic-dictionaries-inventory-08.md`: automated access restricted, no scraping.
- `diacritics-keyboard-inventory-09.md`: Farasa license unknown, Mishkal GPL.
- Planning corrections: sunsama-01, motion-02, notion-calendar-03, google-calendar-04 and google-calendar-api-05 were replaced by corrected copies. No added credit.
- `quarantine/citations-deep-dive-inventory.md`: REPLACED copy. QUARANTINED, no credit, no reuse.
- `ticktick-inventory-05-admin-billing-security.md`: dated vendor claims.
- `weblate-inventory-l10n-02.md`: GPL ideas only, unpinned docs.
- `apple-notes-inventory-05.md`: REPLACED copy.
- `capture-i18n-inventory-06.md`: RTL script and TTS are not Arabic UI.
- `diacritics-keyboard-inventory-09.md`: REPLACED copy.
- `miro-inventory-03.md`: docs only.
- `figjam-inventory-04.md`: docs only.
- `zendesk-inventory-03-automation-routing-kb.md`: header claim ignored.
- `quarantine/synthesis-support-cross-product-zero-credit.md`: zero credit. QUARANTINED, no credit, no reuse.
- `quarantine/things-inventory-06-billing-security.md` QUARANTINED: tracking statements unresolved.
- `audit-originals-dedup-28.md`: zero credit.
- `synthesis-whiteboards-zero-credit.md`: zero credit.
- `zendesk-inventory-02-states-sla.md`: docs only.
- `zendesk-inventory-03-automation-routing-kb.md`: REPLACED copy.
- `quarantine/discourse-spam-abuse-inventory-05.md`: docs only. Arabic points are hypotheses. QUARANTINED, no credit, no reuse.
- `audit-vs-originals-34.md`: zero credit.
- `synthesis-whiteboards-zero-credit.md`: REPLACED copy, zero credit.
- 16-mobile-native-accessibility/01 now holds A11-001..006 (full template, from gap7).
- `icu-cldr-plurals-inventory-l10n-03.md`: official contracts, not executed. Arabic many/other uses n mod 100 (103 few, 111 many), not a 100-plus cutoff. MF2 is draft.
- `zendesk-inventory-06-views-csat.md`: docs only, Arabic survey labels unknown.
- `quarantine/support-lane-index-zero-credit.md`: zero credit. QUARANTINED, no credit, no reuse.
- `excalidraw-collab-inventory-06.md`: source-derived (MIT code read), master URLs not pins.

## Quarantine (access-compliance hold, 2026-11-29)

Files under `research/quarantine/` are held from credit and reuse because the source terms may restrict automated or systematic retrieval. Provenance is kept and nothing is deleted. Zendesk access check is pending and is not assumed to have passed.

- `coverage-map-tasks-v2-zero-credit.md`: zero credit.
- `figjam-plugin-api-inventory-07.md`: docs only, Arabic unknown.
- Excalidraw collab replaced by a 92 line copy, no extra credit.
- `audit-missing-mechanic-39.md`: zero credit.
- `research/cldr-arabic-numbers-dates-bidi-04.md`: CLDR Arabic numbers, dates, calendars, bidi (unexecuted, credited raw, Hijri needs explicit calendar identity)
- `research/access-ledger/`: four bro access ledgers, zero credit, not permission
- `research/local-discovery-sync-08.md`: LAN mDNS, BLE, Wi-Fi Direct discovery and sync (provisional, input for area 26)
- `research/encryption-local-first-E1.md`: encryption and local-first standards (provisional, input for area 27)
- `research/local-discovery-lifecycle-09.md`: mDNS and BLE/GATT lifecycle proposals (provisional)
- `research/sync-protocols-webdav-caldav-10.md`: WebDAV/CalDAV/CardDAV sync protocols (provisional)
- `research/encryption-blocks-11.md`: encryption building blocks (provisional, overlaps E1)
- `research/platform-secret-storage-12.md`: platform secret storage (provisional, input for areas 25 and 27)
- `research/synthesis-local-sync-zero-credit.md`: local sync synthesis, zero credit
- Things-isolated replacements swapped in over coverage-map-tasks, todoist-04, ticktick-05; new `audit-coverage-family-d-zero-credit.md`
- `research/account-linking-pkce-14.md`: account linking, PKCE, native OAuth (provisional)
- `research/android-platform-07.md`: Android platform features (provisional, input for area 25)
- `research/private-vaults-privacy-10-v3.md`: private vaults and privacy (provisional, input for area 27)
- `research/decomposition/`: bro decomposition batch 1 (five files, 831 raw, raw credit only, no distinct-feature credit)
- `research/sqlite-storage-guarantees-20.md`, `webauthn-passkeys-21.md`, `http-conditional-caching-22.md`: approved-research docs (raw credit only). Inputs for folders 12, 26, 27, 11.
