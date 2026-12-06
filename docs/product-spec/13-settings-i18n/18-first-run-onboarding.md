# 13.18 First-run and onboarding settings (detailed entries)

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry from earlier folder 13 files (FRO block). Anchors: `packages/db/src/starter-catalog.ts` (verified: `getStarterCourses`, `seedCuratedData` with `SeedCuratedReport`, `getStarterCatalogStatus` with `StarterCatalogStatus`, `installStarterPack` with `InstallStarterPackResult`, CURATED_QUOTES, DEFAULT_DISTRACTIONS, DEFAULT_MNEMONICS), `packages/db/src/seed.ts`.

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### FRO-001 First-run language and direction choice

- **Parent / sub-features:** LAN-001.
- **What it does:** the very first screen asks for UI language before anything else, so every later step renders correctly.
- **Rules and edge cases:**
  1. The language list shows each language in its own name and script; no flags as language markers.
  2. Choosing Arabic switches direction immediately (LAN-002), including the rest of onboarding.
  3. The choice writes the UI locale setting (SET-001); it can be changed later in settings.
  4. Skipping defaults to the device locale with the setting marked as not-chosen, so settings can ask again once.
- **Data:** Setting value (SET-001).
- **API and events:** Settings (existing).
- **UI:** First screen; language list.
- **Repo placement:** App shell; settings.
- **Dependencies:** LAN-001, LAN-002, SET-001.
- **Acceptance:**
  - [ ] Choosing Arabic flips the next screen to RTL (UI test).
- **Test plan:** UI; manual.
- **Sources:** Repo code (settings).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** This screen must be correct before any translation ships; strings are catalog entries from day one.

### FRO-002 Starter content offer

- **Parent / sub-features:** FRO-001.
- **What it does:** after setup, the app offers the verified starter catalog (courses, quotes, distractions, mnemonics) as an opt-in install.
- **Rules and edge cases:**
  1. The offer lists what will be installed with counts from `getStarterCatalogStatus` (verified).
  2. Declining installs nothing and never asks again; the catalog stays reachable from settings.
  3. Install results surface from `InstallStarterPackResult` (verified) with per-pack success or failure.
  4. Already-seeded data (verified `seedCuratedData` report) is detected and not duplicated.
- **Data:** Starter catalog rows (existing module).
- **API and events:** Catalog status and install (existing).
- **UI:** Offer sheet; settings catalog page.
- **Repo placement:** `packages/db/src/starter-catalog.ts` (existing).
- **Dependencies:** FRO-001.
- **Acceptance:**
  - [ ] Declining leaves the catalog empty and the settings entry reachable (UI test).
- **Test plan:** UI; unit (status functions verified).
- **Sources:** Repo code (verified module).
- **Baseline:** [x] at 68a0b66a `packages/db/src/starter-catalog.ts` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Catalog item names render per their own locale; offer strings are catalog entries.

### FRO-003 Restore from backup on first run

- **Parent / sub-features:** BAK-001.
- **What it does:** first run offers restore-from-file alongside starting fresh, so a returning user never has to start empty.
- **Rules and edge cases:**
  1. Restore accepts the Hub JSON format (BAK-001) and validates before touching the database.
  2. A failed validation shows the reason in plain words and leaves the fresh-start path open.
  3. Device-local settings never restore (SYN-005 verified rule).
  4. After restore, the app shows a summary (decks, cards, settings restored) and skips the starter offer (FRO-002).
- **Data:** Backup file (existing format).
- **API and events:** Import handler (existing parsers).
- **UI:** First-run restore path; summary.
- **Repo placement:** `packages/db/src/backup.ts` (existing); first-run flow.
- **Dependencies:** BAK-001, FRO-002, SYN-005.
- **Acceptance:**
  - [ ] A corrupted file leaves the database untouched (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (backup module verified).
- **Baseline:** [~] at 68a0b66a `packages/db/src/backup.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Summary strings are catalog entries.

### FRO-004 Tutorial replay control

- **Parent / sub-features:** FRO-001.
- **What it does:** every first-run explainer can be replayed from settings, and none of them block core use when skipped.
- **Rules and edge cases:**
  1. Settings lists each explainer with a replay action and a seen state.
  2. Skipping any explainer marks it seen; it never reappears on its own.
  3. Replay works from the current data state, never a fake demo state, unless the explainer is explicitly a sandbox.
  4. Explainers render in the current UI locale and direction.
- **Data:** Seen-state flags per explainer. New migration, number assigned at implementation.
- **API and events:** Local settings store.
- **UI:** Explainers list; replay.
- **Repo placement:** App shell; settings.
- **Dependencies:** FRO-001.
- **Acceptance:**
  - [ ] Replay from settings renders the explainer over live data (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Explainer strings are catalog entries.

### FRO-005 Feature discovery cadence

- **Parent / sub-features:** FRO-004.
- **What it does:** post-onboarding tips appear at a user-controlled cadence: each new session, weekly, or off.
- **Rules and edge cases:**
  1. Default is weekly; off silences tips permanently until re-enabled.
  2. A tip shows once per feature per device; dismissing counts as seen.
  3. Tips never cover exam-day quiet mode offers (ARE-160) or other time-sensitive surfaces.
  4. Tips respect quiet hours and never notify; they are in-app only.
- **Data:** Tip state rows. New migration, number assigned at implementation.
- **API and events:** Local settings store.
- **UI:** Cadence picker; tip cards.
- **Repo placement:** App shell; settings.
- **Dependencies:** ARE-160, NTF-001, FRO-004.
- **Acceptance:**
  - [ ] Weekly cadence shows at most one tip per 7 days (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Tip strings are catalog entries.

### FRO-006 Sample data cleanup

- **Parent / sub-features:** FRO-002.
- **What it does:** if the user explored with sample or starter content, settings offer one action to remove exactly that content.
- **Rules and edge cases:**
  1. The action lists what will be removed (names and counts) before running.
  2. Anything the user edited stays; the action removes only untouched sample items.
  3. The action is idempotent: a second run reports nothing to remove.
  4. It never touches imported or user-created content, even if identical.
- **Data:** Provenance flags on seeded rows (existing seed report concept).
- **API and events:** Cleanup endpoint.
- **UI:** Cleanup action with preview.
- **Repo placement:** `starter-catalog.ts` (existing); settings.
- **Dependencies:** FRO-002.
- **Acceptance:**
  - [ ] Edited sample cards survive cleanup (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (seed report verified).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Strings are catalog entries.

### FRO-007 First-run exam setup shortcut

- **Parent / sub-features:** ARE-001.
- **What it does:** during first run, a learner headed for an exam can jump straight to creating an exam profile; skipping leaves a persistent entry point.
- **Rules and edge cases:**
  1. The shortcut asks region (ARE-150), exam name and date (ARE-037), then hands off to the profile wizard (ARE-002).
  2. Every field is skippable except a name; skipped fields stay editable later.
  3. The persistent entry point lives on the exams home, not as a banner.
  4. The shortcut appears once per install, plus after restore only when no profiles exist.
- **Data:** Profile rows (existing concept).
- **API and events:** Profile routes.
- **UI:** First-run shortcut; exams home entry.
- **Repo placement:** Exams area; first-run flow.
- **Dependencies:** ARE-001, ARE-037, ARE-150, FRO-003.
- **Acceptance:**
  - [ ] Skipping everything still creates a valid draft profile (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Strings are catalog entries.
