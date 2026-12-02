# Writer lane briefs

One brief per area folder. Each lane owns its folder and writes only there. Read `00-entry-template.md` first. Plan and counts: `00-target-plan-200k.md`. Target (Ag, Nov 29): 1M+ raw detailed spec lines. The unit is raw lines. Three numbers are reported separately every push: raw lines, own-spec lines, distinct entries (one id each, deduped).

The `Owns:` counts below are measured, not remembered: each one was read against the tree at commit `9e1c04be41d6` on 2 December 2026, 02:15 EET, counting every tracked file under the folder and every newline in those files. Re-measure before quoting them.

## Rules for every lane

1. Folder ownership. Write and edit only your own folder. Never edit another lane's folder, `research/`, bro's files or `99-traceability.md` (the integrator regenerates it).
2. Entry format. Every feature and sub-feature uses the full template in `00-entry-template.md`: parent and sub-features, what it does, rules and edge cases, data, API and events, UI, repo placement with verified paths, dependencies, acceptance checkboxes, test plan, sources, baseline marks `[x]`, `[~]`, `[ ]`, Arabic and RTL. Unknown or new paths are marked `unknown` or `new`.
3. Repo facts. Verify every path against the tree before using it (`ls`, `rg`). Do not claim a baseline mark you have not read. Commit under review is 37105ab. New migrations start at 040. Last existing is 037.
4. No padding. No templated filler, no entries that differ only by a name, no repeated boilerplate, no invented numbers. A volume generator is allowed only when every entry carries a distinct, checkable rule (a per-setting, per-block-type, per-validation or per-error-state rule). The integrator runs a duplicate check and reports how many entries pass.
5. Style. Plain words, no emdashes, straight quotes, no hype words. English only (docs are English only). Arabic is a PRODUCT requirement: each entry has an Arabic and RTL line.
6. Sources and licensing. AGPL and GPL products (Moodle, Canvas, Habitica, Weblate, Mishkal, AppFlowy, Logseq, Anki and others) are ideas only. Nothing is copied. Cite research files in `research/`, never from memory. Vendor numbers, prices and plan limits are not adopted. Negatives are "not found in pages fetched".
7. Quarantine. Files in `research/quarantine/` (Discourse, Zotero, Mendeley, Elsevier, Khan, and anything derived) get no credit and are never cited as support. Do not fetch those domains. Zendesk is provisional, no new fetching. Nagwa and Almaany: terms restrict automated access, no collection.
8. No paid dependencies. No paid service, paid API, paid plan or paid library as a dependency in any entry. Prefer open standards and local-first designs. If a vendor feature needs payment, it appears only as a comparison note, never as a requirement.
9. Religious and practice features (prayer-aware blocks, Ramadan profiles) are opt-in only and never inferred from location or language.
10. Commits. Conventional types (`docs:`), author "Instinct Agent <agent@instinct.com>", message ends with `[skip ci]`, branch `docs/product-spec-1`. Run `npx prettier --write .` inside `docs/product-spec` first. Rebase before push. Push in batches, not per file. Never merge #206, it stays Draft.
11. Reporting. After each push, report to the integrator: files, lines added, entries added, and the three counts for your folder. Say plainly what is unverified.
    12a. Migration numbers in entries are placeholders, not reservations. Real numbers are assigned at implementation. Existing numbers stay as written.
12. Never touch deploys, releases or publishing. No external messages.

## Writer ownership table

One writer owns each group. No cross-edits. Folders 21 and 22 are created by the 19-22 writer.

