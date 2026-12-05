# 08.110 Ambient focus: the journal beside the record

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/habits.ts` and `apps/worker/src/study-room.ts`. The record view is AMB-9100; a session's note is AMB-9500.

### AMB-10900 A journal entry for a day

- **Parent / sub-features:** child of AMB-9100, children AMB-10900.1 (the entry), AMB-10900.2 (where it lives), AMB-10900.3 (limits)
- **What it does:** Gives a user one place per day for their own words, kept apart from the sessions.
- **Rules and edge cases:**
  - 1. A journal entry belongs to one day and holds at most two thousand characters, and the app keeps one entry per day.
  - 2. The entry sits on its own screen, reached from the record, and never inside a session's line.
  - 3. The app never creates an entry on its own and never opens a blank entry in front of a user.
  - 4. An entry saves as the user writes, and the app never asks the user to save it.
  - 5. A day with no entry draws no entry line in the record, on the rule in AMB-9500 for a session's note.
  - 6. The app never fills an entry from a page, a task or a session's note, and the user types every word.
  - 7. An entry keeps its day even when the user writes it after midnight, since the day is chosen rather than taken from the clock.
- **Data:** journal.
- **API and events:** none.
- **UI:** the journal screen.
- **Repo placement:** session record.
- **Dependencies:** AMB-9100.
- **Acceptance:**
  - [ ] One entry per day.
  - [ ] Two thousand characters.
  - [ ] Never created by the app.
  - [ ] Saves as written.
  - [ ] Day chosen, not taken from the clock.
- **Test plan:** unit (entry per day, day chosen after midnight), check the record with and without an entry.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps sessions and no journal store exists.
- **Arabic and RTL:** The entry takes the direction of the text the user types.

### AMB-10901 A journal entry and a session's note

- **Parent / sub-features:** child of AMB-10900, children AMB-10901.1 (kept apart), AMB-10901.2 (the record), AMB-10901.3 (limits)
- **What it does:** Keeps a day's words and a session's note from being mistaken for each other.
- **Rules and edge cases:**
  - 1. A journal entry and a session's note are separate stores, and the app never copies one into the other.
  - 2. A session's note draws on the session's line and an entry draws on the journal screen, and neither shows in the other's place.
  - 3. The app never moves a note into the journal and never offers to.
  - 4. Deleting a session leaves the day's entry as it was, and deleting an entry leaves the sessions as they were.
  - 5. The app never summarises an entry into a session's note and never counts an entry's words.
  - 6. A day with an entry and no sessions draws the entry in the journal and an empty day in the record.
  - 7. The app never searches both at once and offers no search across a week's entries.
- **Data:** journal, session notes.
- **API and events:** none.
- **UI:** the journal screen, the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-10900.
- **Acceptance:**
  - [ ] Separate stores.
  - [ ] Each in its own place.
  - [ ] No moving between them.
  - [ ] Deleting one leaves the other.
  - [ ] No combined search.
- **Test plan:** unit (delete a session with an entry on its day), check both screens.
- **Sources:** our design.
- **Baseline:** `[ ]` no journal store and no session note exist.
- **Arabic and RTL:** Direction follows the text.

### AMB-10902 A journal entry in another language

- **Parent / sub-features:** child of AMB-10900, children AMB-10902.1 (direction), AMB-10902.2 (numbers), AMB-10902.3 (limits)
- **What it does:** Keeps an entry readable when the user writes in a language that runs right to left.
- **Rules and edge cases:**
  - 1. An entry takes the direction of the text the user types, and the app never forces the app's own direction on it.
  - 2. An entry that mixes Arabic and English keeps each run as the user wrote it, and the app never reorders the runs.
  - 3. The app never adds a direction mark to an entry's words.
  - 4. Digits in an entry are drawn as the user typed them, and the app never converts between Arabic and Western forms.
  - 5. The day's name above the entry follows the device's language, not the entry's.
  - 6. The app never translates an entry and never offers to.
  - 7. The character count counts the same in either language.
- **Data:** journal.
- **API and events:** none.
- **UI:** the journal screen.
- **Repo placement:** session record.
- **Dependencies:** AMB-10900.
- **Acceptance:**
  - [ ] Direction from the text.
  - [ ] Mixed runs kept.
  - [ ] No direction marks.
  - [ ] Digits as typed.
  - [ ] Day name in the device's language.
- **Test plan:** unit (entry in each language and one mixed), visual check of both.
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no journal store exists.
- **Arabic and RTL:** This entry is the direction case.

### AMB-10903 A journal entry shared or taken out

- **Parent / sub-features:** child of AMB-10900, children AMB-10903.1 (sharing), AMB-10903.2 (export), AMB-10903.3 (limits)
- **What it does:** Keeps an entry the user's own, and out of every share and export the app offers.
- **Rules and edge cases:**
  - 1. An entry is never shared with another person, and the app offers no control that would share one.
  - 2. An entry is not part of the record's export, on the rule in AMB-9803.
  - 3. The app never shows an entry to a person the user shares a page with and never puts one into a page.
  - 4. The app never sends an entry to a service and never uses it to sort or summarise the record.
  - 5. A user cannot print an entry, and the app's print path covers pages only, on the rule in DSG-9500.
  - 6. An entry is deleted with the user's own action only, and the app never removes one for being old.
  - 7. The app never counts entries and never reports how many days hold one.
- **Data:** journal.
- **API and events:** none.
- **UI:** the journal screen.
- **Repo placement:** session record.
- **Dependencies:** AMB-10900.
- **Acceptance:**
  - [ ] Never shared.
  - [ ] Not exported.
  - [ ] Never put into a page.
  - [ ] Not printable.
  - [ ] Never removed for age.
- **Test plan:** check the export's fields, unit (share paths).
- **Sources:** our design.
- **Baseline:** `[ ]` no journal store exists.
- **Arabic and RTL:** Direction follows the text.

### AMB-10904 What the journal does not become

- **Parent / sub-features:** child of AMB-10900, children AMB-10904.1 (no prompts), AMB-10904.2 (no streaks), AMB-10904.3 (limits)
- **What it does:** Keeps the journal a place to write and not a habit the app keeps for the user.
- **Rules and edge cases:**
  - 1. The app never prompts a user to write and never sends a reminder about the journal.
  - 2. The app never counts consecutive days of entries and never shows a streak.
  - 3. The app never marks a day as missed and never shows which days have no entry.
  - 4. The app never suggests what to write and never offers a template or a question.
  - 5. The app never grades an entry and never counts its words as progress.
  - 6. No copy calls the journal a diary with a streak or a practice.
  - 7. The help states in one sentence that the journal holds one entry per day in the user's own words.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10900.
- **Acceptance:**
  - [ ] No prompts.
  - [ ] No streaks.
  - [ ] No missed day marks.
  - [ ] No suggestions.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no prompt or streak path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no journal store exists.
- **Arabic and RTL:** The sentence is translated.
