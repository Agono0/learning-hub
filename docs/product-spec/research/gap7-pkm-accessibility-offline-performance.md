> EVIDENCE: PKM gap 7 accessibility, offline, performance. Not a conformance audit or benchmark.

# Chunk 48 — Gap 7: native mobile/desktop behavior, accessibility, performance limits

Scope: gap 7 deltas for Airtable, Coda, Tana, Capacities, RemNote, AFFiNE, AppFlowy, Roam, Obsidian, Heptabase, Craft. Retrieved 2026-11-29 (no version pin available; retrieval date is freshness metadata only). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown, [S] secondary mirror. Nothing tested: no accounts, no installs, no app runs; all behavior is as stated on the fetched pages.

## 1. Airtable accessibility (the lane's only full accessibility doc) [V]

- Interface shell: skip links for main content and accessibility feedback, left nav, header bar; each filter facet is a dialog focus trap closable with Esc. Signed-in chrome (skip links, nav, header) is absent on publicly shared/embedded pages, so publish-time guidance is: add a title attribute to the embed iframe, pair chart-heavy pages with a text alternative, and consult the accessibility statement + VPAT (VPAT currently being re-audited; coverage "most common interfaces"; procurement questions to list-accessibility@airtable.com). Improvements roll out gradually, some opt-in via that mailbox [V].
- Grid keyboard model: role="application", a single tabstop on the page; Enter enters grid navigation, Esc exits back to the page tab order; arrows move cells; Tab/Shift+Tab move one cell; inline edit opens on Enter — for linked-record/multi-select/collaborator/attachment/AI cells the editor traps Tab between its own controls until Esc; Space opens the record detail dialog with focus deliberately NOT trapped; Shift+arrows select ranges; Ctrl+Shift+M opens the context menu. Edge case documented: a grid inside a record-detail side sheet breaks cell-to-cell Tab (workaround keystrokes given) [V].
- Rich text fields are keyboard-formattable; shortcut overlay = Cmd/Ctrl+/ [V].

## 2. Airtable performance model [V]

- The base is a single server-side request queue shared by manual UI actions, API integrations, syncs, and automations; symptoms of overload: slow views, automations stuck pending, API 500s, slow syncs. Vendor states explicitly Airtable is "not intended to be a backend hosting service/real-time database like Heroku, Parse, Firebase, or MongoDB" [V].
- Cost drivers: schema dependency depth (linked records → lookups → rollups → formulas recalculate per write; one automated write can cascade across tables); time-based formulas (use TODAY() over NOW()); sync frequency (advised: interval or manual sync, scheduled off-hours); automation trigger shape ("When a record matches conditions" beats "When a record updated") [V].
- Mobile slowness checklist: update app, force-quit, change network (linked records load on demand, so weak connections show worst on record open), restart device, compare on web/desktop; slowness scaling with record count is called out as a separate known limitation [V].

## 3. Coda mobile [V]

- Tables auto-render as mobile card layouts chosen from the data; fallback to raw table when the display column is hidden or the table has many numeric columns; tap card = full-screen row; table icon restores the grid [V].
- Row buttons are swipe-right actions on cards; swipe also inserts rows; formula-populated cells are not editable on mobile; comments reachable across all docs from the Notifications tab; per-comment link copying and reactions/resolve on mobile [V].

## 4. Tana desktop: real offline + global capture [V]

