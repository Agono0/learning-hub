# 13.86 Streak settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: STK-001, STK-002, STK-003, STK-004, STK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### STK-001 Streak goal definition

- **Parent / sub-features:** DSH-002.
- **What it does:** the learner defines what counts for the streak: any review, a minimum card count, or a minimum minutes target.
- **Rules and edge cases:**
  1. The definition shows on the streak screen in plain words.
  2. Minimum targets set in small steps (1, 5, 10 cards or 5, 10, 15 minutes `proposal`).
  3. Changing the definition applies from the next day; past days never recompute.
  4. The streak screen states the timezone rule (TWF block) that bounds a day.
  5. The choice syncs per account.
- **Data:** Goal definition in settings store.
- **API and events:** Streak module.
- **UI:** Definition picker.
- **Repo placement:** Settings; streaks.
- **Dependencies:** DSH-002, TWF-001.
- **Acceptance:**
  - [ ] Past days unchanged after edit (unit test).
  - [ ] Day boundary per timezone (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (streaks verified).
- **Baseline:** [~] streaks exist; [ ] goal settings.
- **Arabic and RTL:** Strings are catalog entries.

### STK-002 Streak pause for travel and breaks

- **Parent / sub-features:** STK-001.
- **What it does:** the learner schedules a pause window; the streak neither counts nor breaks during it.
- **Rules and edge cases:**
  1. The pause window sets start and end dates, capped at 30 days (`proposal`) per pause.
  2. The streak screen shows the pause state and its dates honestly.
  3. Pauses are unlimited in number; the feature states it exists for real life, not as a trick.
  4. A pause scheduled mid-day starts the next local day, stated at setup.
  5. The pause syncs per account and survives device loss.
- **Data:** Pause rows.
- **API and events:** Streak module.
- **UI:** Pause flow.
- **Repo placement:** Settings; streaks.
- **Dependencies:** ARE-336, STK-001.
- **Acceptance:**
  - [ ] Streak intact through pause (unit test).
  - [ ] Cap enforced (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (streaks verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STK-003 Streak repair after misses

- **Parent / sub-features:** STK-001.
- **What it does:** a missed day offers one repair per 30 days (`proposal`): complete a make-up session within 48 hours to keep the streak.
- **Rules and edge cases:**
  1. The repair offer states its own rules and the remaining time.
  2. The make-up session requirement equals the streak goal definition (STK-001).
  3. The streak history marks repaired days as repaired, never hidden.
  4. Repairs do not stack; a second miss in the window ends the streak.
  5. The feature is off by default and the streak works without it.
- **Data:** Repair rows on streak history.
- **API and events:** Streak module.
- **UI:** Repair offer.
- **Repo placement:** Streaks; settings.
- **Dependencies:** STK-001.
- **Acceptance:**
  - [ ] Repair marked in history (unit test).
  - [ ] Second miss ends streak (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STK-004 Streak milestone acknowledgments

- **Parent / sub-features:** STK-001.
- **What it does:** milestones (7, 30, 100 days) acknowledge with a quiet card; no confetti pressure mechanics exist.
- **Rules and edge cases:**
  1. The card states the fact and links the streak settings.
  2. Milestones notify only in-app; no push for milestones.
  3. The milestone list shows in streak history with dates.
  4. Shared milestone images follow SHS rules with the self-reported note.
  5. The acknowledgments toggle off entirely.
- **Data:** Milestone rows.
- **API and events:** Streak module.
- **UI:** Milestone card.
- **Repo placement:** Streaks.
- **Dependencies:** SHS-005, STK-001.
- **Acceptance:**
  - [ ] No push notification for milestones (handler test).
  - [ ] Toggle silences cards (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STK-005 Streak data export and reset

- **Parent / sub-features:** STK-001.
- **What it does:** streak history exports as CSV (date, met, paused, repaired) and resets with a typed confirmation.
- **Rules and edge cases:**
  1. Reset clears history but keeps the current streak state visible as starting today; the flow states this exactly.
  2. Export follows ANL-004 rules and includes pause and repair markers.
  3. Reset logs to the audit trail pattern (ARE-170) where sync is on.
  4. The settings screen warns that reset is permanent, once.
  5. Both actions render in both locales.
- **Data:** Streak rows.
- **API and events:** Streak module; export route.
- **UI:** Export; reset flow.
- **Repo placement:** Settings; streaks.
- **Dependencies:** ANL-004, ARE-170, STK-001.
- **Acceptance:**
  - [ ] CSV matches history (unit test).
  - [ ] Reset confirmation required (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (streaks verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
