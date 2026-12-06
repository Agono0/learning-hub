# 13.112 Demo and simulation mode settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SML-001, SML-002, SML-003, SML-004, SML-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SML-001 Demo data generator

- **Parent / sub-features:** HLP-001.
- **What it does:** learners and evaluators generate a demo dataset (sample decks, history, stats) to explore features without touching real data.
- **Rules and edge cases:**
  1. Demo data generates into a clearly labeled demo space, never mixed with real content.
  2. The generator lists what it creates with counts before running.
  3. Demo content derives from the verified starter catalog where applicable, marked as demo.
  4. One action wipes the whole demo space with a plain confirm.
  5. The generator runs offline.
- **Data:** Demo rows tagged by space.
- **API and events:** Local content modules.
- **UI:** Demo generator.
- **Repo placement:** Settings; help; advanced.
- **Dependencies:** HLP-001, SET-001, TRS-001.
- **Acceptance:**
  - [ ] Space separation (unit test).
  - [ ] Wipe complete (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Repo code (starter-catalog verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Demo content ships in both locales.

### SML-002 Demo space indicators

- **Parent / sub-features:** SML-001.
- **What it does:** every surface showing demo content marks it: badges, banners and a settings-level state line.
- **Rules and edge cases:**
  1. The banner shows on any screen containing demo items, dismissible per screen but returning per session.
  2. Demo items never count toward real stats, streaks or goals; the stats screens say when demo data exists.
  3. Exports exclude demo data by default with an opt-in toggle, stated.
  4. Sync never uploads demo rows; the sync docs (SYN block) state the filter.
  5. The badge design follows BDG conventions.
- **Data:** Demo tags on rows.
- **API and events:** All content modules.
- **UI:** Demo badges.
- **Repo placement:** Global.
- **Dependencies:** ANL-001, BDG-001, SML-001, SYN-001.
- **Acceptance:**
  - [ ] Stats exclusion (unit test).
  - [ ] Sync filter (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SML-003 Feature tour simulator

- **Parent / sub-features:** SML-001.
- **What it does:** tours (HLP block) run against the demo space so learners practice flows (review, exam, export) safely.
- **Rules and edge cases:**
  1. Tours list with their target features and expected duration.
  2. Tour state never touches real data even if the learner navigates away mid-tour.
  3. Completing a tour marks in help progress, not in stats.
  4. Tours exist for the core flows at minimum, listed in the entry.
  5. Tours render in both locales.
- **Data:** Tour progress rows.
- **API and events:** Local.
- **UI:** Tour runner.
- **Repo placement:** Settings; help.
- **Dependencies:** HLP-002, SML-001, SML-002.
- **Acceptance:**
  - [ ] Isolation from real data (integration test).
  - [ ] Progress recorded (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### SML-004 Screenshot mode

- **Parent / sub-features:** SML-001.
- **What it does:** a mode for documentation and support screenshots: fixed demo data, hidden personal indicators, consistent timestamps.
- **Rules and edge cases:**
  1. The mode freezes demo data so repeated screenshots match.
  2. Personal indicators (real name, real stats) replace with stated placeholders.
  3. The mode shows a subtle watermark line in captures, stated, so screenshots never pass as a real learner's data.
  4. The mode toggles from Advanced (DVO-001).
  5. Docs (HLP block) use this mode for their imagery.
- **Data:** Mode flag on device.
- **API and events:** Local.
- **UI:** Screenshot mode toggle.
- **Repo placement:** Settings; advanced; help.
- **Dependencies:** DVO-001, HLP-001, SML-001.
- **Acceptance:**
  - [ ] Placeholder substitution (UI test).
  - [ ] Watermark present (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales render the mode.

### SML-005 Demo data lifecycle

- **Parent / sub-features:** SML-001.
- **What it does:** demo data never migrates into real data; account deletion and backup flows state how the demo space behaves.
- **Rules and edge cases:**
  1. Backups exclude the demo space, stated in the backup screen (BKS block).
  2. Account deletion wipes demo data with everything else, listed in the deletion summary (PRV lane owns the flow).
  3. The demo space survives app updates but resets on the generator's schema changes, stated.
  4. Storage reporting (STG-001) shows demo space size on its own line.
  5. No path exists to promote demo rows into real content, by design, stated.
- **Data:** Demo space metadata.
- **API and events:** Local; backup module.
- **UI:** Lifecycle notes.
- **Repo placement:** Settings; help; storage.
- **Dependencies:** BKS-001, SML-001, STG-001.
- **Acceptance:**
  - [ ] Backup exclusion (unit test).
  - [ ] Storage line present (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (backup verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
