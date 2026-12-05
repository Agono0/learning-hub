# 08.76 Ambient focus: the device restarts during a session

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from the session record code and the local store. Everything below is our design unless a Sources line says otherwise. Pausing is AMB-2000s and the record is AMB-2000s; this covers a restart the app did not choose.

### AMB-7400 A session cut off by a restart

- **Parent / sub-features:** child of AMB-2000, children AMB-7400.1 (record), AMB-7400.2 (length), AMB-7400.3 (limits)
- **What it does:** Keeps the minutes a user did before a restart, since they were worked.
- **Rules and edge cases:**
  - 1. The app writes the session's start and the minutes so far at each whole minute, so a restart loses at most the part minute.
  - 2. On the next start the app closes that session as ended by a restart, with the minutes it had.
  - 3. A session closed this way is never counted as completed, and it is never counted as abandoned either.
  - 4. The record states that the session ended when the app closed unexpectedly.
  - 5. A test asserts the record holds the minutes up to the last whole minute.
  - 6. A test asserts it is not counted as completed.
  - 7. A test asserts the reason is recorded.
- **Data:** session record, minute marks.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code, local store.
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Minutes kept to the whole minute.
  - [ ] Closed on next start.
  - [ ] Not completed or abandoned.
  - [ ] Reason recorded.
- **Test plan:** integration (kill then start), unit (minute marks).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an interrupted session.
- **Arabic and RTL:** The record line is translated.

### AMB-7401 Starting again after a restart

- **Parent / sub-features:** child of AMB-7400, children AMB-7401.1 (offer), AMB-7401.2 (no auto), AMB-7401.3 (limits)
- **What it does:** Offers to resume the length the user set without starting anything on its own.
- **Rules and edge cases:**
  - 1. On the first start after an interrupted session the app offers to start a new session of the same length and scene.
  - 2. The app never starts a session on its own at launch, and the offer needs one action.
  - 3. Declining the offer leaves the app on the normal screen, and the offer does not come back for that interruption.
  - 4. The new session is a separate record from the interrupted one.
  - 5. A test asserts the offer appears once.
  - 6. A test asserts no session starts without the action.
  - 7. A test asserts the two records are separate.
- **Data:** last session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code.
- **Dependencies:** AMB-7400.
- **Acceptance:**
  - [ ] Offer once.
  - [ ] Never auto start.
  - [ ] Declining is final.
  - [ ] Separate records.
- **Test plan:** integration (restart), unit (offer state).
- **Sources:** our design.
- **Baseline:** `[ ]` no resume offer.
- **Arabic and RTL:** The offer is translated.

### AMB-7402 A restart in the middle of a break

- **Parent / sub-features:** child of AMB-7400, children AMB-7402.1 (break), AMB-7402.2 (next), AMB-7402.3 (limits)
- **What it does:** Handles a restart during a break, since a break is part of the session habit.
- **Rules and edge cases:**
  - 1. A restart during a break closes the break at the last whole minute and records it as ended by the restart.
  - 2. No new session starts after the restart unless the user starts one.
  - 3. The break's record is separate from the session's record.
  - 4. The app never merges a break into the session's minutes.
  - 5. A test asserts the break is closed with its minutes.
  - 6. A test asserts nothing starts automatically.
  - 7. A test asserts the break and the session are separate records.
- **Data:** break record.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code.
- **Dependencies:** AMB-7400.
- **Acceptance:**
  - [ ] Break closed.
  - [ ] Nothing auto starts.
  - [ ] Separate records.
  - [ ] Never merged.
- **Test plan:** integration (restart in a break), unit (records).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a break.
- **Arabic and RTL:** Not applicable.

### AMB-7403 A restart during a session the user left running

- **Parent / sub-features:** child of AMB-7400, children AMB-7403.1 (no guess), AMB-7403.2 (offer), AMB-7403.3 (limits)
- **What it does:** Keeps the app from deciding how long a user was away, since it cannot know.
- **Rules and edge cases:**
  - 1. The app never fills the gap between the last minute mark and the restart with minutes.
  - 2. The record's length is the minutes marked and no more.
  - 3. The app states in the record that the length is what was marked before the restart.
  - 4. The app never asks the user to say how long they worked.
  - 5. A test asserts the gap is not filled.
  - 6. A test asserts the length equals the marks.
  - 7. A test asserts no question is asked.
- **Data:** session record.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code.
- **Dependencies:** AMB-7400.
- **Acceptance:**
  - [ ] Gap never filled.
  - [ ] Length is the marks.
  - [ ] Stated in the record.
  - [ ] Nothing asked.
- **Test plan:** unit (gap), integration (record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a gap.
- **Arabic and RTL:** The record line is translated.

### AMB-7404 What a restart does not do

- **Parent / sub-features:** child of AMB-7400, children AMB-7404.1 (no loss), AMB-7404.2 (wording), AMB-7404.3 (limits)
- **What it does:** Keeps a restart from costing a user their records or their settings.
- **Rules and edge cases:**
  - 1. A restart never clears records, notes, settings or installed packs.
  - 2. The app never offers to repair, reset or clean the local store after a restart.
  - 3. No copy says a session was lost, and none says the app crashed.
  - 4. The app never asks the user to send a report about the restart.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts records and settings survive a restart.
  - 7. A test asserts no repair or reset path exists.
- **Data:** local store.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** local store.
- **Dependencies:** AMB-7400.
- **Acceptance:**
  - [ ] Nothing cleared.
  - [ ] No repair offer.
  - [ ] Not called a crash.
  - [ ] No report ask.
- **Test plan:** integration (restart), unit (no reset path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.