| Writer          | Folders                                                                                        |
| --------------- | ---------------------------------------------------------------------------------------------- |
| 02/03           | 02-editor-blocks, 03-databases                                                                 |
| 04/05           | 04-pages-workspace, 05-linking-knowledge                                                       |
| 06-08           | 06-page-designer, 07-design-marketplace, 08-ambient-focus                                      |
| 09/12           | 09-collab-sync-ai, 12-history-sync                                                             |
| 10/14/15        | 10-learning-integration, 14-forms-sites-automations, 15-plans-admin-export                     |
| 11/27           | 11-permissions-security, 27-encryption-private-vault                                           |
| 13/24           | 13-settings-i18n, 24-arabic-regional-exams                                                     |
| 16-18           | 16-mobile-native-accessibility, 17-capture, 18-reading-annotation-ink                          |
| 19-22           | 19-study-planning, 20-courses-lms, 21-social-groups-tutoring, 22-observability-testing-release |
| 25/26           | 25-platform-specific, 26-local-sync-device-discovery                                           |
| 49 (VTB)        | 49-visual-template-builder                                                                     |
| bro (ideas)     | 23-brainstorm-original-ideas                                                                   |
| integrator (me) | 00-_, 01-_, 99-traceability.md, QUARANTINE.md, LANES.md, research/                             |

## Entry id prefixes

21 social-groups-tutoring uses SOC. 22 observability-testing-release uses REL. Other prefixes are whatever each folder already uses (ENT, USE, ADX, XAR, IPT, PRT, MIG, BIL, SUP in folder 15; SES, CRD in 10; AMB, MKT, DSG, CLP, QCP, SHR, TPL, EML, OCR, VOX in their folders; ARS (folder 16 a11y/RTL), BLK, DBS, PGS, KNW, DSG, MKT, COL, HIS, PRM, SET, ARE, PLAT, DISC, LSYN, ENC, A11, MOB, DSK, PRF, ARB, PLN, LMS). Ids are unique across the whole spec.

## Lanes

### 02-editor-blocks: Editor and blocks

- **Owns:** `02-editor-blocks/` (35 files, 9258 lines today)
- **Repo anchors (verify first):** packages/core/src/notes.ts, apps/web/app/notes, apps/web/app/page.tsx
- **Research:** `../research/notion-inventory-02-blocks.md`, `obsidian-inventory-11-editing-syntax.md`, `logseq-inventory-01-outliner-block-references.md`, `appflowy-inventory-*`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 03-databases: Databases, formulas, views

- **Owns:** `03-databases/` (41 files, 10143 lines today)
- **Repo anchors (verify first):** packages/db/src/schema.ts, packages/db/src/repos, apps/web/app/boards, packages/core/src/boards.ts
- **Research:** `notion-inventory-01-databases.md`, `obsidian-inventory-07-bases.md`, `airtable`/`capacities` files
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 04-pages-workspace: Pages, workspace, navigation, search

- **Owns:** `04-pages-workspace/` (110 files, 23587 lines today)
- **Repo anchors (verify first):** apps/web/app (111 route folders), apps/web/src/lib/recent-searches.ts, search-kinds.ts, packages/core/src/tasks/search.ts
- **Research:** `obsidian-inventory-08-search.md`, `obsidian-inventory-12-tags-navigation.md`, `logseq-inventory-03-journals-graph-search.md`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 05-linking-knowledge: Linking, graph, canvas, whiteboard

- **Owns:** `05-linking-knowledge/` (93 files, 19777 lines today)
- **Repo anchors (verify first):** apps/web/app/{graph,canvas,mindmap,knowledge-space,constellation}, packages/core/src/knowledge-graph*
- **Research:** `obsidian-inventory-01-links.md`, `obsidian-inventory-02-canvas.md`, `obsidian-inventory-04-graph.md`, `excalidraw-*`, `tldraw-*`, `miro-*`, `figjam-*`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 06-page-designer: Page designer and layout

- **Owns:** `06-page-designer/` (411 files, 60684 lines today)
- **Repo anchors (verify first):** apps/web/app/layout.tsx, apps/web/app/globals.css, packages/core/src/design-tokens.ts
- **Research:** design research files in `../research/`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 07-design-marketplace: Design systems and marketplace

