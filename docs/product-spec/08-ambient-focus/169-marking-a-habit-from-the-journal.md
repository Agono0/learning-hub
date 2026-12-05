# 08.169 Ambient focus: marking a habit from the journal

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A habit day left unmarked is AMB-11900 and the journal beside the record is AMB-11000. Habits are read through `packages/db/src/repos/habits.ts`.

### AMB-16900 Marking a habit from the journal

- **Parent / sub-features:** child of AMB-11900, children AMB-16900.1 (the mark), AMB-16900.2 (the journal), AMB-16900.3 (limits)
- **What it does:** Lets a user mark a habit's day from the journal without leaving what they were writing.
- **Rules and edge cases:**
  - 1. A mark made from the journal is the same mark as one made on the habit screen and the app never keeps two kinds.
  - 2. The app keeps the user's place in the journal and the app never closes it for a mark.
  - 3. The app marks the day the journal entry belongs to and the app never marks today when the entry is for another day, on the rule in AMB-12900.
  - 4. The app never marks a habit the user deleted, on the rule in AMB-16100.
  - 5. The app shows the mark at once and the app never waits for a save.
  - 6. The app never shows a line about a mark.
  - 7. The app counts the mark in the habit's streak and its week's total and the app never counts it twice, on the rule in AMB-13700.
- **Data:** habit_days rows per habit and day.
- **API and events:** POST `/api/habits/:id/days` with the day.
- **UI:** the journal; states: unmarked, marked.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`, core habits `packages/core/src/habits.ts`.
- **Dependencies:** AMB-11900, AMB-11000, AMB-12900.
- **Acceptance:**
  - [ ] Same mark as the habit screen.
  - [ ] Journal place kept.
  - [ ] Correct day marked.
  - [ ] Shown at once.
  - [ ] Counted once.
- **Test plan:** unit (mark from the journal), manual script (mark a habit while writing a journal entry).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` holds habit days at commit 37105ab and no rule covers marking one from the journal.
- **Arabic and RTL:** Direction independent.

### AMB-16901 A mark taken back from the journal

- **Parent / sub-features:** child of AMB-16900, children AMB-16901.1 (the undo), AMB-16901.2 (the streak), AMB-16901.3 (limits)
- **What it does:** Removes a mark made by mistake without leaving the day counted.
- **Rules and edge cases:**
  - 1. Taking a mark back leaves the day unmarked and the app never keeps it in the streak, on the rule in AMB-11900.
  - 2. The app lowers the week's total for the mark and the app never leaves it counted, on the rule in AMB-13700.
  - 3. The app never asks the user to confirm taking a mark back.
  - 4. The app keeps the journal entry the mark was made in and the app never edits it.
  - 5. The app never removes a session that ran on that day, on the rule in AMB-13200.
  - 6. The app never shows a line after a mark is taken back.
  - 7. The app keeps the user's place in the journal.
- **Data:** habit_days row removed.
- **API and events:** DELETE `/api/habits/:id/days/:day`.
- **UI:** the journal; states: marked, unmarked.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-16900, AMB-11900, AMB-13700.
- **Acceptance:**
  - [ ] Day unmarked.
  - [ ] Total lowered.
  - [ ] No confirmation asked.
  - [ ] Entry kept.
  - [ ] No line shown.
- **Test plan:** unit (take a mark back), manual script (mark a habit from the journal and take it back).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers taking a mark back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16902 A mark on a day with two journal entries

- **Parent / sub-features:** child of AMB-16900, children AMB-16902.1 (the entries), AMB-16902.2 (the day), AMB-16902.3 (limits)
- **What it does:** Keeps one mark per habit and day however many journal entries the day has.
- **Rules and edge cases:**
  - 1. Two journal entries on one day mark a habit once and the app never marks it twice, on the rule in AMB-12900.
  - 2. The app shows the mark in both entries and the app never shows one entry as unmarked.
  - 3. The app keeps each entry's own text and its time.
  - 4. The app never merges the two entries for a mark.
  - 5. The app never counts the mark twice in the week's total, on the rule in AMB-13700.
  - 6. The app never shows a line about two entries.
  - 7. The app keeps the mark when one of the two entries is deleted.
- **Data:** habit_days one row per habit and day.
- **API and events:** the second mark is a no-op.
- **UI:** the journal; states: one entry, two entries.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-16900, AMB-12900, AMB-13700.
- **Acceptance:**
  - [ ] Marked once.
  - [ ] Shown in both entries.
  - [ ] Entries kept apart.
  - [ ] Counted once.
  - [ ] Mark kept after a delete.
- **Test plan:** unit (two entries one day), manual script (write two entries and mark a habit in both).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two entries on one day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16903 A mark made while offline

- **Parent / sub-features:** child of AMB-16900, children AMB-16903.1 (the wait), AMB-16903.2 (the day), AMB-16903.3 (limits)
- **What it does:** Keeps a mark made with no connection until it can be sent, without losing the day.
- **Rules and edge cases:**
  - 1. A mark made offline shows at once and is sent when the device is back online and the app never loses it.
  - 2. The app keeps the mark's own day and never moves it to the day it was sent, on the rule in AMB-12900.
  - 3. The app never shows the mark as failed while it waits.
  - 4. The app never marks the same day twice when the mark is sent twice.
  - 5. The app keeps the journal entry's text offline and the app never loses it, on the rule in AMB-2300.
  - 6. The app never shows a line about a waiting mark.
  - 7. The app counts the mark in the streak once it is sent and the app never counts it while it waits, on the rule in AMB-13700.
- **Data:** habit_days written when the device is back online.
- **API and events:** the mark is queued and sent later.
- **UI:** the journal; states: waiting, sent.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-16900, AMB-2300, AMB-12900.
- **Acceptance:**
  - [ ] Shown at once.
  - [ ] Sent later.
  - [ ] Day kept.
  - [ ] Not marked twice.
  - [ ] Counted once.
- **Test plan:** unit (offline mark), manual script (mark a habit with the network off, then reconnect).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an offline mark at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16904 What a journal mark never does

- **Parent / sub-features:** child of AMB-16900, children AMB-16904.1 (no edit), AMB-16904.2 (no report), AMB-16904.3 (limits)
- **What it does:** Keeps a mark from editing the journal, marking another day or reporting the user.
- **Rules and edge cases:**
  - 1. A mark never edits the journal entry's text and the app never adds words to it.
  - 2. The app never marks a habit for a day the user did not choose, on the rule in AMB-12900.
  - 3. The app never marks more than one habit from one tap.
  - 4. The app never reports marks and never counts how many a user makes from the journal.
  - 5. The app never tells a focus partner that a habit was marked, on the rule in AMB-3600.
  - 6. The app never marks a day in the future.
  - 7. The help states in one sentence that a mark from the journal counts the same as any other.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16900, AMB-12900, AMB-3600.
- **Acceptance:**
  - [ ] No edit to the entry.
  - [ ] Only the chosen day.
  - [ ] One habit per tap.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (mark a habit from the journal and read the entry).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a journal mark may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
