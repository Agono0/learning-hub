# 08.142 Ambient focus: coming back after a week away

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The record is AMB-9100 and the week's total is AMB-13700. Habits are counted in `packages/core/src/habits.ts` and the screen before a session is AMB-12700.

### AMB-14200 The app opened after a week away

- **Parent / sub-features:** child of AMB-12700, children AMB-14200.1 (the screen), AMB-14200.2 (the record), AMB-14200.3 (limits)
- **What it does:** Opens on the same screen a daily user sees, without a welcome back message or a summary of the missed days.
- **Rules and edge cases:**
  - 1. The app opened after a week away shows the screen a daily user sees and the app never shows a welcome back screen.
  - 2. The app never shows how many days passed since the last session.
  - 3. The record keeps every session from before the gap and the app never clears it.
  - 4. The app never marks the gap in the record and never draws an empty stretch.
  - 5. A habit's count after a gap follows its own rule, on the rule in AMB-11300, and the app never resets it for a gap.
  - 6. The app never asks the user why they were away.
  - 7. The app never shows a line about the time away.
- **Data:** none beyond the record the app holds.
- **API and events:** none.
- **UI:** the screen before a session; states: after a gap, after a day.
- **Repo placement:** core focus module (new), web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-12700, AMB-9100, AMB-11300.
- **Acceptance:**
  - [ ] Same screen as a daily user.
  - [ ] No day count.
  - [ ] Record kept.
  - [ ] No gap drawn.
  - [ ] Habit count per its own rule.
- **Test plan:** unit (screen state after a gap), manual script (set the device clock a week ahead, open the app).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` draws the session widgets at commit 37105ab and carries no rule for a return after a gap.
- **Arabic and RTL:** Direction independent.

### AMB-14201 A scene the user last used a week ago

- **Parent / sub-features:** child of AMB-14200, children AMB-14201.1 (the scene), AMB-14201.2 (the list), AMB-14201.3 (limits)
- **What it does:** Keeps the scene the user last chose ready to start again, without the app picking a new one for them.
- **Rules and edge cases:**
  - 1. A scene the user last used a week ago is still the one the start screen offers and the app never picks another.
  - 2. The app never marks that scene as old or as a favourite.
  - 3. A scene the user hid stays hidden after the gap and the app never brings it back, on the rule in AMB-14100.
  - 4. The app never changes the scene because the app was updated during the gap.
  - 5. The scene list keeps its order through the gap and the app never reorders it by recent use.
  - 6. The app never shows a line about the last scene.
  - 7. A session started after a gap plays the scene the user chose before it.
- **Data:** sessions.scene_id of the last session read for the start screen.
- **API and events:** none.
- **UI:** the screen before a session; states: last scene ready, last scene hidden.
- **Repo placement:** core focus module, web component `apps/web/src/components/SoundscapeBar.tsx`.
- **Dependencies:** AMB-14200, AMB-14100, AMB-13300.
- **Acceptance:**
  - [ ] Last scene offered.
  - [ ] No mark on it.
  - [ ] Hidden scene stays hidden.
  - [ ] Order kept.
  - [ ] No line shown.
- **Test plan:** unit (last scene read), manual script (run a session, wait a week, open the app).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a last used scene exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14202 A habit after a week away

- **Parent / sub-features:** child of AMB-14200, children AMB-14202.1 (the count), AMB-14202.2 (the words), AMB-14202.3 (limits)
- **What it does:** Keeps a habit's own count honest after a gap, without a broken streak message or a fresh start.
- **Rules and edge cases:**
  - 1. A habit's count after a week away follows the rule in `packages/core/src/habits.ts` and the app never resets it to zero.
  - 2. The app never shows a message about a broken streak.
  - 3. The app never offers the user a fresh start and never asks them to set the habit again.
  - 4. A habit's own day is still the day the user marks it and the app never marks a missed day for them.
  - 5. The app never fills the gap with unmarked days that count against the user.
  - 6. The app never shows a line about the gap beside a habit.
  - 7. A habit marked on the first day back counts from that mark like any other day.
- **Data:** habit marks read for the count; no new column.
- **API and events:** none.
- **UI:** the today screen; states: habit after a gap, habit marked on return.
- **Repo placement:** core habits module `packages/core/src/habits.ts`, db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-14200, AMB-11300.
- **Acceptance:**
  - [ ] Count per the habit rule.
  - [ ] No streak message.
  - [ ] No fresh start offered.
  - [ ] No missed day marked.
  - [ ] Mark on return counts.
- **Test plan:** unit (`solidifying` after a gap), copy review, manual script (mark a habit, wait a week, open the app).
- **Sources:** our design.
- **Baseline:** `[ ]` `solidifying(logDates, today)` in `packages/core/src/habits.ts` counts habit days at commit 37105ab and carries no rule for a message after a gap.
- **Arabic and RTL:** The habit's own day follows the device's calendar and its numerals follow the numbers research file.

### AMB-14203 The first session after a week away

- **Parent / sub-features:** child of AMB-14200, children AMB-14203.1 (the start), AMB-14203.2 (the end), AMB-14203.3 (limits)
- **What it does:** Runs the first session after a gap like any other, with the same length, the same scene and the same record.
- **Rules and edge cases:**
  - 1. A first session after a gap uses the length the user set last and the app never shortens it.
  - 2. The app never suggests a shorter session for a return and never shows a tip about starting small.
  - 3. The session's record keeps the same fields as any other and the app never marks it as a return.
  - 4. The app never counts the gap as time in the session.
  - 5. The week's total counts the first session back like any other, on the rule in AMB-13700.
  - 6. The app never shows a line after the first session back.
  - 7. A session that ends early after a gap records the minutes it ran and the app never pads them.
- **Data:** sessions row written as for any session.
- **API and events:** emits `focus.session.ended`.
- **UI:** the session screen; states: first session back, ended early.
- **Repo placement:** core focus module, web lib `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-14200, AMB-13700, AMB-9200.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] No tip or shorter session.
  - [ ] Record the same as any session.
  - [ ] Gap not counted.
  - [ ] No line shown.
- **Test plan:** unit (session after a gap), manual script (run a session after a gap and read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a first session after a gap exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14204 What a return never does

- **Parent / sub-features:** child of AMB-14200, children AMB-14204.1 (no message), AMB-14204.2 (no report), AMB-14204.3 (limits)
- **What it does:** Keeps a gap from becoming a message, a count or a judgement about the user's habits.
- **Rules and edge cases:**
  - 1. The app never sends a message, a push or an email about a gap.
  - 2. The app never counts gaps and never shows how many the user had.
  - 3. The app never reports a gap to a service, including the model features.
  - 4. The app never tells another person that the user was away.
  - 5. The app never changes a scene, a length or a habit because of a gap.
  - 6. The app never shows a badge for coming back.
  - 7. The help states in one sentence that the record keeps everything and a gap changes nothing.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14200.
- **Acceptance:**
  - [ ] No message.
  - [ ] Gaps not counted.
  - [ ] Nothing reported.
  - [ ] Nothing changed by a gap.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no notification path reads a gap, manual script (open the app after a gap).
- **Sources:** our design.
- **Baseline:** `[ ]` no gap rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