- **Owns:** `07-design-marketplace/` (405 files, 59761 lines today)
- **Repo anchors (verify first):** packages/core/src/design-tokens*, plugin.ts, plugin-loader.ts, apps/web/src/lib/plugins.ts
- **Research:** `obsidian-inventory-03-plugins.md`, `logseq-inventory-05-plugins-themes.md`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 08-ambient-focus: Ambient, focus, planner, habits

- **Owns:** `08-ambient-focus/` (411 files, 60404 lines today)
- **Repo anchors (verify first):** packages/core/src/{focus*,flow,habits,circadian}, apps/web/app/{focus,habits,journal}
- **Research:** `forest-inventory-03.md`, `focusmate-inventory-04.md`, `pomofocus-inventory-05.md`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 09-collab-sync-ai: Collaboration, comments, AI

- **Owns:** `09-collab-sync-ai/` (186 files, 31019 lines today)
- **Repo anchors (verify first):** packages/core/src/{collaborative,ai}, packages/ai-adapters, apps/worker, apps/web/app/collaborative
- **Research:** `excalidraw-collab-inventory-06.md`, `notion-inventory-05-api.md`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 10-learning-integration: Learning: cards, SRS, courses, exams

- **Owns:** `10-learning-integration/` (111 files, 11882 lines today)
- **Repo anchors (verify first):** packages/core/src/{fsrs.ts,fsrs-optimizer.ts,cards.ts,bkt.ts,anki*,exam-prep,course-path,curriculum}, apps/web/app/{decks,review,courses,exam-prep}
- **Research:** `anki-*`, `brilliant-inventory-01-assessment.md`, `duolingo-gamification-inventory-g2.md`, `readwise-inventory-03.md`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 11-permissions-security: Permissions, security, privacy

- **Owns:** `11-permissions-security/` (142 files, 39885 lines today)
- **Repo anchors (verify first):** packages/core/src/permissions/index.ts (OS capability catalog only, no roles or ACL), html-scan.ts, identity-crypto.ts, share-channels/
- **Research:** `notion-inventory-04-sharing.md`, `todoist-inventory-04-admin-billing-security.md` (vendor claims, not an audit)
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 12-history-sync: History, sync, offline

- **Owns:** `12-history-sync/` (111 files, 18900 lines today)
- **Repo anchors (verify first):** packages/db/src/{sync,cloud-sync,backup}.ts, packages/core/src/tasks/{trash,undo}.ts, apps/web/public/sw.js
- **Research:** `obsidian-inventory-05-sync.md`, `gap2*` recovery files
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 13-settings-i18n: Settings, i18n, RTL, Arabic, calendars, notifications

- **Owns:** `13-settings-i18n/` (1956 files, 235743 lines today)
- **Repo anchors (verify first):** apps/web/app/layout.tsx (lang=en hardcoded), packages/core/src/{notification-center,reminders,ics.ts}, apps/web/src/lib/weekly.ts
- **Research:** `crowdin-*`, `weblate-*`, `icu-cldr-plurals-*`, `capture-i18n-*`, `arabic-dictionaries-*`, `diacritics-keyboard-*`, calendar files
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 14-forms-sites-automations: Forms, sites, automations, integrations, API

- **Owns:** `14-forms-sites-automations/` (131 files, 11626 lines today)
- **Repo anchors (verify first):** apps/server/src/routes, apps/mcp/src/tools, apps/cli/src/commands, apps/extension
- **Research:** `typeform-inventory-01-forms.md`, `google-forms-inventory-02.md`, `notion-inventory-05-api.md`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 15-plans-admin-export: Plans, admin, export, import

- **Owns:** `15-plans-admin-export/` (108 files, 9794 lines today)
- **Repo anchors (verify first):** packages/db/src/backup.ts, packages/core/src/{share*,anki-export.ts,archive-limits.ts}
- **Research:** `obsidian-inventory-15-importer.md`, `logseq-inventory-06-publishing-export.md`. No paid plan may be a dependency.
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 16-mobile-native-accessibility: Mobile, native, accessibility, performance

