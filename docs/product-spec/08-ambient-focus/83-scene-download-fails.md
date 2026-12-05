# 08.83 Ambient focus: a scene that will not download

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from the scene load path and the local store. Everything below is our design unless a Sources line says otherwise. Scenes are AMB-5000s and the audio engine is AMB-4700; this covers a download that fails.

### AMB-8100 A scene download that stops

- **Parent / sub-features:** child of AMB-5000, children AMB-8100.1 (message), AMB-8100.2 (state), AMB-8100.3 (limits)
- **What it does:** Says a scene did not arrive, since a scene that is not there looks like a missing feature.
- **Rules and edge cases:**
  - 1. A scene that fails to download states that it could not be added and offers to try again.
  - 2. The scene does not appear in the scene list, and no partial scene is offered.
  - 3. Nothing is left on the device after a failed download.
  - 4. The app never adds a silent scene in place of the one that failed.
  - 5. A test asserts the message and the retry.
  - 6. A test asserts the scene is not listed.
  - 7. A test asserts nothing is left behind.
- **Data:** download state.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene load.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Message and retry.
  - [ ] Not listed.
  - [ ] Nothing left behind.
  - [ ] No silent substitute.
- **Test plan:** integration (failed download), unit (cleanup).
- **Sources:** our design.
- **Baseline:** `[ ]` no failure rule.
- **Arabic and RTL:** The message is translated.

### AMB-8101 Trying the download again

- **Parent / sub-features:** child of AMB-8100, children AMB-8101.1 (retry), AMB-8101.2 (no auto), AMB-8101.3 (limits)
- **What it does:** Lets a user retry once, without the app retrying behind their back.
- **Rules and edge cases:**
  - 1. Retry starts the download once more from the beginning, and it never resumes a part.
  - 2. The app never retries on its own and has no timed retry.
  - 3. After three failures the message states that the scene could not be added and offers no further retry for that scene.
  - 4. The failure count resets when the app is opened again.
  - 5. A test asserts retry starts from the beginning.
  - 6. A test asserts no automatic retry.
  - 7. A test asserts retry is gone after three failures.
- **Data:** failure count.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene load.
- **Dependencies:** AMB-8100.
- **Acceptance:**
  - [ ] Retry from the start.
  - [ ] No automatic retry.
  - [ ] Gone after three.
  - [ ] Count resets on open.
- **Test plan:** unit (count), integration (retry).
- **Sources:** our design.
- **Baseline:** `[ ]` no retry rule.
- **Arabic and RTL:** The message is translated.

### AMB-8102 A session running when a scene fails

- **Parent / sub-features:** child of AMB-8100, children AMB-8102.1 (session), AMB-8102.2 (record), AMB-8102.3 (limits)
- **What it does:** Keeps a download problem from ending a session the user started.
- **Rules and edge cases:**
  - 1. A scene download that fails while a session runs leaves the session as it was, playing the scene it started with.
  - 2. The session records the minutes it ran, and the failure is not mentioned in the record.
  - 3. The app never switches the running session to another scene because a download failed.
  - 4. The failure message appears in the scene list and never over the session screen.
  - 5. A test asserts the session keeps playing.
  - 6. A test asserts the record is unaffected.
  - 7. A test asserts no scene switch.
- **Data:** session state.
- **API and events:** none.
- **UI:** the session screen and scene list.
- **Repo placement:** scene load, session code.
- **Dependencies:** AMB-8100.
- **Acceptance:**
  - [ ] Session unaffected.
  - [ ] Record clean.
  - [ ] No switch.
  - [ ] Message only in the list.
- **Test plan:** integration (fail mid session), unit (no switch).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a running session.
- **Arabic and RTL:** Not applicable.

### AMB-8103 A scene that downloads but will not play

- **Parent / sub-features:** child of AMB-8100, children AMB-8103.1 (broken), AMB-8103.2 (remove), AMB-8103.3 (limits)
- **What it does:** Handles a scene that arrives and cannot be played, which is a different failure from a download.
- **Rules and edge cases:**
  - 1. A scene that downloads and will not play is marked in the list as unable to play, and it is not offered for a session.
  - 2. The mark is separate from the download failure message and the two never appear together.
  - 3. The user can remove the scene, and the removal asks nothing.
  - 4. The app never plays part of a broken scene and never falls back to another scene.
  - 5. A test asserts the mark.
  - 6. A test asserts the scene is not offered for a session.
  - 7. A test asserts no fallback.
- **Data:** scene state.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene load.
- **Dependencies:** AMB-8100.
- **Acceptance:**
  - [ ] Marked unable to play.
  - [ ] Not offered.
  - [ ] Removable.
  - [ ] No fallback.
- **Test plan:** unit (mark), integration (broken scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a broken scene.
- **Arabic and RTL:** The mark is translated.

### AMB-8104 What a failed download does not do

- **Parent / sub-features:** child of AMB-8100, children AMB-8104.1 (no report), AMB-8104.2 (wording), AMB-8104.3 (limits)
- **What it does:** Keeps a failure from being reported or blamed on the user.
- **Rules and edge cases:**
  - 1. A failed download sends no report and writes no record beyond the local log.
  - 2. The local log holds the scene's name and the time, and no content.
  - 3. No copy blames the user's connection, their device or their storage.
  - 4. The help states that a scene that fails to download leaves nothing on the device, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no network call on failure.
  - 7. A test asserts no blame string exists.
- **Data:** local log.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8100.
- **Acceptance:**
  - [ ] Nothing sent.
  - [ ] Log holds no content.
  - [ ] No blame.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no network).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
