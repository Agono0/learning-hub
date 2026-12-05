# 24.6 Regional calendars and exam dates (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md`. Anchors: `examDates` table (verified), `packages/core/src/exam-prep/` (verified planner). No official regional academic calendar data has been fetched; calendars are user-entered or workspace-shared data, and any bundled example is marked `proposal`.

### ARE-080 Exam date records

- **Parent / sub-features:** ARE-037.
- **What it does:** exam dates are first-class records: title, date, optional time and zone, linked profile, and notes, editable by the learner or shared by a teacher.
- **Rules and edge cases:**
  1. Dates store as ISO day keys with an optional zone id; all-day exam dates never shift across zones (CAL-024).
  2. A date links zero or one profile; the prep planner and countdowns follow the link (ARE-037).
  3. Shared dates from a workspace are read-only for members; the owner's edits propagate with a change note.
  4. Deleting a date with an active prep plan asks once and then detaches the plan.
- **Data:** `examDates` (verified: courseId, title, ISO date) gains optional zoneId, time, profileId, workspaceId. New migration, number assigned at implementation.
- **API and events:** CRUD under exam date handlers (new).
- **UI:** Dates list on the exams area; editor sheet.
- **Repo placement:** New repo `packages/db/src/repos/exam-dates.ts` (new); handlers.
- **Dependencies:** ARE-037, CAL-024.
- **Acceptance:**
  - [ ] An all-day date renders the same day after a zone change (test).
  - [ ] Shared edits reach members (handler test).
- **Test plan:** Unit date math; handler; UI.
- **Sources:** Repo schema verified.
- **Baseline:** [~] table exists; links and zone are new.
- **Arabic and RTL:** Editor strings are catalog entries; optional Hijri label per CAL-003.

### ARE-081 Regional academic year calendars as data

- **Parent / sub-features:** ARE-080.
- **What it does:** an academic calendar (terms, breaks, exam windows) is user-entered or workspace-shared data with a region tag, never a bundled guess about a country's system.
- **Rules and edge cases:**
  1. A calendar is a list of named periods with start and end dates and a region tag chosen by its author.
  2. The app ships no national calendar data: none has been fetched, and guessing school systems would be wrong somewhere.
  3. A shared calendar lets members anchor exam dates and prep plans to its periods.
  4. Calendars version like profiles (ARE-006) so plans survive edits.
- **Data:** New tables `academic_calendars` and `academic_periods`. New migration, number assigned at implementation.
- **API and events:** CRUD routes; share via ARE-008 mechanism.
- **UI:** Calendar editor; period list on the exams area.
- **Repo placement:** New repos; exam handlers.
- **Dependencies:** ARE-006, ARE-008, ARE-080.
- **Acceptance:**
  - [ ] A plan anchored to a period shows the period name and dates (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design; no external calendar data cited.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Period names are bilingual fields.

### ARE-082 Multiple concurrent exam tracking

- **Parent / sub-features:** ARE-080.
- **What it does:** learners juggling several exams see them ordered by date with per-exam readiness, and the prep planner splits capacity between them.
- **Rules and edge cases:**
  1. The exams area lists dates ascending with days-left computed in the user's zone.
  2. Per-exam readiness comes from the exam-prep model (verified) and is labeled an estimate per its assumptions text.
  3. The combined plan allocates daily capacity across exams by nearest date first, with a user weight per exam.
  4. A date passing archives the exam row to the history with its final attempt stats.
- **Data:** Weights on the exam date row; reads plan outputs.
- **API and events:** Prep plan route (existing `planExamPrep`) per exam; combined view route.
- **UI:** Exams overview; per-exam plan pages.
- **Repo placement:** `packages/core/src/exam-prep/` (existing) with a combining wrapper (new).
- **Dependencies:** ARE-080, ARE-037.
- **Acceptance:**
  - [ ] Two exams share a day's capacity by weight (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (planner verified).
- **Baseline:** [~] single-exam planning exists; combining is new.
- **Arabic and RTL:** Days-left strings are plural-sensitive (I18N-005).

### ARE-083 Exam-day timeline

- **Parent / sub-features:** ARE-082.
- **What it does:** on the exam day the app shows a simple timeline: start time, arrival reminder, allowed materials note, and the prep plan's final-day state.
- **Rules and edge cases:**
  1. The timeline uses the date's stored zone, not the device zone, so travel never shifts it (ARE-080).
  2. Reminders route through the gate (NTF-001) with the exam-countdown channel milestones (NTF-046).
  3. The materials note is free text per exam date, shown as written.
  4. After the start time passes, the timeline switches to a post-exam state offering to record the result.
- **Data:** Materials note field on the exam date row.
- **API and events:** None new.
- **UI:** Exam-day card on the dashboard and exams area.
- **Repo placement:** Exams area; notification center.
- **Dependencies:** ARE-080, NTF-046, NTF-001.
- **Acceptance:**
  - [ ] The card switches state at the start instant (unit test).
- **Test plan:** Unit; UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card strings are catalog entries; Hijri label optional (CAL-003).

### ARE-084 Result recording for external exams

- **Parent / sub-features:** ARE-083.
- **What it does:** after a real exam the learner records the outcome (score or pass state) so the history closes the loop against predicted readiness.
- **Rules and edge cases:**
  1. Recording is manual and optional; nothing scrapes or imports official results.
  2. The record links the exam date and, when present, the practice attempts under its profile.
  3. The analytics view (ARE-057) can show predicted versus actual as a personal calibration, labeled as one data point, not a statistic.
  4. The record is private to the learner unless they share it into a workspace.
- **Data:** Outcome fields on the exam date row (score text, passed boolean, recordedAt).
- **API and events:** Exam date handlers.
- **UI:** Post-exam prompt (ARE-083) and the exams history.
- **Repo placement:** Exam date repo.
- **Dependencies:** ARE-057, ARE-083.
- **Acceptance:**
  - [ ] The record renders beside attempts without altering them (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-085 Opt-in observance-aware planning

- **Parent / sub-features:** ARE-082.
- **What it does:** a learner can mark periods (for example fasting days or observance days) where planned study load should drop; fully opt-in, never inferred.
- **Rules and edge cases:**
  1. The learner picks dates and a load factor (for example half load); nothing is suggested from calendar, region or religion (lane rule 9).
  2. The prep planner multiplies per-day capacity by the factor on those days (PrepOptions perDay exists, verified).
  3. The dates display on the plan so the learner sees the effect.
  4. Deleting the period recomputes future days only.
- **Data:** Period rows similar to streak_pauses (CAL-005) with a load factor.
- **API and events:** Prep plan route reads the periods.
- **UI:** Period editor in study planning settings.
- **Repo placement:** Exam-prep planner (existing) with the capacity input (new).
- **Dependencies:** ARE-082, CAL-005.
- **Acceptance:**
  - [ ] A half-load day plans half the reviews (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; lane rule 9.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