- **Owns:** `16-mobile-native-accessibility/` (117 files, 19755 lines today)
- **Repo anchors (verify first):** apps/native/src-tauri, apps/web/public/{manifest.webmanifest,sw.js,offline.html}, packages/core/src/a11y/wcag.ts
- **Research:** `gap7-*`, `obsidian-inventory-17-mobile.md`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 17-capture: Capture: clipper, email-in, share extension, OCR, voice

- **Owns:** `17-capture/` (77 files, 14879 lines today)
- **Repo anchors (verify first):** apps/extension, apps/web/app/ingest, packages/core/src/ingest.ts
- **Research:** `obsidian-inventory-14-web-clipper.md`, `evernote-*`, `apple-notes-*`, `google-keep-*`, `gap5-*`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 18-reading-annotation-ink: Reading, annotation, ink, PDF

- **Owns:** `18-reading-annotation-ink/` (78 files, 15216 lines today)
- **Repo anchors (verify first):** apps/web/src/ui/InkPad.tsx (PNG data URL), packages/core/src/reading.ts
- **Research:** `goodnotes-*`, `notability-*`, `onenote-*`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 19-study-planning: Study planning and exam prep

- **Owns:** `19-study-planning/` (65 files, 11585 lines today)
- **Repo anchors (verify first):** packages/core/src/tasks/*, packages/core/src/exam-prep, apps/web/app/{planner,schedule,tasks}
- **Research:** `todoist-*`, `ticktick-*`, `things-*`, `sunsama-*`, `motion-*`, calendar files
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 20-courses-lms: Courses and LMS

- **Owns:** `20-courses-lms/` (54 files, 10021 lines today)
- **Repo anchors (verify first):** packages/db/src/schema.ts (courses:355, courseExamAttempts:551, examDates:490, courseProjectStages:526), course-path, curriculum
- **Research:** `moodle-*`, `canvas-*`, `classroom-*`, `edraak-*`, `nagwa-*` (terms restrict automated access, no collection)
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 21-social-groups-tutoring: Social, groups, leagues, tutoring

- **Owns:** `21-social-groups-tutoring/` (63 files, 11389 lines today)
- **Repo anchors (verify first):** packages/core/src/{leagues,guilds,arena,online,peer-instruction}, apps/web/app/{leagues,arena-3d,online}
- **Research:** `../23-brainstorm-original-ideas/original-idea-11-rooms-social.md`, `original-idea-14-classroom-operations.md`
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 22-observability-testing-release: Observability, performance, testing, release

- **Owns:** `22-observability-testing-release/` (64 files, 11868 lines today)
- **Repo anchors (verify first):** packages/core/src/doctor.ts, apps/web/src/lib/telemetry.ts, .github/workflows (ci.yml uses version tags such as checkout@v7, verified at main 688a9a6; check each other workflow before claiming SHA pinning)
- **Research:** none yet
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 23-brainstorm-original-ideas: Original ideas, every entry labeled original idea

- **Owns:** `23-brainstorm-original-ideas/` (25 files, 4620 lines today)
- **Repo anchors (verify first):** anywhere, must verify placement
- **Research:** bro idea files 01 to 22 (proposals, separate count)
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 24-arabic-regional-exams: Arabic-first and regional exam systems

- **Owns:** `24-arabic-regional-exams/` (1172 files, 167726 lines today; 1072 of them are the depth series, moved to `../spec/archive/24-depth-proposal/` by #1282)
- **Repo anchors (verify first):** packages/core/src/exam-prep, apps/web/app/exam-sim
- **Research:** `arabic-dictionaries-*`, `diacritics-keyboard-*`. Dialect is a product decision, never inferred from location.
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 25-platform-specific: Platform-specific features (Android, iOS, Windows, macOS, Linux, web, extension, CLI, MCP)

- **Owns:** `25-platform-specific/` (304 files, 32993 lines today)
- **Repo anchors (verify first):** apps/native/src-tauri (capabilities default, desktop, mobile), src/{focus,idle,lock_watchdog,lock_win,loopback_http,update}.rs, apps/web/src/platform/*.ts
- **Research:** `gap7-*`, `android-platform-07.md`, `platform-secret-storage-12.md` (provisional)
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 26-local-sync-device-discovery: Local sync, device discovery, LAN, Bluetooth, Wi-Fi Direct

- **Owns:** `26-local-sync-device-discovery/` (307 files, 32762 lines today)
- **Repo anchors (verify first):** no discovery or transport code exists today. Sync: packages/db/src/{sync,cloud-sync,backup,share-channel-sync}.ts, core/src/sync-crypto.ts
- **Research:** `sqlite-storage-guarantees-20.md`, `http-conditional-caching-22.md`, `local-discovery-sync-08.md`, `local-discovery-lifecycle-09.md`, `sync-protocols-webdav-caldav-10.md`, `platform-secret-storage-12.md` (provisional, see banners), `obsidian-inventory-05-sync.md` (comparison only)
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

### 27-encryption-private-vault: Encryption, private vault, app lock

- **Owns:** `27-encryption-private-vault/` (141 files, 38382 lines today)
- **Repo anchors (verify first):** core/src/{sync-crypto,crypto-sync,identity-crypto}.ts, db/src/backup.ts, core/src/focus-lock/pin.ts
- **Research:** `encryption-local-first-E1.md`, `webauthn-passkeys-21.md`, `encryption-blocks-11.md`, `platform-secret-storage-12.md`, `private-vaults-privacy-10-v3.md` (provisional, dedupe overlap)
- **Brief:** upgrade any short entries in your folder to the full template, then add new distinct features for the area, covering every feature type (settings, states, errors, limits, permissions, offline, import and export, accessibility, Arabic and RTL).

## Notes for the three new areas

- 25 platform-specific: per-platform behavior of the same feature (Android back button and share sheet, intents, widgets, haptics, notifications channels, background limits, file pickers; Windows and macOS menus, tray, shortcuts, deep links; Linux packaging; browser extension; CLI; MCP). Tauri capabilities are the real anchor. Nothing here may need a paid store or service.
- 26 local sync and device discovery: discovery on the local network without a server, pairing with a code or QR, trust and revocation, transports (LAN over HTTP with TLS, Bluetooth, Wi-Fi Direct), transfer of changes using the existing merge model (`mergeBackup`, natural keys, tombstones), conflict rules, resume after interruption, bandwidth and battery limits, permissions per platform, privacy (no discovery broadcast of personal data), failure and fallback states. No implementation exists today. Platform capabilities and limits for Bluetooth and Wi-Fi Direct must be taken from official platform docs and marked `[unverified]` until read.
- 27 encryption and private vault: at rest and in transit, key derivation and rotation, vault items and per-item encryption, unlock methods (passphrase, device biometrics where the platform offers it), auto-lock, clipboard clearing, export of vault data, recovery and its limits, what stays unencrypted and why, threat model per feature, secure deletion limits. Build on `sync-crypto.ts` and `identity-crypto.ts`. Never design homemade primitives.

## Open topics for replacement writers

- Folder 11 (PRM): notification digests versus access changes. TAKEN, done (PRM-290..299).
- Folder 27 (ENC): encrypted vault sync conflicts. TAKEN, done (ENC-220..229). The 11/27 writer continues.
- Folder 25 (PLAT): print and PDF per platform, platform hardening, enterprise policy. Open for a replacement writer.
- Folder 26 (DISC, LSYN): near saturation, only dedupe and gaps found in review.