- Offline: two modes. Temporary disconnection keeps everything editable with sync-on-return and an explicit warning that changes in shared workspaces made while disconnected MAY OVERWRITE other edits. Full offline mode builds local search indexes in the background (minutes on large workspaces), allows write in personal workspaces but READ-ONLY in shared ones; green dot on the indicator triggers reload+sync (can take minutes) [V].
- Offline exclusions list: commands, all AI features, publishing, calendar sync, third-party integrations, and search in workspaces over 750,000 nodes (ties to chunk 45's node ceiling) [V].
- Global Clipper: system-wide shortcut, modal over any app, sends to Today ONLY (no Inbox routing option), supports #supertags, Tab-cycled fields, @mentions; known limits: no custom keybindings/command line inside the clipper, not all field variants supported, extended-tag issues, requires the desktop app running [V]. Global voice recording is deprecated in favor of Live transcription/Meeting notetaker [V, D]. Native tabs/split panels and desktop meeting notifications (chunk 46) round out desktop-only features [V].

## 5. Capacities navigation and shortcuts [V, dateModified 2026-11-23/27 D]

- Three display modes per object (full page, preview modal, side panel) plus per-tab history that persists per device across restarts; Back restores view state including filters, scroll position, and calendar day; deleting an object returns you to the previous page in that tab's history; browser back/forward buttons do NOT navigate notes (web app) [V].
- Per-space, per-device opening behavior: Where I left off / Calendar / Calendar today / Specific object, plus a startup-space choice [V].
- Preview modal supports arrow-key browsing through a collection/tag when no text is selected [V]. Full system-wide shortcut table including a cheat sheet in the main window [V].

## 6. RemNote desktop [V, page dated 2026-08-18 D]

- Desktop-only gains: local-only knowledge bases; no storage limit beyond disk; reliable offline (web app works offline only if already open when the connection drops); direct file access to images/PDFs via the Local Storage Location folder; deeplinks from other apps into a specific bullet; multiple windows; automatic daily on-computer backups [V].

## 7. AFFiNE and AppFlowy platform state [V, D]

- AFFiNE: self-declared beta; major release every 6 weeks, patches every few days; mobile exists as develop-wip frontend pages (iOS/Android) — mobile docs are developer-track WIP, not user docs [V, D as of retrieval].
- AppFlowy: the official docs troubleshooting page is developer build troubleshooting (Flutter/Rust toolchain), confirming docs skew to self-hosters/devs; no user-facing performance or accessibility page found in the pages fetched [U scoped]. Local-first/offline core is chunk 39's (appflowy-delta-research.md, held).

## 8. Scoped notes (no new mechanics found)

- Accessibility beyond Airtable: help.obsidian.md accessibility search returned nothing [U scoped]; nothing on fetched Capacities/Coda/Tana/RemNote/Craft/Heptabase/Roam/AFFiNE/AppFlowy pages [U scoped to pages named in Sources].
- Roam mobile performance: the native view "opens fast and handles large graphs without trouble" per the mirror [S, chunk 47 cross-ref]; no official numbers.
- Heptabase desktop/mobile/performance: search surfaced only newsletters/changelog; no docs page fetched [U scoped].
- Obsidian native behavior: chunk 11 (obsidian-mobile-research.md, held) covers mobile; candidate zero-credit here, unverified against originals 01-05.
- Craft platform differences (calendar Apple-only) are chunk 46's; performance not documented on fetched pages [U scoped].

## 9. Proposed place in our app (design only, per mechanism; not authority to implement)

- Airtable grid model → screen: every dense grid is one tabstop with Enter-to-enter/Esc-to-exit. API needs: none; frontend contract: role=application grid with documented keystroke map and an untrapped detail dialog.
- Airtable publish guidance → screen: embed/share dialog. Data model: share object carries an `accessibility` checklist state (iframe title set, text alternative attached) before publish completes.
- Airtable request queue → API: expose a per-workspace write-cost meter that counts cascade depth (linked/lookup/rollup fan-out) so users see why a write is slow; design only, our backend does not have this queue yet.
- Airtable NOW()/TODAY() rule → data model: volatile formula functions flagged at save time with a perf hint; needs a formula-analysis pass on save.
- Tana offline split → data model: workspace records carry personal/shared; offline mode enforces write=personal, read=shared, and sync-return warns on shared overwrite. API: sync endpoint must accept a conflict-policy flag.
- Tana 750k search exclusion → API: search endpoint declares an index-size ceiling per workspace and returns a structured "unavailable offline" reason, never a silent empty result.
- Capacities per-tab history → screen: tab manager storing per-device history with view state (filters, scroll) so Back restores exactly; storage: local, not synced.
- RemNote local-only KBs → data model: knowledge-base record has a `local_only` flag gating all sync paths; backups: daily local snapshot job.
- Coda card layout → screen: automatic mobile card rendering with documented fallback rules (hidden title column, numeric-heavy → grid); frontend heuristic, no API.

## 10. Proposed acceptance criteria (unexecuted; grounded in sources; NOT evidence)

- [ ] A grid is reachable as one tabstop; Enter enters, Esc returns focus to the page (Airtable model).
- [ ] A published embed carries a title attribute and offers a text alternative (Airtable guidance).
- [ ] Offline editing in a shared workspace is read-only; reconnection warns before overwriting (Tana).
- [ ] A workspace over the search ceiling returns a stated reason, not empty results (Tana).
- [ ] Back restores filters and scroll position (Capacities).
- [ ] A formula-heavy table on mobile falls back to grid when the display column is hidden (Coda).
- [ ] A local-only knowledge base produces a daily local backup (RemNote).

## 11. Overlap with delivered chunks (explicit)

- Duplicates: Tana 750k-node ceiling and sync limits = chunk 45 (gap9); Tana meeting notifications = chunk 46; Obsidian mobile = chunk 11 (held); Roam mobile native view + encrypted exclusions = chunk 47 [S]; Airtable record/sync limits = chunk 45; RemNote backups referenced in remnote-import-export; AppFlowy local-first = chunk 39.
- Distinct semantics credited (compared against those held files): Airtable's accessibility keyboard contract + VPAT/publish guidance + request-queue perf model with schema-cascade and NOW()/TODAY() rules + mobile slowness checklist; Coda mobile card-layout fallback rules; Tana offline two-mode model with shared-read-only + overwrite warning + Global Clipper restriction set; Capacities per-tab per-device persisted history + opening behavior matrix; RemNote desktop local-only KBs + no-storage-cap + deeplinks + daily backups; AFFiNE beta cadence + WIP mobile state.

## 12. Sources (exact URLs as fetched; measured tool times, ~01:29-01:30 EET)

- https://support.airtable.com/articles/2203617073-accessibility-in-airtable [V] (fetch batch 176 ms)
- https://support.airtable.com/articles/2512153420-troubleshooting-airtable-base-performance [V] (same batch)
- https://help.coda.io/hc/en-us/articles/39555863271053-Coda-mobile-app-basics [V] (same batch)
- https://docs.capacities.io/reference/shortcuts [V, D 2026-11-23] (same batch)
- https://docs.capacities.io/reference/navigation [V, D 2026-11-27] (same batch)
- https://outliner.tana.inc/learn/features/tana-for-desktop [V] (fetch 197 ms)
- https://help.remnote.com/en/articles/6030835-desktop-app [V, D 2026-08-18] (fetch batch 169 ms)
- https://docs.appflowy.io/docs/documentation/appflowy/troubleshooting [V — developer-track page, used only as a docs-scope finding] (same batch)
- https://docs.affine.pro/core-concepts/roadmap [V] (same batch)
- Searches this round (241-320 ms): help.coda.io, support.airtable.com, docs.capacities.io, help.obsidian.md (empty), wiki.heptabase.com, docs.appflowy.io, docs.affine.pro, appflowy.com, help.remnote.com, roamdocs.fyi
- Failed fetches: none this round.
