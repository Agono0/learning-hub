# 13.31 Study session settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SST-001, SST-002, SST-003, SST-004, SST-005, SST-006. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SST-001 Session length goals

- **Parent / sub-features:** SET-030.
- **What it does:** the user sets a daily study goal in reviews or minutes, shown as progress on the dashboard.
- **Rules and edge cases:**
  1. Goal types: reviews per day or minutes per day; one active at a time.
  2. Bounds: 5..2000 reviews or 5..480 minutes (`proposal`); the picker warns at extreme values in plain words.
  3. Progress counts all review activity including exam prep (ARE-134) and drills (ARE-229 block).
  4. The goal never blocks reviewing past it; it is a display target.
- **Data:** Goal setting values.
- **API and events:** Settings sync.
- **UI:** Goal picker; progress display.
- **Repo placement:** Study session module (existing); settings.
- **Dependencies:** ARE-134, ARE-229, SET-030.
- **Acceptance:**
  - [ ] Progress counts a drill session (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (modules verified to exist).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Progress strings use plural forms.

### SST-002 Session warmup and cooldown

- **Parent / sub-features:** SST-001.
- **What it does:** sessions can open with a short warmup of easy cards and close with a summary screen; both are toggleable.
- **Rules and edge cases:**
  1. Warmup draws up to 5 high-retrievability cards (verified `calculateRetrievability` concept) when enough history exists.
  2. The summary shows done counts, accuracy and time; it is skippable with the choice remembered.
  3. Cooldown summary never shows during exam simulations (ARE-121).
  4. Toggles are per device.
- **Data:** Toggle values.
- **API and events:** Local store.
- **UI:** Warmup and summary settings.
- **Repo placement:** Study session module; settings.
- **Dependencies:** ARE-121, SST-001.
- **Acceptance:**
  - [ ] With warmup on and history present, the first cards are high-retrievability (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (retrievability verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Summary numbers per FMT-001.

### SST-003 Fatigue signals and suggestions

- **Parent / sub-features:** SST-001.
- **What it does:** where the session-fatigue module (verified to exist) detects declining performance, the app may suggest a break; the user tunes or disables this.
- **Rules and edge cases:**
  1. Choices: suggest (default), log-only, off; log-only records signals without interrupting.
  2. Suggestions appear between cards, never mid-answer, and are dismissible for the session.
  3. The screen explains what the signal is (recent accuracy and pace), not a judgment of the learner.
  4. Signals never feed teacher aggregates (ARE-038).
- **Data:** Signal log rows; setting value.
- **API and events:** Session routes.
- **UI:** Fatigue setting; suggestion card.
- **Repo placement:** `session-fatigue/` (existing); settings.
- **Dependencies:** ARE-038, SST-001.
- **Acceptance:**
  - [ ] Off mode produces zero suggestions over a fixture decline (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [~] module exists; [ ] settings surface.
- **Arabic and RTL:** Suggestion strings follow NTF-056 tone rules.

### SST-004 Interruption handling

- **Parent / sub-features:** SST-001.
- **What it does:** when a call or app switch interrupts a session, the session pauses cleanly and offers resume.
- **Rules and edge cases:**
  1. Pause is automatic on losing focus; the resume affordance shows on return.
  2. Paused sessions older than 2 hours (`proposal`) offer resume or end-with-summary.
  3. Interruptions never count against fatigue signals (SST-003).
  4. Exam attempts follow ARE-196 rules instead; this setting never applies there.
- **Data:** Session pause rows.
- **API and events:** Session routes.
- **UI:** Resume affordance.
- **Repo placement:** Study session module; app shell.
- **Dependencies:** ARE-196, SST-003.
- **Acceptance:**
  - [ ] A paused session resumes with state intact (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SST-005 Session sound and haptics

- **Parent / sub-features:** FCS-004.
- **What it does:** the user tunes session feedback sounds (grade confirmation, session end) and haptics independently of the focus soundscape.
- **Rules and edge cases:**
  1. Each sound toggles separately; volume follows the device setting.
  2. Haptics choices: off, light, standard; they never fire during exams (ARE-121).
  3. Sounds respect the device silent switch always.
  4. Settings are per device.
- **Data:** Per-device values.
- **API and events:** Local store.
- **UI:** Sound and haptics section.
- **Repo placement:** Study session module; settings.
- **Dependencies:** ARE-121, FCS-004.
- **Acceptance:**
  - [ ] Silent device produces no session sounds (manual check).
- **Test plan:** Manual; unit (state).
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels are catalog entries.

### SST-006 Review queue ordering setting

- **Parent / sub-features:** SET-042.
- **What it does:** the user picks the default queue order: due date (default), weakest first (ARE-013), or mixed with a chosen ratio.
- **Rules and edge cases:**
  1. Mixed mode interleaves due and weak cards at the chosen ratio (for example 3:1).
  2. The choice shows on the session start screen with a per-session override.
  3. Exam prep plans keep their own ordering (ARE-134) regardless of this setting.
  4. The setting syncs per account.
- **Data:** Ordering value.
- **API and events:** Scheduler settings route.
- **UI:** Ordering picker; session override.
- **Repo placement:** Scheduler; study session module.
- **Dependencies:** ARE-013, ARE-134, SET-042.
- **Acceptance:**
  - [ ] Mixed mode interleaves at the fixture ratio (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (scheduler verified).
- **Baseline:** [ ] not built as a setting.
- **Arabic and RTL:** Ratio display per FMT-001.
