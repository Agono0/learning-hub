# 08.128 Ambient focus: the sound after the app closes

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's sound runs through `apps/web/src/lib/audio-engine.ts`, which carries its own stop path. A session's end is AMB-5000 and its record is AMB-9100.

### AMB-12800 A scene that plays after the app is closed

- **Parent / sub-features:** child of AMB-5000, children AMB-12800.1 (the sound), AMB-12800.2 (the record), AMB-12800.3 (limits)
- **What it does:** Stops a scene when the app closes and records the session up to that moment.
- **Rules and edge cases:**
  - 1. Closing the app stops its sound and the app never leaves a scene playing behind it.
  - 2. The session records the length its start gives up to the close, on the rule in AMB-11801.
  - 3. The app never keeps the session running after it is closed and never counts time it was not open.
  - 4. The app never asks the user to end the session before closing.
  - 5. The app never shows a warning about closing during a session.
  - 6. The app never plays a chime on the way out.
  - 7. The app never keeps a scene's sound in memory after it stops, on the rule in AMB-12000.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Sound stops.
  - [ ] Length recorded to the close.
  - [ ] No time counted while closed.
  - [ ] No warning.
  - [ ] No chime.
- **Test plan:** device check of the close, unit (session after a close).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` carries its own stop path at commit 37105ab and nothing ties it to the app closing.
- **Arabic and RTL:** Direction independent.

### AMB-12801 A tab that is closed while a session runs

- **Parent / sub-features:** child of AMB-12800, children AMB-12801.1 (the tab), AMB-12801.2 (a second tab), AMB-12801.3 (limits)
- **What it does:** Keeps a closed tab from taking a session's sound with it when another tab still has the app open.
- **Rules and edge cases:**
  - 1. A closed tab leaves a session running in another tab of the app and the app never stops it there.
  - 2. The app never keeps two tabs playing a scene at once.
  - 3. A session's time is the same in both tabs, on the rule in AMB-11700.
  - 4. The app never shows two records for one session.
  - 5. Closing the last tab stops the sound, on the rule in AMB-12800.
  - 6. The app never asks which tab should keep the session.
  - 7. The app never counts tabs.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12800.
- **Acceptance:**
  - [ ] Session survives a closed tab.
  - [ ] One tab plays.
  - [ ] Same time in both.
  - [ ] One record.
  - [ ] Last tab stops the sound.
- **Test plan:** device check with two tabs, unit (session state).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two tabs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12802 A phone that closes the app on its own

- **Parent / sub-features:** child of AMB-12800, children AMB-12802.1 (the sound), AMB-12802.2 (the words), AMB-12802.3 (limits)
- **What it does:** Keeps a session honest when the phone closes the app without the user doing it.
- **Rules and edge cases:**
  - 1. A phone that closes the app stops the sound and the app never keeps a scene playing.
  - 2. The session records the length up to the last moment the app wrote, on the rule in AMB-11801.
  - 3. The app never marks the session as interrupted and never explains the close.
  - 4. The app never offers to resume a session the phone closed.
  - 5. The app never keeps a line about the phone's own memory.
  - 6. The app never asks the user to keep the app open.
  - 7. The app never counts closes it did not make.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-12800.
- **Acceptance:**
  - [ ] Sound stops.
  - [ ] Length from what was written.
  - [ ] Not marked interrupted.
  - [ ] Nothing offered.
  - [ ] No counts.
- **Test plan:** device check with the app closed by the system.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a system close at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12803 A scene that plays on after the phone locks

- **Parent / sub-features:** child of AMB-12800, children AMB-12803.1 (the lock), AMB-12803.2 (the session), AMB-12803.3 (limits)
- **What it does:** Keeps a scene playing while the phone is locked and a session counting, without a request to stay awake.
- **Rules and edge cases:**
  - 1. A locked phone keeps a scene playing where the device allows it and the app never asks for a permission to do so.
  - 2. Where the device stops the sound at a lock, the session keeps its time and the app says nothing, on the rule in AMB-11500.
  - 3. The app never shows a line about the lock.
  - 4. The app never asks the user to keep the screen on, on the rule in AMB-11504.
  - 5. The app never restarts the sound on unlock and never plays a chime for it.
  - 6. The app never counts locks.
  - 7. A session that ends while the phone is locked records as it would have, on the rule in AMB-11501.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12800.
- **Acceptance:**
  - [ ] Sound as the device allows.
  - [ ] Time keeps counting.
  - [ ] No line about the lock.
  - [ ] No chime on unlock.
  - [ ] No counts.
- **Test plan:** device check with a locked phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a locked phone and a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12804 What a close never does

- **Parent / sub-features:** child of AMB-12800, children AMB-12804.1 (no data loss), AMB-12804.2 (no report), AMB-12804.3 (limits)
- **What it does:** Keeps a close from taking a session's record or sending anything about it.
- **Rules and edge cases:**
  - 1. A close never removes a recorded session and never changes one.
  - 2. The app never sends anything about a close anywhere.
  - 3. The app never counts closes and never reports one.
  - 4. The app never shows a line about a session that ended with the app.
  - 5. The app never keeps a copy of a session after it is recorded.
  - 6. The app never asks the user to say what happened.
  - 7. The help states in one sentence that the app's sound stops when the app closes.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12800.
- **Acceptance:**
  - [ ] Record kept.
  - [ ] Nothing sent.
  - [ ] No counts.
  - [ ] No line about it.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (record after a close).
- **Sources:** our design.
- **Baseline:** `[ ]` no close report exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
