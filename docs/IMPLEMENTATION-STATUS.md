# Implementation status

Single tracker for turning the product spec (`docs/product-spec/`, branch `docs/product-spec-1`; PR #206 was closed unmerged) into running code. If you pick something up, claim it here in the same PR that starts the work.

Rules for every implementation PR:

- One big PR per bundle (or per coherent slice of a bundle). No tiny PRs, no branch sprawl, branch name `feat/<bundle-id>-<slice>`.
- Say in the PR description: what, why, spec ids covered, tests, how it was verified, honest gaps. Code carries accurate comments that explain intent and invariants, not restating the line.
- Tick spec boxes only for what was run and tested. A box that is not fully done is `[~]` with a note, never `[x]`.
- Schema, migration and dependency additions are allowed when the spec needs them. List each one in the PR description and in the "Schema, dependency and risk register" below. Migration numbers: take the next free number on main at merge time and rebase onto it.
- Economy mutation, sync and secret handling changes: say so at the top of the PR and document the invariant that is kept.
- Local checks before pushing: typecheck of the touched workspaces, eslint and prettier on changed files, vitest for the touched code. CI runs only what the change affects (docs/ci.md).
- Merge in pairs (ours plus bro's) when both are green and conflict-free on exact heads. Never deploy or publish.

Status values: `open`, `claimed by <who>`, `in PR #N`, `merged <sha>`.

## Spec entry claim: SCH-004 (implementer D, lh-impl-4, PR #1495)

## Claims from implementer H (lh-impl-8), 2026-12-03

- ANL-002 Analytics data retention window (folder 51, rule 1 and the rollup part of rule 2): claimed by implementer H (lh-impl-8), in a draft PR. Scope: the pure retention module `packages/core/src/analytics-retention.ts` (window cutoffs, monthly rollup, plan with counts) and its unit tests. Not in scope and still open: the retention picker UI, the cleanup action, the settings store entry, and wiring into the metrics module. The entry's Baseline stays `not built` until those land.

- SCH-004 Interval fuzz (spec 10, file 02-scheduling-comparison): claimed by implementer D (lh-impl-4) in PR #1495, branch feat/sch-004-interval-fuzz. Status `[~]`: seeded jitter rules are pure and tested; the scheduler does not call them yet and the window bands are unconfirmed. SCH-004.2 (two-device replay) is not done.

## Claims from implementer G (lh-impl-7), 2026-12-03, checklist

- DBS-015.2 (folder 03, checklist with progress): claimed by implementer G (lh-impl-7), in this PR. Scope: the pure rules for a `{ id, text, done }` checklist value, progress as done over total (the rollup source), add, toggle, reorder by index, and EN/AR progress text, in `packages/core/src/databases/checklist-value.ts`, with tests. DBS-015.1 (checkbox) is already in code and is not changed. The property type, the grid, the cell editor, the rollup wiring and the progress bar stay open.

## Claims from implementer G (lh-impl-7), 2026-12-03, formula result types

- DBS-063.1 claimed by implementer G (lh-impl-7): type to display config mapping and number format rules, core rules only (`packages/core/src/databases/formula/result-display.ts`). Status: in PR (draft). UI, formula editor wiring and cell rendering not in scope.
- DBS-063.2 claimed by implementer G (lh-impl-7): mixed-type warning across if and ifs branches, core rules only. Status: in PR (draft).

## Bundles

Each bundle is roughly a tenth of the spec by feature count and groups folders that share code. Folder `23-brainstorm-original-ideas` is ideas only and is never implemented as written. Folders 28 to 30 (bro's lane, in review) join bundle 10 when merged into the spec.

| #   | Bundle                                           | Spec folders                     | Depends on             | Owner            | Status                                                                                                                                                                                                                      |
| --- | ------------------------------------------------ | -------------------------------- | ---------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Block model and editor core                      | 02                               | none                   | Integrator       | 1a merged (#225), 1b storage next                                                                                                                                                                                           |
| 2   | Pages, workspace, linking and knowledge          | 04, 05                           | 1 (slice 1)            | bro              | 2a (#235), persistence and Markdown workspace (#242), windowed navigation (#245) merged                                                                                                                                     |
| 3   | Databases and views                              | 03                               | 1 (slice 1), 2 (pages) | bro              | typed contracts (#244), collections (#248), view settings (#251), CSV (#256), bulk (#261), calendar (#265), timeline (#268), JSON and Trello import (#267), charts (#269), import undo (#272), list and table (#280) merged |
| 4   | Design marketplace and page designer             | 06, 07                           | 1 for page designer    | Agent (bundle 4) | theme slice 1 (#224), glass cards (#271), glass part 2 (#285) merged                                                                                                                                                        |
| 5   | Ambient focus and settings, i18n                 | 08, 13                           | none                   | Agent (bundle 5) | 5a to 5l merged (#229, #234, #237, #238, #240, #243, #247, #250, #252, #254, #257, #259)                                                                                                                                    |
| 6   | Collaboration, history and sync                  | 09, 12, 26                       | 1, 2                   | open             | open                                                                                                                                                                                                                        |
| 7   | Permissions, security and private vault          | 11, 27                           | 2                      | open             | open                                                                                                                                                                                                                        |
| 8   | Learning integration, capture, reading, planning | 10, 17, 18, 19                   | 1, 2                   | open             | open                                                                                                                                                                                                                        |
| 9   | Forms, sites, automations, plans, export         | 14, 15                           | 1, 2, 3                | Ag               | 9a (#228), 9b forms 1 to 5 (#249, #253, #255, #264, #266), 9f plan lifecycle (#239), 9g workspace admin (#246) merged                                                                                                       |
| 10  | Platform, courses, social, observability, Arabic | 16, 20, 21, 22, 24, 25, 28 to 30 | varies                 | bro              | 10a (#226) merged; hardening and fixes in the section below                                                                                                                                                                 |

Bro (and extra agents) can take any `open` bundle. Start with the ones that have no dependency (5, 4 token and theme half, 10 slices that touch existing code) while bundle 1 slice 1 lands.

## Slices

A bundle ships as several big PRs. Each slice lists the spec ids it closes.

### Bundle 1. Block model and editor core (02)

| Slice | Content                                                                                                                                                                                              | Spec ids                                          | Status                 |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------- |
| 1a    | Pure block core in `packages/core/src/blocks`: ids, fractional order, type registry with typed props, rich text runs, tree operations and integrity check, nesting rules, markdown mapping both ways | BLK-001.2, 002, 003, 004, 005, 006, 009, 020, 021 | merged (#225, a57b6c6) |
| 1b    | Storage: `blocks` table, migration, repository (tree read, insert, move, update, soft delete, restore), sync set, existing-note migration                                                            | BLK-001.1, 001.3, 001.4, 007, 008, 010            | open                   |
| 1c    | Editor UI: block renderer and editing mechanics, slash menu, drag handles, selection, autoformat, undo                                                                                               | BLK-02x to 06x, editor folders 03 to 07           | open                   |
| 1d    | Block types: callout, toggle, quote, code, table, media, learning blocks (bullet to card)                                                                                                            | folder 02 files 04, 09, 14 to 16, 29 to 31        | open                   |

### Bundle 9. Forms, sites, automations, plans, export (14, 15)

| Slice | Content                                                                                                                                                                                                                                                                                      | Spec ids                                                                    | Status        |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------- |
| 9a    | Notes transfer: workspace/note export as Markdown bundle, CSV and verified zip archive with manifest; Markdown/Obsidian folder, CSV and archive import with dry-run report, fingerprint confirm, saved mappings, repeat-import identity and rollback; file names that keep the user's script | XAR-001, 002, 004, 005; IPT-001, 002, 003, 004 (each `[~]`, gaps in the PR) | merged (#228) |
| 9b    | Forms: schema, renderer, submissions                                                                                                                                                                                                                                                         | folder 14 forms files                                                       | open          |
| 9c    | Sites and publishing                                                                                                                                                                                                                                                                         | folder 14 sites files                                                       | open          |
| 9d    | Automations and plans/admin surface                                                                                                                                                                                                                                                          | folders 14, 15 remaining                                                    | open          |

### Bundle 5. Ambient focus and settings, i18n (08, 13)

| Slice | Content                                                                                                                                                                                                                  | Spec ids                                                                               | Status        |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------- |
| 5a    | Core foundation in `packages/core`: seeded PRNG, 23 deterministic sound generators, mixer model with headroom accounting, tonal safety caps, mixer presets, scene schema, settings registry, en + ar catalogs and search | AMB-001.1, 020 (model), 100, 101, 103, 105; SET-001 to 005; ARB-001; I18N-001; LAN-002 | merged (#229) |
| 5b    | Web audio wiring: mixer channels on the shared audio-graph engine (gain nodes, limiter, ramps, ducking), mixer UI replacing `SoundscapeBar`                                                                              | AMB-020 (UI), 021, 022, 106                                                            | merged (#234) |
| 5c    | Scene screen and background layer renderers (color, gradient, mesh, image), scenes table migration, overlays, scene switching and presets                                                                                | AMB-001, 002, 010 to 013, folder 08 files 12 and 46                                    | open          |
| 5d    | Settings app split (sections and routing), locale negotiation, RTL direction, number and date formatting in the app                                                                                                      | SET-006, 007; I18N-002 to 009; LAN-001, 003 to 007; folder 13 files 01, 04, 09, 11     | open          |
| 5e    | Focus session and listening stats, sound packs and online scenes, playback and mixer settings UI                                                                                                                         | AMB-102, 104; folder 13 files 46 and 81                                                | open          |

### Bundles 2 to 10

Slices are cut by the claiming owner when the bundle starts, and added here in the claiming PR. Suggested first slices, grounded in what the repo already has (see `docs/product-spec/01-existing-baseline.md`):

| Bundle | Suggested first slice                                                                                                                        |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 2      | Page tree, favorites, trash, icons and covers for notes; backlink hover preview and unlinked mentions (extends `packages/core/src/notes.ts`) |
| 3      | Collection data model with typed properties, table and board views over generic collections                                                  |
| 4      | Theme data format, user-created palette and token editor on top of `--hub-*` variables, import and export                                    |
| 5      | Background layer, sound mixer with per-channel volume on the existing audio engine; settings sections                                        |
| 6      | Page history and snapshots; comment model                                                                                                    |
| 7      | Permission model for pages; vault key handling audit before any change                                                                       |
| 8      | Daily notes with templates, capture inbox, reading annotations wired to cards                                                                |
| 9      | Markdown, Obsidian and CSV import and export of notes                                                                                        |
| 10     | Accessibility and RTL pass on shared components; Arabic exam features that touch existing code                                               |

## Schema, dependency and risk register

Fill one line per item in the PR that adds it, or ask the integrator to add it when the PR merges.

| Item                                                                                                     | Kind (schema, migration, dependency, economy, sync, secret) | PR   | Decision and reason                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Migration `040-notes-import` (`import_jobs`, `import_mappings`, `imported_objects`; +3 sync skip tables) | schema, migration, sync                                     | #228 | Import jobs must survive restarts but must never sync: a dry-run payload is device-local until confirmed (IPT-001/004). No new npm dependencies (zip via the already-present `fflate`). |
| Migration `041-designs` (`designs` table; `designs` natural key in `computeRecordNaturalKey`)            | schema, migration, sync                                     | #224 | Designs are user content and sync by a stable document slug (`design_id`), which never changes after creation. Renumbered from 040 by merge order.                                      |
| Migration `042-plans-usage`                                                                              | schema, migration                                           | #232 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `043-plan-lifecycle`                                                                           | schema, migration                                           | #239 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `044-pages-workspaces`                                                                         | schema, migration                                           | #242 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `045-scenes`                                                                                   | schema, migration                                           | #237 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `046-focus-sessions`                                                                           | schema, migration                                           | #243 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `047-databases`                                                                                | schema, migration                                           | #248 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `048-workspace-admin`                                                                          | schema, migration                                           | #246 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `049-forms`                                                                                    | schema, migration                                           | #249 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `050-forms-owner-tools`                                                                        | schema, migration                                           | #253 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `051-forms-upload-blobs`                                                                       | schema, migration                                           | #255 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `052-session-notes`                                                                            | schema, migration                                           | #257 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `053-session-history`                                                                          | schema, migration                                           | #259 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `054-habit-plans`                                                                              | schema, migration                                           | #263 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |
| Migration `055-database-import-audit`                                                                    | schema, migration                                           | #267 | Merged; see the PR description for the invariant and sync decision.                                                                                                                     |

Next free migration number on main: 064 (060 page history, 061 link fragments, 062 note system, 063 vault files and canvases). Numbers follow merge order; check main before merging. For the spec implementation wave, lanes L1 to L11 reserve blocks of six from 064 (see "Implementation lanes"); gaps are fine, the index only has to stay strictly increasing.

## Merged since the last tracker update

Squash merges on main, oldest first, all with green CI on the exact head.

- Habits: schedules, streaks and repair core (#262), plans, entries and insights card (#263), migration 054.
- Focus: breathing and grounding (#252), lifecycle (#250), interruptions (#254), session notes (#257), history (#259).
- Forms: see bundle 9 above.
- Databases: see bundle 3 above. Core import cycles fixed in #276; empty typed cells (#258).
- Fixes from the bro lane: ideas incubator (#273), insights (#278), focus lock (#279), agenda ranking (#281), journal writes (#283), notifications (#284), quotes (#286), physio logs (#287).
- Guards: `architecture.test.ts` now always runs when core changes (#277); `design-laws.test.ts` passes again (#282). Native `window.confirm` is replaced by `useConfirm()` in `apps/web/src/components/ui/use-confirm.tsx`; new code must use it.
- Learning integration and editor: daily notes, template and highlight link (#289, 8a), blocks (#290, 1b, migration 056), i18n and numerals (#291, 5d1), capture inbox (#292, 8b, migration 057). Also removed accidental `node_modules` entries from git and ignored them.
- Annotation review (8c, no migration): highlights list with filters and counts, bulk keep/discard with undo, card draft list, Markdown/CSV/citation export and Arabic-normalized search, at `/reading/highlights` (ANN-005, ANN-009, ANN-011). Cards from drafts (CLP-012, no migration): pick a deck, write fronts, create linked basic cards, at most 50 per action. Gaps: author/page/color are not stored, "delete" is a reversible discard.
- Exam coverage pace (PLN-121, no migration): remaining lesson minutes over the study days left before the nearest exam, rest day skipped, deficit as minutes and percent, estimated lessons counted. `GET /api/study-plan` returns `paces`; shown on /planner. Gap: the previous pace is not stored, so movement only shows when a caller passes it.
- Daily study target (PLN-130, no migration): today's lesson minutes from the weekly template plus review minutes (0.5 min per due card, an assumption), capped at the day's capacity, with rest and review-over-capacity states. `GET /api/study-plan` returns `todayTarget`; shown on /planner. Recomputed on every read, nothing stored. Gaps: no progress ring fill from tracked time yet (needs PLN-113), English text only.
- Test hygiene: journal history fixtures isolated from reminders (#260).
- Notes system (Obsidian parity, lanes A to E and bundle B): history and restore (#318, migration 060), links with Page#Heading, Page#^ID and embeds, link graph, unlinked mentions, rename refactor (#319, migration 061; heading order fix #325), live-preview editor with outline, tabs and split pane (#324), tags, typed properties, templates and periodic notes (#326, migration 062), vault zip, attachments and JSON Canvas (#322, migration 063), command registry, quick switcher and remappable hotkeys (#323), tag rename and merge, saved searches (#327), Notion import (#316), accessibility pass (#315), locale direction init (#317).

## Claims from implementer G (lh-impl-7), 2026-12-03, batch 2

- DBS-016 (folder 03, URL and email property values): claimed by implementer G (lh-impl-7), in this PR. Scope: the pure link rules for DBS-016.1 (URL) and DBS-016.2 (Email) in `packages/core/src/databases/link-values.ts`, with tests and EN/AR warning messages. Phone (DBS-016.3), the property type in `PROPERTY_TYPES`, the cell editor, the grid and the chip UI are not in this PR and stay open.

## Implementation lanes

One big PR per lane, disjoint code areas, separate commits per problem. Migration blocks are reservations of six; a lane renumbers at merge if the list order on main requires it. New i18n keys go in the lane's own file under `packages/core/src/i18n/catalogs/lanes/` (English and Arabic in the same file), never in en.ts or ar.ts, so lanes do not conflict on the catalog or its count.

| Lane | Spec folders                           | Area                                                                     | Migrations |
| ---- | -------------------------------------- | ------------------------------------------------------------------------ | ---------- |
| L1   | 02, 03                                 | editor and databases follow-ups                                          | 064 to 069 |
| L2   | 04, 05                                 | pages, workspace search, canvas, graph                                   | 070 to 075 |
| L3   | 06, 07, 08, 13                         | page designer, marketplace, ambient focus, settings                      | 076 to 081 |
| L4   | 09, 12, 26                             | collaboration, history, sync, local sync (owns the sync engine files)    | 082 to 087 |
| L5   | 11, 27                                 | permissions, security, private vault                                     | 088 to 093 |
| L6   | 10, 17, 18, 19                         | learning integration, capture, reading, planning                         | 094 to 099 |
| L7   | 14, 15                                 | forms, sites, automations, plans, export                                 | 100 to 105 |
| L8   | 16, 22, 24, 25                         | platform, mobile, accessibility, Arabic exams, observability             | 106 to 111 |
| L9   | 20, 21                                 | courses and social                                                       | 112 to 117 |
| L10  | 28 to 31, 47 / 32 to 38 / 39 to 46, 48 | learning-science folders, three PRs, after their writers mark them final | 118 to 135 |
| L11  | 49                                     | visual template builder                                                  | 136 to 141 |

Slice claimed in this tracker: VTB-360, links that leave a template (spec 49, folder 03; L11). Status: in PR #1482 (draft), on feat/vtb-360-link-rules.

Shared hotspots (migrations index, sync SKIP_TABLES and cloud-sync strip list, handlers registry, AppShell nav, PageWorkspace, command catalog) are edited only at the tail, and merged in migration order.

## Remaining-features snapshot (2026-11-30, 11:05 Cairo, main 887c8a79; work paused, drain only)

Sources: merged and open PRs on this repo, their CI check runs at the exact head, and the spec on `docs/product-spec-1` (12671548).

Coverage limit of this tracker. The spec is about 121,700 checkboxes and only 1,230 are ticked (1,283 on main). Those boxes are ticked by hand when a PR merges, they differ in size from entry to entry, and many entries are not features. The ratio is not a completion measure and this file does not report one. Feature state is read from the PR rows below, folder by folder only where a lane has a PR.

Evidence levels, kept apart:

- **Merged**: squash on main, CI green at the exact head.
- **UI spec ran**: a Playwright spec added or changed in that PR passed in the PR's own CI run. Only #355 (studios-cognitive-load-banner, studios-rtl-layout, studios-session-notes; run 141654550313), #361 (backup-inspection; 141664226552), #362 (world-coins; 141653871750) and #371 (accessibility-controls, studios-data-states; 141706178107) did this. The other 25 merged PRs passed the existing 4-shard Playwright smoke suite, which does not exercise their new screens.
- **Manual visual, phone-viewport, RTL or screen-reader evidence**: not recorded in the repo for any merged slice. One narrow report exists: bro reported inspecting four RTL screenshots for #371 (studio screens only; not committed, not phone-viewport, not screen-reader). That is not complete UX verification. Lane screenshots for open PRs are claims by the lanes.

1. Merged this wave: 30 PRs, each a single merge on exact-head green (#331 #336 #339 #343 #344 #345 #346 #347 #349 #352 #353 #354 #355 #357 #359 #361 #362 #366 #368 #371 #373 #374 #375 #376 #380 #381 #383 #388 #389 #390). #383 and #390 are CI-only. Main's own CI on several of these merges was cancelled by the next push; the run on 887c8a79 (after #376) completed green.
2. Open: 20 PRs, none new (paused by the owner on 2026-11-30 at 10:40 Cairo: drain existing PRs, open no new ones until told). Slices of larger lanes (each lane has more slices to come):
   - L5 (spec 11, 27): #358 #363 #377 #378, secrets UI, held for review, heads refreshed 10:17, CI pending.
   - L7 (14, 15): #386 #387, automation executors and bundles, migrations 105 to 108.
   - L9 (20, 21): #351 #384 #385. HELD, not merged and not declined: these add social, enrolment and grade/mark routes that read and write by a client-supplied alias or learner id, and this build has no verified identity (the access declarations are not enforced). #351 adds 5 such routes (buddies, guild-invites, guild-roles, shared-decks, tutors), #384 21 and #385 about 9 more on learner results, grades and marks. They stay unmerged until a trustworthy identity and isolation layer exists.
   - L3 (06, 07, 08, 13): #376 and #382.
   - L8 (16, 22, 24, 25): #393 static a11y rules and RTL ratchet.
   - L11 (49, 13): #394 starters and widgets.
3. Owners' explicit gaps on open PRs:
   - L3 #382: page-lock control is mounted in PageWorkspace; block-lock helpers and menu are not wired to block PATCH or the canvas, and block-canvas key handling, selection and cross-page copy depend on bro #350. Slice 150 is incomplete. Workspace EN/AR localization and a full-workspace browser run are still to do. Visual evidence so far is an isolated harness only.
   - L9 #385: publish-language guard is now wired through the curriculum/enrolments publish action with refusal and a lifecycle Publish UI; scoped tests pass and L9 inspected separate component-state captures (reported, not committed). Live-app UX verification is still open. LMS-185 in progress. #351 and #384 have no gap reported.
   - L11 #394: browser, phone-viewport, EN/AR and light/dark checks open (no spec yet; see CI artifact path below).
   - L8 #393: Arabic and RTL copy for idle dialog and counter card added; per-file physical-direction ratchet will fail new files that use physical classes until they use logical ones.
   - L5 #358 #363 #377 #378: full typecheck and Playwright were still for CI at the refresh; no manual evidence reported.
   - L7 #386 #387: no gap reported.
   - L6 (no open PR; owner-reported remaining gaps): 17/70 import-result undo, 17/25 inbox rules, 18/70 idle handling (overlaps L8), reading chunks 75/61, annotation versions 51, ink server persistence and sync (ink is localStorage only today), saved-search sync (saved searches are localStorage only), 19/04 study sessions (daily targets already exist on main, PLN-130). Draft #402 (feat/l6-learning-capture-5, b14972c8) adds planner close-out and catch-up cards and is not counted as done: device-only storage, missed days counted only when opened, UTC-bucket focus minutes vs learner-day boundaries, advice-only catch-up, no per-block actions or journal entry, no visual evidence.
   - L2, L1, L10 (other than #342, #371): unknown, no current report.
4. Blocked: L2 spec 04 and 05, #360 and stacked #370. Production build aborts with a Turbopack panic (dash_map_multi.rs:138); probes l2-a and l2-b panic too. Bro #350 (provisional timeout bump, root cause unproven) and #342 wait for his STABLE; both also fail the hour-8 analytics unit test fixed in #399.
5. Lanes with merged work and no open PR right now: L6 (10, 17, 18, 19) merged #349, #353, #381 and #388; #340 was closed as superseded. L6 confirms no unmerged work was lost: feat/l6-learning-capture-4 was squash-merged in #388, and the lane has started 19/04 on feat/l6-learning-capture-5 (no PR yet). L4 (09, 12, 26) merged #361. L8 merged #368 #380 #389. L10 merged #371, with bro #342 open.
6. Not yet seen in any PR from this wave: L1 (02, 03) follow-ups and L2 beyond #360 and #370. Folders 28 to 48 other than what #342 and #371 touch have no merged or open PR from this wave. Remaining slices inside folders that do have PRs (for example 06, 07, 13, 22, 24) are not enumerated here because no per-slice list exists yet.

## Spec entry claim: VRS-005

A separate section, not a row in the VRS-006 claims table, so the two PRs do not edit the same lines.

| Entry   | Slice                                                                                                                                                           | Status                           |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| VRS-005 | Conflict history rules (`packages/core/src/history/conflict.ts`): 14 day keep, list, restore either side, count, purge; sync write, notice and screen not wired | claimed by Hyv (impl-3), this PR |

## Claim: RFG-101 (implementer F, lh-impl-6), 2026-12-03

- RFG-101 (folder 55, the retrieval forgetting page): claimed by implementer F (lh-impl-6), in this PR. Scope: rule 4, a failed deck list is shown with a retry instead of being swallowed (the copy is in the new `rfg-retrieval-page` lane, EN and AR). Rules 1 to 3 and the audit error path already ship on main. The plan action in the baseline is not in this PR.

## Claim: TRW-102 (implementer F, lh-impl-6), 2026-12-03

- TRW-102 (folder 64, the windowed task list): claimed by implementer F (lh-impl-6), in this PR. Scope: the scroll container takes keyboard focus (rule 4). Rules 1 to 3 and the list and position semantics already ship on main and are covered by `apps/web/tests/windowed-list-a11y.test.ts`; the entry's baseline is stale on those. Focus survival on unmount (rule 5) is not in this PR.

## Spec progress

Spec boxes are ticked in the spec branch (`docs/product-spec-1`) when an implementation PR for them merges. See the 2026-11-30 snapshot above for what the counts do not measure. Counts of ticked boxes per folder are regenerated in `docs/product-spec/99-traceability.md`.

## Claims (spec 33, implementer E)

- JRA-803 (33 journal, acceptance 3 only: the coach manual's "stored as the reflection" text matches where the text is stored): claimed by implementer E, branch `feat/jra-803-weekly-destination`. Items 1 and 2 of JRA-803 are already on main (`?tab=` view selection in `apps/web/app/journal/page.tsx`, agenda href `/journal?tab=daily&focus=smallWins` in `packages/core/src/agenda.ts`).

## Spec entry claim: DBS-061

- DBS-061.2 (spec 03.06, number functions): claimed by Hyv (impl-2), this PR, branch `feat/dbs-061-number-functions`. FN-025 roundEven, FN-028 trunc, FN-034 mod, FN-037 log, FN-038 clamp, FN-039 sign and FN-040 percent in the core formula library with golden tests. The other function groups (DBS-061.1, .3, .4, .5) are outside this PR.

## Spec entry claim: DBS-192 (implementer B, lh-impl-2)

- DBS-192 (spec 03, property type conversion matrix): claimed by implementer B (lh-impl-2) in PR #1483, branch `feat/dbs-192-convert-core`. Core rules and pair tests first; route, type picker, confirm dialog and result notice are the next slice.

## Spec entry claim: VRS-006 (implementer C, lh-impl-3, PR #1479)

- VRS-006 Undo and redo for annotation edits (spec 18, file 51-annotation-versions): claimed by implementer C (lh-impl-3), PR #1479. Slice: undo stack rules and snapshot size in `packages/core/src/history/undo.ts`, undo only (no redo). #1368 is merged and InkPad.tsx already has its own stroke undo on main; wiring the rule layer into InkPad is not in this PR.

## Claims from implementer H (lh-impl-8), 2026-12-03, second claim

- CAL-027 Week numbering display (folder 25, rule 1 and rule 3, the week-start part): claimed by implementer H (lh-impl-8), in a draft PR. Scope: the pure week-number module `packages/core/src/calendar-week-numbers.ts` (ISO and week-start numbering) and its unit tests. Not in scope and still open: the week-number toggle in month and week views, the rendering with FMT-001 digits, and the Arabic digit check. Baseline stays `not built` until the toggle lands.

## Claims from implementer K (lh-impl-11), 2026-12-03

- IMI-101 and IMI-102 (folder 48, implementation intentions as built): claimed by implementer K (lh-impl-11), in the draft PR for `feat/imi-101-102-acceptance`. Scope: acceptance tests in `packages/core/tests/spec-48-ii-acceptance.test.ts` and the boxes that pass. No change to the engine. Status: `in PR #1585` (draft).

## Claims from implementer H (lh-impl-8), 2026-12-03

- HDF-001 (folder 14, spec 84, hidden fields from the link): claimed by implementer H (lh-impl-8), in the draft PR on branch `feat/hdf-001-hidden-fields`. Scope: core module `packages/core/src/forms/hidden-fields.ts` (declare, capture, split) and its tests. Acceptance: two boxes ticked, "Capped, no steering" marked partial. Not in this PR: the public submit wiring, the settings editor, HDF-002 and HDF-003, and any Arabic or RTL text.

## Claim: TRW-103 (implementer F, lh-impl-6), 2026-12-03

- TRW-103 (folder 64, the bulk-action bar announces its count): claimed by implementer F (lh-impl-6), in this PR. Scope: the count change is announced once through the shared polite announcer; the bar stays unmounted at zero. Spec boxes are not ticked here: the test and the Playwright case run in CI only and have not run.

## Claims from implementer F (lh-impl-6), 2026-12-03

- OLG-001 (folder 70, wikilink syntax as built): claimed by implementer F (lh-impl-6), in this PR. Scope: edge-case tests for rules 1 to 7 in `packages/core/tests/obsidian-link-syntax.test.ts`, plus the four acceptance boxes that pass. No change to parse or write code. The title-with-`#` escaping gap stays open as stated in the entry.

## Spec entry claim: VRS-007 (implementer C, lh-impl-3, PR #1480)

- VRS-007 (folder 18, history size cap, rule layer): claimed by implementer C (lh-impl-3), in this PR. Scope: `packages/core/src/history/limits.ts` and `packages/core/tests/limits.test.ts`. The rule plans which lines to remove; nothing is deleted by this code. The storage delete, the notice, the export step, the stats screen and the setting are not in this PR. VRS-001 is not on main, so this layer stands alone.

## Claims from implementer (lh-impl-13), 2026-12-03

- JRA-302 (folder 33, which seven days make a week): claimed by implementer (lh-impl-13), in this PR. Scope: `resolveWeekStart` and `mondayOf` in `packages/core/src/journal/week-start.ts`, used by the weekly route (malformed `weekStart` returns 400, a non-Monday is snapped to its Monday and the response says so with `requestedWeekStart` and `snapped`) and the journal page. This also removes a double application of the timezone offset in both copies of `mondayOf`, which moved a west-of-UTC user's Monday back to Sunday. Spec boxes 1 and 2 are `[~]` (core rule tested, route not run); box 3 (PLN-151 setting) stays open.

## Claims from implementer K (lh-impl-11), 2026-12-03

- MTC-501 (folder 46, the Socratic ladder, Arabic gap): claimed by implementer K (lh-impl-11), in this PR. Scope: Arabic help-request words in `isHintRequestText`, grapheme-safe length and first character at rung 2, and grapheme-safe cloze at rung 3, with tests in `packages/core/tests/socratic-ladder.test.ts`. No route or page change. The AI-reply leak check (MTC-504 rule 7) stays open.

## Claims from implementer I (lh-impl-9), 2026-12-03

- ARE-018 (folder 24, profile duplication and templates from attempts), first slice: claimed by implementer I (lh-impl-9), in PR #1599 (draft, branch `feat/are-018-profile-duplicate`). Scope: the pure rules in `packages/core/src/exam-profiles/duplicate.ts` (independent "copy of" draft in both languages, 120 character name limit, draft from a stored attempt config that must pass validation) with tests in `packages/core/tests/exam-profile-duplicate.test.ts`. The duplicate and from-attempt routes, the row actions and the attempt-detail button are not in this slice and stay open. Status: in PR #1599 (draft), not merged.

## Claims from implementer G (lh-impl-7), 2026-12-03

- DBS-071 (folder 03, database locking and permissions): claimed by implementer G (lh-impl-7), in this PR. Scope: the pure structure-lock rules for sub-feature DBS-071.1 (structure lock) and DBS-071.2 (full lock) in `packages/core/src/databases/structure-lock.ts`, with tests and EN/AR refusal messages. Write paths (UI, import, API, plugins), persistence of the lock on a database, and the screen with its loading, empty and error states are not part of this slice. No spec box is ticked in this PR.

## Claims from implementer J (lh-impl-10), 2026-12-03

- LSI-203 (folder 38, strength bands and direction): claimed by implementer J (lh-impl-10), in this PR. Scope: `directionOf` exported and used by `computeLearningInsights`; boundary tests in `packages/core/tests/learning-insights.test.ts`; LSI-201 guard tests (unequal lengths, zero kept, zero variance). Three LSI-203 acceptance boxes ticked. No UI change.
- APT-302 (folder 39, repeated entity pairs): claimed by implementer J (lh-impl-10), in this PR. Scope: the attempt schema rejects a repeated `baseEntityId` in `entityMappings` (`structureMappingAttemptSchema`), with tests in `packages/core/tests/structure-mapping-engine.test.ts`. The scorer already de-duplicates; the APT-302 block tests it. Both the server route and the MCP tool already import this schema from core, so the rule reaches both.

## Claims from implementer (lh-impl-13), 2026-12-03

- JRA-302 (folder 33, which seven days make a week): claimed by implementer (lh-impl-13), in this PR. Scope: `resolveWeekStart` and `mondayOf` in `packages/core/src/journal/week-start.ts`, used by the weekly route (malformed `weekStart` returns 400, a non-Monday is snapped to its Monday and the response says so with `requestedWeekStart` and `snapped`) and the journal page. This also removes a double application of the timezone offset in both copies of `mondayOf`, which moved a west-of-UTC user's Monday back to Sunday. Spec boxes 1 and 2 are `[~]` (core rule tested, route not run); box 3 (PLN-151 setting) stays open.

## Claims from implementer L (lh-impl-12), 2026-12-03

- LSA-202 (folder 74, session registry as built): claimed by implementer L (lh-impl-12), in this PR. Scope: a timer module `packages/core/src/local-sync/stale-sweep.ts` that runs `sweepStale` on a fixed interval, with tests in `packages/core/tests/local-sync-stale-sweep.test.ts`, and the baseline line updated. Not in scope: starting the timer in the server or any UI; that is a later slice.

## Spec entry claim: SCH-003 (implementer D, lh-impl-4, PR #1492)

- SCH-003 Desired retention setting per deck (spec 10, file 02-scheduling-comparison): claimed by implementer D (lh-impl-4), PR #1492, branch feat/sch-003-deck-retention-setting. Status `[~]`: the range, default and validation rules are pure and tested, and an invalid stored deck value is reported (`invalidDeckValue`) instead of silently falling back; the deck route, settings form and EN/AR screen are not done. SCH-003.2 (workload preview) and SCH-003.3 (planner) are untouched.

## Spec entry claim: LWD-001, LWD-002, LWD-003 (big lane, lh-big-7, draft PR #1646)

- LWD-001 to LWD-003 (spec 10.84, lighter and rest days by weekday): claimed by the big-lane worker (lh-big-7), draft PR #1646, branch feat/lwd-001-weekly-pattern. Status `[~]`: the pure rules (seven weekday marks, lighter cap as half rounded up with a floor of one, rest as a zero target that reads as met and lifts the hard review limit, no-limit decks show no number, all-rest refused, two-week preview that moves no card) are in `packages/core/src/decks/weekly-pattern.ts` and their core tests pass. Also in the PR, unverified locally: migration 547 (`weekly_pattern` column), the per-deck repo, the GET/PUT/preview route with an EN/AR editor mounted in the deck options sheet, and their tests. Not done: the review queue does not apply the day's limit yet (one call site, held because an open PR changes that file), the LWD-003 forecast in readiness is not wired, the workspace default (LWD-001 rule 3) and the rest-day mark on study home are not built. Spec boxes are left unticked until the PR merges, per the spec-progress rule above.

## Spec entry claim: ARE-019 and the from-attempt half of ARE-018 (big lane, lh-impl-9)

- ARE-019 (folder 24, file 02, exam profile deletion and archive rules): claimed by the big lane (lh-impl-9), draft PR on branch `feat/are-019-profile-lifecycle`. Built: the reference counts and the guarded hard delete (only when nothing references the profile; otherwise 409 with the counts and the screen offers Archive), archive and restore with the archived list, and the confirm copy. Not built: rule 4's history entry for a hard delete (no history writer exists in the repo yet), and shares (no sharing model exists in the repo, so no share references are counted).
- ARE-018 from-attempt half (rule 2 and rule 3): claimed in the same PR. Built: a profile made from a past sitting, reading the sitting's stored snapshot, unshared, with a From-attempt name in both languages. The duplicate half of ARE-018 is not in this PR; it belongs to the open PR for that entry (#1599).
- Spec boxes stay unticked until the handler and UI tests run in CI.

## Spec entry claim: VTB-435 and VTB-440 (lane 5, lh-big-5, draft PR)

- VTB-435 (recipient levels, view, install, remix; spec 49, file 04-publishing-and-distribution) and VTB-440 (install, licence and remove, same file): claimed by the lane 5 worker (lh-big-5), branch feat/vtb-recipient-install, draft PR. Built: level rules, leveled `lh3.` invite tokens, licence line, install rules, install sheet with idle, saving, error and duplicate states in EN and AR, and the install route refusing view-only, bad levels, bad licences and duplicates. Not built: the removal sheet (VTB-440.4) and the licence picker on releases.

## Spec entry claim: AXS-101..104 (big lane, planner keyboard route, draft PR)

- AXS-104 rule 4 (planner day column and tray as real controls) and AXS-102 rules 6 and 7 (tab order asserted, Shift+Tab reverse pass): claimed by the big-lane worker (lh-big-6b), branch feat/axs-planner-keyboard, draft PR. Status `[~]`: the day column is a labelled group with a real "Schedule here" button, the tray chips are real buttons, and the keyboard test gains an order check and a reverse pass. Not run in a browser; the RTL run (AXS-101 rule 9) and the AXS-103 anchor rule (rule 2) are untouched.
- KNW-122 (folder 05, embed cycles and depth, core slice): claimed by implementer M (lh-impl-M), in this PR. Scope: `packages/core/src/embeds/cycle.ts` (per-path cycle detection by page and anchor, depth cap of 3, 50 render budget, diagnostics) and `packages/core/tests/embeds-cycle.test.ts`. The cycle and depth notice blocks in the UI stay open; the entry is `[~]` until a renderer uses this.

## Claim: unit C6, platform server (lane A, PR #1784), 2026-12-03

- Unit C6 (the 21 modules under `packages/core/src/platform-server*` and `platform-policy*`, from the wiring split in issue #1721): claimed by lane A of unit C6, in PR #1784 on `feat/unit-c6`. Scope: the surfaces the unit's done row names. `/inbox/digest` shows the weekly digest plan (window, the week's numbers, the push body, subscribers reached and skipped with the reason, the retry schedule) and can run it or resume due retries; `/notifications` lists every webhook attempt with its verdict and the digest decisions from the notification log; `/diagnostics` shows the bind and its warning, the area split, the composition check on `apps/server/src/routes.ts`, host parity and the managed policy, and links to `/diagnostics/platform-server`. Backing routes: `/api/platform/digest` (GET and POST), `/api/platform/deliveries`, `/api/platform/server-surface`. New core module `platform-server/delivery-run.ts` composes the plan; the delivery ledger lives at `data/platform-deliveries.json` and never stores a webhook URL. `npm run check:callers` reports none of the unit's modules (372 with no reader surface, baseline 393, 21 reachable, new 0). Tests: `packages/core/tests/platform-server-unit-c6.test.ts`, 16 tests. Gaps: the core and web workspace typechecks were killed by the 1 GB memory ceiling, not observed to pass or fail; the pages were checked by lint, tests and the gate, not in a browser.

## Claim: H16 Android and iOS platform (hyv worker, msg 642), 2026-12-03

- Feature: H16 (PLAT topics 01, 02, 09, 13, 17, 18). Claimed on issue #1721 by hyv.
- Slice in this PR: `scripts/check-platform-mobile.mjs` (npm run check:platform-mobile), wired into `npm run check`. Covers PLAT-230 signing hygiene and the manifest permission review, with PLAT-144..148 gaps reported.
- Spec entries touched: PLAT-230 (one acceptance box ticked), PLAT-230 baseline.
- Status: open, in this draft PR. Native Android signing, iOS, widgets, share intents, background limits and device permission walkthroughs need a device or CI secrets.

## Unit C4 Focus (lanes A and B), 2026-12-03, PR #1771 (folded to main)

- Unit C4 of the issue #1721 split: 20 modules in `core:focus` and `core:focus-lock`, all wired to a surface a person can open. Lane A built the focus scene on `/focus` (`FocusScenePanel`): the clock of the day and its format, the dimming with its floor, restore window and pin, the clock's label and contrast, the clock-change note, the four time-of-day window hours, the room clock, the scene-name no-claim guard, the session extensions, and the midnight split with focus time by day beside the session report. Lane B built the long-session half on the session screen: the plan, the overtime clock, the pause and the honest report. The four locked-screen modules (ambient-exit, device-lock, locked-layout, room-lock) moved from lane B to lane A after lane B reported its half finished without them, and are now the FocusLockPanel on `/focus`: the five locked elements with their a11y floors, the one exit with its two-answer question, the other-device banner, and the room chip.
- New pure module `packages/core/src/focus/scene.ts` composes the clock, dimming, day-window, room-clock, time-claims and clock-change rules into one answer, so the screen decides nothing; it carries the WCAG contrast maths.
- `focus.ts` was reachable only through `@learning-hub/core/src/focus`, a specifier that resolves through the workspace symlink and not through the tsconfig path map, so the gate could not see the page that already drove the friction gate. It now uses `@learning-hub/core/focus`.
- Settings: seven new registry entries (`focus.scene.clock`, `focus.scene.dim`, `focus.scene.name`, four window hours), device scope, live apply, labelled and described in both locales.
- Tests: `packages/core/tests/focus-scene.test.ts` (22) for the clock, contrast, dimming, windows, room clock, clock-change note, extension limits and day split, plus the lane B suites; the whole focus family runs 41 files and 418 tests on this branch.
- Gate: `npm run check:callers` exit 0 on the branch, ratchet holds at 373 against the 393 baseline after the barrel fix, and no module under `core/src/focus` or `core/src/focus-lock` reports no reader surface. The focus family runs 41 test files and 418 tests.
- Gaps stated: the apps/web typecheck partition for the new panel was killed at 1726 MB peak on this 1993 MB box (exit 137, did not fit, not a failure), so the TSX has lint and prettier verdicts but no type verdict. `/sessions` in the tree is the signed-in sessions screen, not a focus report, so the focus report lives on `/focus` where the session history already is.

## Section 6 of board #2065 (PR #2088), 2026-12-04

Product areas no other section covers. Built end to end (core rule, storage, route, screen, tests written):

- SET-1, SET-2 (S6-A): the settings registry and its state rules, with the accessibility screen and unsaved-changes guard. Settings sync API at /api/settings/sync (migration 696) and the client in lib/settings-sync.ts; editor preferences (the per-user blob) still persist on the device only.
- SET-3, SET-4 (S6-G): simple mode and the onboarding tip settings. The budget, defaults, distraction and forgiving rules have no reader; help links point to /help pages that do not exist; persistence is localStorage only.
- SRCH-1 (S6-B): library search and handwriting search (migration 665).
- PAGE-1, PAGE-2 (S6-D): the page shell and change digest (migration 661). Bulk share has the /share/bulk screen and a nav entry; extract and passage are in the page surgery panel. Eight page-shell modules still have no reader (`pages/home-layout`, `pages/human-id`, `history/limits`, `history/undo`, `history/version-export`, `knowledge/anchors`, `links/dead-ends`, `links/external-check`).
- Editor (S6-C): clipboard, paste, autoformat, editor prefs and block direction. The message-direction, numerals, remote-cursor, selection-bidi and shaping modules and URL paste choices are wired in the block editor; Vim keys are an optional layer (editor preference Vim keys) for lists and navigation, not a modal editing mode inside text.
- INK (S6-H): pen hints, local-first sync and the knowledge graph edges. The typed-relation half is not built.
- INK zones (S6-Q, migration 673): ZNE-001 to ZNE-006 built (ink regions, labels, edit, library search, list export). ZNE-004 and ZNE-005 were built later in S6-T; as first built, note links were storage and core only, ZNE-007 pen handles, grid snap and palm rejection are not built.
- PRINT-1 (S6-K) and DEF-2 (S6-P): one print route, drawn without the app shell, with a way back. print-shots.spec.ts is written, not run.
- LEARN-1, LEARN-2 (S6-I, S6-I2; migrations 666 to 668 and 671): courses, terms, exam profiles, structure lock, planner reminders, checklist, property type change with undo. ReportWrongAnswer mounts on the course exam result through ReportMarkedAnswer (S6-AD), only for bank-drawn exams and only when a workspace is active, and checklist block add, toggle and move overlap the blocks rules.
- WS-1, WS-2 (S6-E; migrations 662 to 664): workspace rules, suspension, deletion answer, terms gate on join, plan limit warnings and invitation mail state. The runbook check is not wired, the operator-only WS-2 parts sit behind OPS-1, and with LEARNING_HUB_MAIL_WEBHOOK_TOKEN unset invitations read "sending".
- PLAT-1, PLAT-2 (S6-E, S6-F): 25 of 34 app twins now import core; 54 no-twin modules are marked as contracts for a platform that does not exist yet.
- OPS-1 (S6-F, migration 674): the operator console from the support action catalogue. The screen was never rendered, and there is no break-glass panel.
- LIB-1, LIB-2, ONB-1 (S6-J; migrations 669 and 670): plan shares (`plan_shares`, five routes, `/share/plan` and `/share/plan/[token]`; `collab_sessions` stays unwritten), the welcome screen for an invited member, and per-account tips. Learner placement (LMS-081) is built in S6-AN (migration 687, `/courses/placement`, `/api/onboarding/placement`); LMS-080 first run and LMS-082 goals are not building. The course outline and plan export start at the placement, and the course page links to the check. Copy into account exists for plan shares the owner allowed to copy (S6-AD), and group shares are refused.
- SUB-1, SNAP-1 (S6-L; migrations 672 and 676): one subscription row the billing modules read (`billing.subscription` is now a step-up action), and the cleaned source kept 30 days, opt-in per workspace.
- CONV-1 (S6-M): the conversion report reads the state, and the inbox page literals are translated.

Held: S6-N (AUDIO-1, DEF-3) until sections 4 and 5 merge. MOTION-1 is done: the legacy entrance exports are gone from `lib/motion.tsx` and `app/review/page.tsx` imports `MotionSurface` and `MotionItem`. Migration 675 is unused.

- INK zones follow-up (S6-T, no migration): ZNE-004 PNG per region and ZNE-005 note links are wired on /ink. ZNE-007 (pen handles, grid snap, palm rejection) is still open, and the notes page has no panel for the two way link.
- Follow-up slices (S6-R to S6-W): the render sweep is DOM-only; ZNE-007 pen handles, grid snap and palm rejection, the note-side region panel, the mixed-direction editor modules, the calm-screens, forgiving-input, remember-recent and step-hint settings, and bulk page share are built. Not browser-rendered.
