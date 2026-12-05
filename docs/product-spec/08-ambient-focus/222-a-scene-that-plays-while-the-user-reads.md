# 08.222 Ambient focus: a scene that plays while the user reads

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user pauses is AMB-13800, a scene heard through a laptop is AMB-21600, and the session screen lives in `apps/web/src/components`.

### AMB-22200 A scene that plays while the user reads

- **Parent / sub-features:** child of AMB-13800, children AMB-22200.1 (the scene), AMB-22200.2 (the user), AMB-22200.3 (limits)
- **What it does:** Keeps a scene playing while the user reads something else, and never asks them to come back to the app to keep it going.
- **Rules and edge cases:**
  - 1. A scene keeps playing when the user opens another app and the app never stops it for that reason, on the rule in AMB-12800.
  - 2. The app never shows a notification to bring the user back.
  - 3. The app never counts the time the user spent reading elsewhere as a pause, on the rule in AMB-19704.
  - 4. A session whose length runs out while the user reads elsewhere ends as it would have, on the rule in AMB-19700.
  - 5. The app never changes the scene's own volume when the user leaves it.
  - 6. The app never ends the session because the screen is dark, on the rule in AMB-21700.
  - 7. A scene the user starts while reading elsewhere plays as any other, on the rule in AMB-22201.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: in the app, elsewhere.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for playback; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-13800.
- **Acceptance:**
  - [ ] Keeps playing.
  - [ ] No notification.
  - [ ] Not a pause.
  - [ ] Ends on time.
  - [ ] Volume kept.
- **Test plan:** unit (playback continues), manual script (start a scene then open another app).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds playback at commit 37105ab and no rule covers a scene playing while the user reads elsewhere.
- **Arabic and RTL:** Direction independent.

### AMB-22201 A scene the user starts while reading elsewhere

- **Parent / sub-features:** child of AMB-22200, children AMB-22201.1 (the start), AMB-22201.2 (the user), AMB-22201.3 (limits)
- **What it does:** Starts a scene from the widget or a shortcut while the user reads something else, and never opens the app over what they are reading.
- **Rules and edge cases:**
  - 1. A scene started from the widget plays without the app coming to the front, on the rule in AMB-12100.
  - 2. The app never opens the session screen over the user's own reading.
  - 3. The app never starts a second session when the widget is pressed twice, on the rule in AMB-12101.
  - 4. The app never shows the session's own length as a notification.
  - 5. A shortcut pressed while reading elsewhere starts one session, on the rule in AMB-10700.
  - 6. The app never changes the scene the widget starts, on the rule in AMB-12102.
  - 7. A scene started this way is recorded as any other, on the rule in AMB-19802.
- **Data:** none.
- **API and events:** none.
- **UI:** the widget; states: started elsewhere.
- **Repo placement:** the widget in `apps/web/src/components`; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-22200.
- **Acceptance:**
  - [ ] Nothing comes to the front.
  - [ ] One session.
  - [ ] No notification.
  - [ ] Scene as set.
  - [ ] Recorded once.
- **Test plan:** unit (start without opening), manual script (press the widget while reading another app).
- **Sources:** our design.
- **Baseline:** no rule covers a scene started while reading elsewhere at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22202 A scene that stops when the user puts the page down

- **Parent / sub-features:** child of AMB-22200, children AMB-22202.1 (the end), AMB-22202.2 (the user), AMB-22202.3 (limits)
- **What it does:** Keeps a scene running after the user puts their reading down, and never ends a session on its own because they stopped.
- **Rules and edge cases:**
  - 1. A scene keeps playing when the user stops reading and the app never ends the session for that reason.
  - 2. The app never measures what the user is reading.
  - 3. The app never stops the scene when the other app closes, on the rule in AMB-22200.
  - 4. A session the user ends from the app ends with its own fade, on the rule in AMB-21002.
  - 5. The app never shows a line asking the user to keep going.
  - 6. The app never counts a stopped reading as a break, on the rule in AMB-19704.
  - 7. A scene whose length ran out while the user read ends once, on the rule in AMB-19701.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: reading stopped.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for playback; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-22200.
- **Acceptance:**
  - [ ] Keeps playing.
  - [ ] Nothing measured.
  - [ ] Fade at the end.
  - [ ] Nothing asked.
  - [ ] Ends once.
- **Test plan:** unit (playback after the other app closes), manual script (start a scene, close the reading app, listen).
- **Sources:** our design.
- **Baseline:** no rule covers a scene after the user stops reading at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22203 A scene and the app's own reading view

- **Parent / sub-features:** child of AMB-22200, children AMB-22203.1 (the view), AMB-22203.2 (the user), AMB-22203.3 (limits)
- **What it does:** Keeps the session screen small while the user reads in the app, and never covers the words they are reading.
- **Rules and edge cases:**
  - 1. The session screen takes a small part of the app and the app never covers the page the user is reading.
  - 2. The app never pauses the session while the user reads in it.
  - 3. The app never shows the session's own countdown over the words.
  - 4. A user who opens the session screen in full sees it whole and the app never keeps it small.
  - 5. The app never changes the scene's own volume when the session screen changes size.
  - 6. The app never counts the time the small screen is shown as something else, on the rule in AMB-19704.
  - 7. The app never shows the session screen on a page the user did not open, on the rule in AMB-22201.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: small, full.
- **Repo placement:** the session screen in `apps/web/src/components`; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-22200.
- **Acceptance:**
  - [ ] Words not covered.
  - [ ] Session keeps running.
  - [ ] No countdown over text.
  - [ ] Full screen works.
  - [ ] Volume kept.
- **Test plan:** unit (screen size), manual script (read a page with the session screen showing).
- **Sources:** our design.
- **Baseline:** no rule covers the session screen while the user reads in the app at commit 37105ab.
- **Arabic and RTL:** The small screen sits on the side the app's direction puts it.

### AMB-22204 What reading never changes about a scene

- **Parent / sub-features:** child of AMB-22200, children AMB-22204.1 (the limits), AMB-22204.2 (the user), AMB-22204.3 (limits)
- **What it does:** Keeps what the user reads out of the app's own decisions, and never a reason to change a scene, a session, or a record.
- **Rules and edge cases:**
  - 1. Reading never changes a scene's own settings or its place in the user's list, on the rule in AMB-13300.
  - 2. Reading never changes a session's own length or its own start, on the rule in AMB-19700.
  - 3. Reading never changes what a session's own record holds, on the rule in AMB-19704.
  - 4. Reading never changes the app's own volume, on the rule in AMB-21203.
  - 5. Reading never changes the app's own chime, on the rule in AMB-11104.
  - 6. Reading never changes a scene the user shares, on the rule in AMB-16700.
  - 7. Reading never leaves a scene playing after the session ends, on the rule in AMB-22202.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any reading.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session; `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-22200.
- **Acceptance:**
  - [ ] Scenes untouched.
  - [ ] Length unchanged.
  - [ ] Record clean.
  - [ ] Volume unchanged.
  - [ ] Nothing left playing.
- **Test plan:** unit (no stored change), manual script (read through a whole session and check the record).
- **Sources:** our design.
- **Baseline:** no rule covers what reading never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
