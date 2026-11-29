# 08.174 Ambient focus: a prompt in the journal

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The journal beside the record is AMB-11000 and a note on a session is AMB-9600. Journal entries are stored through `packages/db/src/repos/focus-extras.ts`.

### AMB-17400 A prompt in the journal

- **Parent / sub-features:** child of AMB-11000, children AMB-17400.1 (the prompt), AMB-17400.2 (the entry), AMB-17400.3 (limits)
- **What it does:** Offers a question to help a user write an entry, without writing any of it for them.
- **Rules and edge cases:**
  - 1. A prompt appears above the entry and the app never puts its own words into the entry.
  - 2. The app never repeats a prompt the user has answered in an earlier entry.
  - 3. The app never asks a question about a session that did not run.
  - 4. The app keeps the user's own text and the app never edits it.
  - 5. The app never sends the entry's text anywhere to choose a prompt, on the rule in AMB-3800.
  - 6. The app never shows a line about a prompt.
  - 7. The app keeps the prompt out of the saved entry and the app never shows it beside the text later.
- **Data:** none stored for prompts.
- **API and events:** none.
- **UI:** the journal; states: prompt shown, entry empty, entry written.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, journal screen (path unknown at 37105ab).
- **Dependencies:** AMB-11000, AMB-9600, AMB-3800.
- **Acceptance:**
  - [ ] Prompt above the entry.
  - [ ] No words added.
  - [ ] No repeat of an answered prompt.
  - [ ] Entry kept.
  - [ ] Prompt not saved.
- **Test plan:** unit (prompt choice), manual script (write two entries and compare their prompts).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds notes at commit 37105ab and no rule covers a prompt.
- **Arabic and RTL:** The prompt follows the entry's direction and the app never flips the user's text.

### AMB-17401 A prompt the user dismisses

- **Parent / sub-features:** child of AMB-17400, children AMB-17401.1 (the dismissal), AMB-17401.2 (the entry), AMB-17401.3 (limits)
- **What it does:** Removes a prompt for good when the user does not want it.
- **Rules and edge cases:**
  - 1. A dismissed prompt leaves the entry and the app never shows it again in that entry.
  - 2. The app keeps the entry's own text and the app never clears it for a dismissal.
  - 3. The app never shows a different prompt in the same place to replace it.
  - 4. The app never asks the user why they dismissed it.
  - 5. The app keeps the dismissal for that entry and the app never applies it to the user's other entries.
  - 6. The app never shows a line after a dismissal.
  - 7. The app keeps the entry saveable with no text and the app never blocks a save.
- **Data:** none.
- **API and events:** none.
- **UI:** the journal; states: prompt shown, dismissed.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-17400, AMB-9600.
- **Acceptance:**
  - [ ] Prompt gone.
  - [ ] Text kept.
  - [ ] No replacement prompt.
  - [ ] No question asked.
  - [ ] Save works.
- **Test plan:** unit (dismiss a prompt), manual script (dismiss a prompt and save the entry).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a dismissed prompt at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17402 A prompt after a week with no entries

- **Parent / sub-features:** child of AMB-17400, children AMB-17402.1 (the return), AMB-17402.2 (the words), AMB-17402.3 (limits)
- **What it does:** Keeps a returning user from being asked about the week they missed.
- **Rules and edge cases:**
  - 1. A user who comes back after a week with no entries sees one prompt about today and the app never asks about the days they missed, on the rule in AMB-14200.
  - 2. The app never lists the days without entries.
  - 3. The app never marks those days in the record.
  - 4. The app keeps the user's habit streaks as they were, on the rule in AMB-11900.
  - 5. The app never shows a line about time away.
  - 6. The app keeps the user's own entry from before the week and the app never edits it.
  - 7. The app never counts the days away as breaks in a streak.
- **Data:** none.
- **API and events:** none.
- **UI:** the journal; states: first entry after a gap.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-17400, AMB-14200, AMB-11900.
- **Acceptance:**
  - [ ] One prompt about today.
  - [ ] No list of missed days.
  - [ ] Streaks kept.
  - [ ] No line shown.
  - [ ] Older entries kept.
- **Test plan:** unit (return after a gap), manual script (skip a week and open the journal).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a prompt after a gap at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17403 A prompt in a language the app has no translation for

- **Parent / sub-features:** child of AMB-17400, children AMB-17403.1 (the language), AMB-17403.2 (the entry), AMB-17403.3 (limits)
- **What it does:** Keeps a prompt readable in the app's own language and never in a half translated one.
- **Rules and edge cases:**
  - 1. A prompt is written in the app's own language and the app never shows a half translated prompt, on the rule in AMB-16300.
  - 2. The app never shows a prompt in a language the user did not choose.
  - 3. The app keeps the user's entry in the user's own language and the app never translates it.
  - 4. The app keeps the prompt's own direction and the app never flips it for the entry's.
  - 5. The app never shows a key instead of a prompt.
  - 6. The app never shows a line about a prompt's language.
  - 7. The app keeps the user's own numbers and times in the entry as typed, on the rule in AMB-5200.
- **Data:** none.
- **API and events:** none.
- **UI:** the journal; states: prompt shown.
- **Repo placement:** web app strings (path unknown).
- **Dependencies:** AMB-17400, AMB-16300, AMB-5200.
- **Acceptance:**
  - [ ] Prompt in the app's language.
  - [ ] Entry not translated.
  - [ ] Direction kept.
  - [ ] No key shown.
  - [ ] Numbers kept.
- **Test plan:** copy review, manual script (open the journal in a fallen back language).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a prompt's language at commit 37105ab.
- **Arabic and RTL:** A prompt in a right to left language sits above the entry with its own direction.

### AMB-17404 What a prompt never does

- **Parent / sub-features:** child of AMB-17400, children AMB-17404.1 (no writing), AMB-17404.2 (no report), AMB-17404.3 (limits)
- **What it does:** Keeps a prompt from writing an entry, judging one or reporting the user.
- **Rules and edge cases:**
  - 1. A prompt never writes the entry and the app never offers words to insert.
  - 2. The app never judges an entry's length or its mood.
  - 3. The app never reports what a user wrote and never counts entries by prompt.
  - 4. The app never tells a focus partner what a user wrote, on the rule in AMB-3600.
  - 5. The app never sends an entry to another service, on the rule in AMB-3800.
  - 6. The app never shows a prompt twice in one entry.
  - 7. The help states in one sentence that a prompt is only a question.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17400, AMB-3600, AMB-3800.
- **Acceptance:**
  - [ ] No words inserted.
  - [ ] No judgement.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (write an entry and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a prompt may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
