# 08.127 Ambient focus: a session started by accident

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session's start is AMB-4000, its end is AMB-5000 and its record is AMB-9100. A session started from a widget is AMB-12100.

### AMB-12700 A session that starts from a tap nobody meant

- **Parent / sub-features:** child of AMB-5000, children AMB-12700.1 (the end), AMB-12700.2 (the record), AMB-12700.3 (limits)
- **What it does:** Lets a user end a session that started by mistake in one action and keeps a short one out of the record.
- **Rules and edge cases:**
  - 1. A session ended within the app's own short span leaves no record and the app never keeps a line for it.
  - 2. A session longer than that span records as any other, on the rule in AMB-9100.
  - 3. The app never asks whether the session was a mistake.
  - 4. The app never offers an undo after a session ends.
  - 5. A user who ends a session at once hears no chime and the app never plays one, on the rule in AMB-11100.
  - 6. The app never counts short sessions and never reports one.
  - 7. The app never shows a line about a session that left no record.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session record.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Short session leaves nothing.
  - [ ] Longer session records.
  - [ ] Nothing asked.
  - [ ] No undo offered.
  - [ ] No chime.
- **Test plan:** unit (session ended at once), check the record.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps sessions at commit 37105ab and carries no rule about a very short one.
- **Arabic and RTL:** Direction independent.

### AMB-12701 A session that starts when the app opens

- **Parent / sub-features:** child of AMB-12700, children AMB-12701.1 (the start), AMB-12701.2 (the words), AMB-12701.3 (limits)
- **What it does:** Keeps the app from starting a session on its own when a user opens it.
- **Rules and edge cases:**
  - 1. Opening the app never starts a session and the app never starts one without a tap.
  - 2. The app never starts a session from a shortcut that only opens a screen.
  - 3. The app never starts a session when a device is unlocked and never reacts to an unlock.
  - 4. The app never starts a session from a habit mark, on the rule in AMB-10103.
  - 5. The app never asks whether to start one on opening.
  - 6. A user who opened the app and walked away has no session and the app says nothing about it.
  - 7. The app never counts opens and never reports one.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the app shell.
- **Repo placement:** timer.
- **Dependencies:** AMB-12700.
- **Acceptance:**
  - [ ] No start on open.
  - [ ] No start from an unlock.
  - [ ] No start from a habit mark.
  - [ ] Nothing asked.
  - [ ] No counts.
- **Test plan:** unit (session state after an open), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` no open path starts a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12702 A session started twice by a double tap

- **Parent / sub-features:** child of AMB-12700, children AMB-12702.1 (the second tap), AMB-12702.2 (the record), AMB-12702.3 (limits)
- **What it does:** Keeps a second tap from starting a second session behind the first.
- **Rules and edge cases:**
  - 1. A second tap on the start action while a session runs does nothing and the app never starts another.
  - 2. The app never shows two sessions running at once, on the rule in AMB-11100.
  - 3. The app never ends the first session and starts a second from the same tap.
  - 4. The app never shows a message about the second tap.
  - 5. A user who taps twice hears one chime at the end and the app never plays two.
  - 6. The record shows one session, on the rule in AMB-9100.
  - 7. The app never counts taps on the start action.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** timer.
- **Dependencies:** AMB-12700.
- **Acceptance:**
  - [ ] Second tap ignored.
  - [ ] One session at a time.
  - [ ] No message.
  - [ ] One chime.
  - [ ] One record line.
- **Test plan:** unit (two rapid starts), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` no guard against a second start exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12703 A session that runs with the phone in a pocket

- **Parent / sub-features:** child of AMB-12700, children AMB-12703.1 (the session), AMB-12703.2 (the record), AMB-12703.3 (limits)
- **What it does:** Keeps a session started and forgotten readable when the user finds it later.
- **Rules and edge cases:**
  - 1. A session left running records its length up to the app's own limit, on the rule in AMB-11702.
  - 2. The app never trims a long session to a round figure.
  - 3. The record shows the session's own start and end times, on the rule in AMB-11701.
  - 4. The app never marks the session as forgotten and never adds a note.
  - 5. The app never removes a long session from a day's total.
  - 6. The app never asks the user whether the session really ran that long.
  - 7. The app never counts sessions left running.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-12700.
- **Acceptance:**
  - [ ] Length capped at the limit.
  - [ ] No rounding.
  - [ ] Both times shown.
  - [ ] No note.
  - [ ] Nothing asked.
- **Test plan:** unit (session left running), check a day's total.
- **Sources:** our design.
- **Baseline:** `[ ]` no long session rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12704 What an accidental session never becomes

- **Parent / sub-features:** child of AMB-12700, children AMB-12704.1 (no blame), AMB-12704.2 (no report), AMB-12704.3 (limits)
- **What it does:** Keeps a session a user did not mean from turning into a message about their habits.
- **Rules and edge cases:**
  - 1. The app never tells a user they started a session by mistake.
  - 2. The app never shows a line about a short session in a day's summary.
  - 3. The app never counts short sessions and never reports one.
  - 4. The app never marks a habit from a session, on the rule in AMB-11900.
  - 5. The app never sends a message about a session at all.
  - 6. The app never asks a user to confirm a session's length.
  - 7. The help states in one sentence that a session counts only while it runs and can be ended at any moment.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12700.
- **Acceptance:**
  - [ ] No blame.
  - [ ] Not in a summary.
  - [ ] No counts.
  - [ ] No habit mark.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check a day's summary.
- **Sources:** our design.
- **Baseline:** `[ ]` no copy about an accidental session exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
