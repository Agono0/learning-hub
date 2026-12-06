# 13.181 Placeholder and sample data display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DMY-001, DMY-002, DMY-003, DMY-004, DMY-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DMY block: sample and placeholder content used in previews, empty states and demo surfaces, and the rules that keep it from ever being confused with real learner data. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DMY-001 Sample data purpose statement

- **Parent / sub-features:** Parent surface: Settings -> General -> Sample content.
- **What it does:** sample data exists to show how surfaces look before real content exists; every use states this purpose in place.
- **Rules and edge cases:**
  1. Sample content appears only in previews, empty states and demo surfaces, never mixed into real lists, enforced.
  2. Every sample surface carries a visible sample label in the learner's locale.
  3. The docs state sample content is fictional and curated by the team.
  4. Sample content never counts toward stats, streaks or storage displays, enforced.
  5. The purpose statement links from the label itself for one-tap explanation.
- **Data:** None (content is bundled).
- **API and events:** None.
- **UI:** Sample labels.
- **Repo placement:** Previews; empty states; demo surfaces.
- **Dependencies:** STG-001.
- **Acceptance:**
  - [ ] Label presence (UI test).
  - [ ] Stats exclusion (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels localize; RTL placement correct.

### DMY-002 Sample marking and watermarks

- **Parent / sub-features:** Parent surface: Settings -> General -> Sample content.
- **What it does:** sample items carry a persistent marking that survives screenshots and exports so a sample can never pass as real work.
- **Rules and edge cases:**
  1. Sample items render with a badge in lists and a watermark on detail and print views.
  2. The marking appears in exports and shares of sample surfaces, enforced.
  3. The marking uses text, not color alone (ACC contrast rules), tested.
  4. Removing the marking is impossible from the UI; it is part of the content's render path.
  5. The marking text localizes and ships in both locales.
- **Data:** Bundled marking assets.
- **API and events:** None.
- **UI:** Badges; watermarks.
- **Repo placement:** All sample surfaces.
- **Dependencies:** ACC-001, DMY-001.
- **Acceptance:**
  - [ ] Export marking (unit test).
  - [ ] Non-color marking (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Watermark text localizes; RTL overlay placement correct.

### DMY-003 Sample content curation rules

- **Parent / sub-features:** Parent surface: Settings -> General -> Sample content.
- **What it does:** the bundled sample set follows curation rules: fictional names, realistic structure, full localization, and no real personal data.
- **Rules and edge cases:**
  1. Names and records in samples are fictional; the curation checklist requires a review pass before release.
  2. Samples use realistic structure (real field shapes and lengths) so previews teach the real layout.
  3. Every sample string localizes; untranslated samples never ship, enforced in the catalog check.
  4. Samples contain no real people, schools or regional institution names; regional references stay generic or marked proposal.
  5. The sample set versions with the app release, documented.
- **Data:** Bundled sample catalog.
- **API and events:** None.
- **UI:** Sample surfaces.
- **Repo placement:** All sample surfaces.
- **Dependencies:** DMY-001, LGL-001.
- **Acceptance:**
  - [ ] Localization completeness (catalog check).
  - [ ] Curation checklist (release process check).
- **Test plan:** Catalog; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic samples are native-quality, not transliterations.

### DMY-004 Sample data lifecycle

- **Parent / sub-features:** Parent surface: Settings -> General -> Sample content.
- **What it does:** sample content disappears as real content arrives and never persists into sync or backups.
- **Rules and edge cases:**
  1. Empty-state samples hide as soon as one real item exists in the surface, tested.
  2. Preview samples never write to the library database; they render from the bundle.
  3. Sample content never enters sync payloads or backups, enforced.
  4. Clearing app data removes any cached sample renders, documented.
  5. The lifecycle rules list in help with one line per surface type.
- **Data:** None persisted.
- **API and events:** None.
- **UI:** Empty states; previews.
- **Repo placement:** All sample surfaces.
- **Dependencies:** BAK-001, DMY-001, SYN-001.
- **Acceptance:**
  - [ ] No-sync (code review check).
  - [ ] Hide-on-real-content (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help strings localize.

### DMY-005 Demo mode sample set

- **Parent / sub-features:** Parent surface: Settings -> General -> Demo mode.
- **What it does:** demo mode fills the app with an expanded fictional workspace for evaluation; entering and leaving demo mode is explicit and complete.
- **Rules and edge cases:**
  1. Entering demo mode requires an explicit action and states that a fictional workspace loads.
  2. Demo mode replaces the visible library without touching real data; real data restores exactly on exit, tested.
  3. Demo content never syncs and never appears in backups, enforced.
  4. A persistent demo indicator shows on every screen while active (DMY-002 marking rules).
  5. Exiting demo mode asks for confirmation only when the learner made demo edits, which are discarded.
- **Data:** Bundled demo workspace.
- **API and events:** Local session state.
- **UI:** Demo banner; settings toggle.
- **Repo placement:** Settings -> General -> Demo mode.
- **Dependencies:** DMY-001, DMY-002, SYN-001.
- **Acceptance:**
  - [ ] Real-data restoration (UI test).
  - [ ] No-sync (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Demo workspace ships in both locales.
