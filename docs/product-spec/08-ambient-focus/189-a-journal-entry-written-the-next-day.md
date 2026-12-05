# 08.189 Ambient focus: a journal entry written the next day

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A journal entry for a day is AMB-10900 and a prompt in the journal is AMB-17400. Journal entries are stored through `packages/db/src/repos/focus-extras.ts`.

### AMB-18900 A journal entry written the next day

- **Parent / sub-features:** child of AMB-10900, children AMB-18900.1 (the entry), AMB-18900.2 (the day), AMB-18900.3 (limits)
- **What it does:** Keeps an entry written the next day attached to the day it describes.
- **Rules and edge cases:**
  - 1. An entry written the next day sits on the day the user chose and the app never moves it to the day it was written.
  - 2. The app keeps the day's own sessions beside the entry.
  - 3. The app never fills the day with words the user did not write.
  - 4. The app never marks the day as missed when it holds an entry.
  - 5. The app never shows a line about a late entry.
  - 6. The app keeps the entry's own time of writing apart from the day it describes.
  - 7. A user who writes on two earlier days finds both entries on their own days.
- **Data:** the entry and its day.
- **API and events:** none.
- **UI:** the journal; states: entry for an earlier day.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-10900, AMB-17400.
- **Acceptance:**
  - [ ] Entry on the chosen day.
  - [ ] Sessions beside it.
  - [ ] No words added.
  - [ ] Day not marked missed.
  - [ ] Two entries on two days.
- **Test plan:** unit (entry for an earlier day), manual script (write an entry for yesterday).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` stores journal entries at commit 37105ab and no rule covers an entry written the next day.
- **Arabic and RTL:** The entry follows the user's own direction.

### AMB-18901 A day the app no longer offers

- **Parent / sub-features:** child of AMB-18900, children AMB-18901.1 (the day), AMB-18901.2 (the entry), AMB-18901.3 (limits)
- **What it does:** Keeps a user from writing on a day the app does not hold, without losing what they wrote.
- **Rules and edge cases:**
  - 1. A day the app does not offer cannot take a new entry and the app never attaches the words to another day.
  - 2. The app keeps the user's own words on the screen so they can choose another day.
  - 3. The app states the limit in one line and the app never lists the days it holds.
  - 4. The app never creates a day to hold an entry.
  - 5. The app never shows a line about a calendar.
  - 6. The app keeps the entries the user already has on their own days.
  - 7. A user who chooses a day the app holds keeps the words they typed.
- **Data:** none.
- **API and events:** none.
- **UI:** the journal; states: day not offered.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-18900.
- **Acceptance:**
  - [ ] No entry attached.
  - [ ] Words kept on screen.
  - [ ] One line about the limit.
  - [ ] No day created.
  - [ ] Words kept after choosing a day.
- **Test plan:** unit (day out of range), manual script (try to write on a day the app does not hold).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a day the app no longer offers at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### AMB-18902 A journal entry whose day has no sessions

- **Parent / sub-features:** child of AMB-18900, children AMB-18902.1 (the day), AMB-18902.2 (the entry), AMB-18902.3 (limits)
- **What it does:** Keeps an entry usable on a day the user ran nothing.
- **Rules and edge cases:**
  - 1. An entry on a day with no sessions is kept and the app never asks the user to explain the day.
  - 2. The app never shows the day as missed beside the entry, on the rule in AMB-11900.
  - 3. The app keeps the entry's own words and its own time.
  - 4. The app never adds a session to the day to fill it.
  - 5. The app never shows a line about a day without sessions.
  - 6. The app keeps the habit days around it as they were.
  - 7. A user who runs a session later that day finds the entry beside it.
- **Data:** the entry and its day.
- **API and events:** none.
- **UI:** the journal; states: no sessions.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-18900, AMB-11900.
- **Acceptance:**
  - [ ] Entry kept.
  - [ ] No question asked.
  - [ ] Day not shown as missed.
  - [ ] No session added.
  - [ ] Entry beside a later session.
- **Test plan:** unit (entry without sessions), manual script (write an entry for a day with no session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an entry on a day with no sessions at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18903 A journal entry written for a day in another language

- **Parent / sub-features:** child of AMB-18900, children AMB-18903.1 (the language), AMB-18903.2 (the entry), AMB-18903.3 (limits)
- **What it does:** Keeps an entry's own language and numbers as the user wrote them.
- **Rules and edge cases:**
  - 1. An entry written in a right to left language keeps its own direction inside the journal, on the rule in AMB-16300.
  - 2. The app never translates an entry or a day's own label into another language.
  - 3. The app keeps the user's own digits in an entry that holds numbers.
  - 4. The app never reorders an entry's words when it shows the day's own date.
  - 5. The app never shows a line about a language.
  - 6. The app keeps a day's own date in the language the user chose, on the rule in AMB-5200.
  - 7. An entry copied into another app keeps its own characters.
- **Data:** none.
- **API and events:** none.
- **UI:** the journal; states: entry in another language.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-18900, AMB-16300, AMB-5200.
- **Acceptance:**
  - [ ] Entry direction kept.
  - [ ] No translation.
  - [ ] User's digits kept.
  - [ ] Date in the chosen language.
  - [ ] Copied text keeps its characters.
- **Test plan:** unit (entry in another language), manual script (write an Arabic entry and read the day's date).
- **Sources:** research file `research/cldr-arabic-numbers-dates-bidi-04.md` and our design.
- **Baseline:** `[ ]` no rule covers an entry in another language at commit 37105ab.
- **Arabic and RTL:** Covered by the rules above; the entry never borrows the direction of the day's own label.

### AMB-18904 What a late entry never does

- **Parent / sub-features:** child of AMB-18900, children AMB-18904.1 (no move), AMB-18904.2 (no report), AMB-18904.3 (limits)
- **What it does:** Keeps a late entry from moving days, changing a habit or reaching anyone else.
- **Rules and edge cases:**
  - 1. A late entry never moves to the day it was written.
  - 2. The app never marks a habit's day because an entry was written, on the rule in AMB-16900.
  - 3. The app never reports what a user wrote or when.
  - 4. The app never tells a focus partner about an entry, on the rule in AMB-3600.
  - 5. The app never sends an entry to another service, on the rule in AMB-3800.
  - 6. The app never edits an entry the user wrote earlier.
  - 7. The help states in one sentence that an entry belongs to the day it describes.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18900, AMB-16900, AMB-3600.
- **Acceptance:**
  - [ ] Entry stays on its day.
  - [ ] No habit marked.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (write a late entry and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a late entry may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
