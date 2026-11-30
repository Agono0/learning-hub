# 08.124 Ambient focus: a session that runs past midnight

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Sessions are kept in `apps/worker/src/study-room.ts` and a day's total is AMB-10100. A session's own time is AMB-11700.

### AMB-12400 A session that starts before midnight and ends after

- **Parent / sub-features:** child of AMB-10100, children AMB-12400.1 (the record), AMB-12400.2 (the totals), AMB-12400.3 (limits)
- **What it does:** Keeps one session in one place when it crosses the day's own boundary.
- **Rules and edge cases:**
  - 1. A session that crosses midnight stays one session and the app never splits it into two.
  - 2. The session belongs to the day it started and the app never shows it on both days.
  - 3. A day's total adds the session's whole length to the day it started and the app never counts part of it on the next day.
  - 4. The app never shows a session's length in two days' totals.
  - 5. The record shows the session's own start and end times, on the rule in AMB-11701.
  - 6. The app never moves a session to the next day because most of it fell there.
  - 7. The app never shows a line about a session crossing midnight.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-10100.
- **Acceptance:**
  - [ ] One session.
  - [ ] Owned by its start day.
  - [ ] Whole length in that day.
  - [ ] Never counted twice.
  - [ ] Both times shown.
- **Test plan:** unit (session across midnight), check both days' totals.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps sessions at commit 37105ab and no rule says which day a crossing session belongs to.
- **Arabic and RTL:** Times follow the device's numerals.

### AMB-12401 A day whose own boundary moved

- **Parent / sub-features:** child of AMB-12400, children AMB-12401.1 (the day), AMB-12401.2 (the totals), AMB-12401.3 (limits)
- **What it does:** Keeps the day a session counts in from changing when the device's clock or timezone changes.
- **Rules and edge cases:**
  - 1. A session's day is worked out when it starts and the app never works it out again later.
  - 2. A device that changes timezone keeps every session in the day it was recorded for.
  - 3. The app never moves an old session to a new day because the clock moved.
  - 4. A day's total never changes because the device's timezone changed.
  - 5. The app never shows two dates on one session.
  - 6. The app never asks the user which day a session belongs to.
  - 7. The app never shows a timezone on a session.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-12400.
- **Acceptance:**
  - [ ] Day fixed at the start.
  - [ ] Old sessions stay put.
  - [ ] Totals unchanged.
  - [ ] One date per session.
  - [ ] Nothing asked.
- **Test plan:** unit (session after a timezone change), check a day's total.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps sessions at commit 37105ab and carries no timezone rule.
- **Arabic and RTL:** Dates follow the device's language.

### AMB-12402 A break that crosses midnight

- **Parent / sub-features:** child of AMB-12400, children AMB-12402.1 (the break), AMB-12402.2 (the totals), AMB-12402.3 (limits)
- **What it does:** Keeps a break's own place when it crosses the day's boundary, on the same rule as a session.
- **Rules and edge cases:**
  - 1. A break that crosses midnight stays one break and belongs to the day it started.
  - 2. The app never counts a break in a day's total, on the rule in AMB-10100.
  - 3. The app never shows a break in the record as a session.
  - 4. The app never splits a break at midnight.
  - 5. A break started by hand follows the rule in AMB-11200 and counts the same way.
  - 6. The app never shows a line about a break crossing midnight.
  - 7. The app never moves a break's day after the fact.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-12400.
- **Acceptance:**
  - [ ] One break.
  - [ ] Owned by its start day.
  - [ ] Not in a total.
  - [ ] Never split.
  - [ ] No line about it.
- **Test plan:** unit (break across midnight).
- **Sources:** our design.
- **Baseline:** `[ ]` no break rule covers midnight at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12403 A session longer than a day

- **Parent / sub-features:** child of AMB-12400, children AMB-12403.1 (the length), AMB-12403.2 (the record), AMB-12403.3 (limits)
- **What it does:** Keeps a session the app cannot have run from filling a day with time.
- **Rules and edge cases:**
  - 1. A session longer than the app's own limit ends at that limit and the app never records more, on the rule in AMB-11702.
  - 2. The app never shows a day's total longer than a day, on the rule in AMB-11702.
  - 3. The app never splits a long session across days to make it fit.
  - 4. The app never shows a session with a length of zero and never keeps one.
  - 5. A session that ends at the limit shows its own end time and the app says nothing about the limit.
  - 6. The app never asks the user how long they meant to sit.
  - 7. The app never counts sessions that hit the limit.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-12400.
- **Acceptance:**
  - [ ] Capped at the limit.
  - [ ] Day never past a day.
  - [ ] Never split.
  - [ ] No zero length session.
  - [ ] No counts.
- **Test plan:** unit (session past the limit), check a day's total.
- **Sources:** our design.
- **Baseline:** `[ ]` no session length limit is enforced in `apps/worker/src/study-room.ts` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12404 What a day's boundary never does

- **Parent / sub-features:** child of AMB-12400, children AMB-12404.1 (no reset), AMB-12404.2 (no message), AMB-12404.3 (limits)
- **What it does:** Keeps midnight from ending a session or changing a user's choices.
- **Rules and edge cases:**
  - 1. Midnight never ends a running session and the app never stops one for the new day.
  - 2. The app never resets a day's total at midnight on screen while a session runs.
  - 3. The app never shows a message at midnight.
  - 4. The app never changes the scene or the volume at midnight, on the rule in AMB-12004.
  - 5. The app never starts a session for the new day on its own.
  - 6. The app never marks a habit at midnight, on the rule in AMB-11900.
  - 7. The help states in one sentence that a session belongs to the day it started.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12400.
- **Acceptance:**
  - [ ] Session not ended at midnight.
  - [ ] No message.
  - [ ] Scene unchanged.
  - [ ] No session started.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (session across midnight).
- **Sources:** our design.
- **Baseline:** `[ ]` no midnight rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
