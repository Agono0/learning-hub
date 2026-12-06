# 13.90 Study session settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SSD-001, SSD-002, SSD-003, SSD-004, SSD-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SSD-001 Session warmup and cooldown

- **Parent / sub-features:** RWS-001.
- **What it does:** sessions optionally start with 3 easy warm-up cards and end with a cooldown summary screen before stats.
- **Rules and edge cases:**
  1. Warm-up cards pick from high-retrievability cards (verified FSRS values), never new cards.
  2. Both phases toggle separately.
  3. The cooldown summary shows before the full stats and offers skip-always.
  4. Warm-up and cooldown cards count in session stats, marked by phase.
  5. The choices sync per account.
- **Data:** Phase flags in settings store.
- **API and events:** Study-session module.
- **UI:** Phase toggles; cooldown screen.
- **Repo placement:** Settings; review.
- **Dependencies:** RWS-001, SET-039.
- **Acceptance:**
  - [ ] Warm-up picks high-retrievability (unit test).
  - [ ] Phases marked in stats (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (study-session, fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SSD-002 Session break reminders by time

- **Parent / sub-features:** RWS-005.
- **What it does:** beyond fatigue signals, a simple elapsed-time reminder suggests a break every 25 or 50 minutes (`proposal` options), off by default.
- **Rules and edge cases:**
  1. The reminder appears between cards only, like RWS-005.
  2. The timer pauses during the break and states it does.
  3. The reminder is independent of fatigue detection; both can run, never stacking in the same minute.
  4. Focus sessions (FDS block) use their own break logic and suppress this reminder.
  5. The setting syncs per account.
- **Data:** Reminder enum in settings store.
- **API and events:** Study-session module.
- **UI:** Reminder settings.
- **Repo placement:** Settings; review.
- **Dependencies:** FDS-001, RWS-005.
- **Acceptance:**
  - [ ] Between-cards only (UI test).
  - [ ] Suppressed during focus (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (study-session verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SSD-003 Session-end next-step suggestions

- **Parent / sub-features:** SSD-001.
- **What it does:** the session summary suggests one next step based on state: more reviews if due remain, practice if exams approach, or stop.
- **Rules and edge cases:**
  1. The suggestion is one card with one action, never a carousel.
  2. The suggestion states its reason (12 cards still due; exam in 3 days).
  3. Stop is always an equal-weight option.
  4. The suggestion never repeats within the same hour if declined.
  5. Exam-aware suggestions respect the exam list (ARE-203).
- **Data:** Suggestion state rows.
- **API and events:** Study-session module; exam routes.
- **UI:** Summary suggestion.
- **Repo placement:** Review.
- **Dependencies:** ARE-203, RWS-001, SSD-001.
- **Acceptance:**
  - [ ] Reason shown (UI test).
  - [ ] Decline suppresses for the hour (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SSD-004 Session audio cues

- **Parent / sub-features:** VLM-001.
- **What it does:** optional subtle sounds mark session start, phase changes and session end; all off by default.
- **Rules and edge cases:**
  1. Each cue toggles separately in the VLM mixer surface.
  2. Cues respect the silent switch (VLM-005) always.
  3. Cue volume is its own mixer row (VLM-001).
  4. Exam attempts never play cues (ARE-387 quiet rules).
  5. Cues ship bundled; nothing downloads.
- **Data:** Cue flags in settings store.
- **API and events:** Audio module.
- **UI:** Cue toggles.
- **Repo placement:** Settings; audio; review.
- **Dependencies:** ARE-387, VLM-001, VLM-005.
- **Acceptance:**
  - [ ] Silent switch respected (manual check).
  - [ ] No cues in exams (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cue names are catalog entries.

### SSD-005 Session context resume

- **Parent / sub-features:** SSD-001.
- **What it does:** an interrupted session resumes exactly: card position, answer state, elapsed time, across app restarts.
- **Rules and edge cases:**
  1. Resume state checkpoints on every card transition (STR-003 pattern).
  2. A session older than 24 hours (`proposal`) offers resume-or-restart with its age shown.
  3. Resume never double-counts time; the timer state checkpoints too.
  4. Exam attempts follow their own stricter recovery (ARE-280) and never mix with study session resume.
  5. The resume banner states what was restored.
- **Data:** Session checkpoint rows.
- **API and events:** Study-session module.
- **UI:** Resume banner.
- **Repo placement:** Review.
- **Dependencies:** ARE-280, SSD-001, STR-003.
- **Acceptance:**
  - [ ] Position exact after kill (storage test).
  - [ ] No time double-count (unit test).
- **Test plan:** Storage; unit.
- **Sources:** Repo code (study-session verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner strings are catalog entries.
