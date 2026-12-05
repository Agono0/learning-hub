# 08.185 Ambient focus: a session with no network

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session never needs the network is AMB-2300 and a second device opening the app is AMB-5600. The session clock lives in `apps/web/src/lib/use-global-timer.tsx`.

### AMB-18500 A session with no network

- **Parent / sub-features:** child of AMB-2300, children AMB-18500.1 (the session), AMB-18500.2 (the app), AMB-18500.3 (limits)
- **What it does:** Keeps a session running with no network at all.
- **Rules and edge cases:**
  - 1. A session with no network runs and ends on its own timer and the app never holds it for a connection.
  - 2. The app keeps the scene playing where its sound is already on the device, on the rule in AMB-3300.
  - 3. The app never shows a line about a network.
  - 4. The app keeps the session's own record and writes it when the network returns, on the rule in AMB-2300.
  - 5. The app never asks the user to reconnect.
  - 6. The app keeps the user's habit day marked once the record lands, on the rule in AMB-13200.
  - 7. A session run with no network records the same length as one run with it.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: offline.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-2300, AMB-3300, AMB-13200.
- **Acceptance:**
  - [ ] Session runs offline.
  - [ ] Scene plays.
  - [ ] No network line.
  - [ ] Record written later.
  - [ ] Same length as online.
- **Test plan:** unit (offline session), manual script (turn off the network and run a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and no rule covers a session with no network.
- **Arabic and RTL:** Direction independent.

### AMB-18501 Two sessions run offline on two devices

- **Parent / sub-features:** child of AMB-18500, children AMB-18501.1 (the two), AMB-18501.2 (the record), AMB-18501.3 (limits)
- **What it does:** Keeps two offline sessions from becoming one record or losing one.
- **Rules and edge cases:**
  - 1. Two sessions run offline on two devices stay two records when the network returns, on the rule in AMB-5600.
  - 2. The app keeps each session's own length and its own scene.
  - 3. The app never merges them for starting near the same time.
  - 4. The app never drops one for arriving later.
  - 5. The app keeps each device's own settings for its scene.
  - 6. The app never shows a line about a late record.
  - 7. A reader who looks at their week sees both sessions once the records land.
- **Data:** each session's own row.
- **API and events:** none.
- **UI:** the record; states: two offline sessions.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-18500, AMB-5600.
- **Acceptance:**
  - [ ] Two records.
  - [ ] Lengths and scenes kept.
  - [ ] Not merged.
  - [ ] Neither dropped.
  - [ ] Both in the week.
- **Test plan:** unit (two offline sessions), manual script (run sessions offline on two devices and reconnect).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two offline sessions on two devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18502 A scene the user has not downloaded and no network

- **Parent / sub-features:** child of AMB-18500, children AMB-18502.1 (the scene), AMB-18502.2 (the session), AMB-18502.3 (limits)
- **What it does:** Keeps a session usable when its scene's sound was never downloaded.
- **Rules and edge cases:**
  - 1. A scene whose sound was never downloaded shows its own name and the app never shows a broken scene, on the rule in AMB-17500.
  - 2. The app keeps the session running with its timer and its screen.
  - 3. The app never downloads the sound during a session on a slow connection.
  - 4. The app never plays another scene in its place.
  - 5. The app never shows a line about a download.
  - 6. The app records the session as usual.
  - 7. A user who opens the app on a network later finds the scene ready to play.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: no sound.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-18500, AMB-17500.
- **Acceptance:**
  - [ ] Scene name shown.
  - [ ] Session runs.
  - [ ] No download mid session.
  - [ ] No substitute scene.
  - [ ] Scene ready later.
- **Test plan:** unit (missing sound offline), manual script (start a session offline with an undownloaded scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an undownloaded scene with no network at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18503 A session that ends while offline

- **Parent / sub-features:** child of AMB-18500, children AMB-18503.1 (the end), AMB-18503.2 (the record), AMB-18503.3 (limits)
- **What it does:** Keeps a session's end clear and its record right with no network.
- **Rules and edge cases:**
  - 1. A session that ends offline shows its end on the screen and plays its chime, on the rule in AMB-11100.
  - 2. The app keeps the session's own record for when the network returns.
  - 3. The app never repeats the end notice while offline.
  - 4. The app never shows a line about a missing connection at the end.
  - 5. The app keeps the user's own habit day marked once, on the rule in AMB-13200.
  - 6. The app never counts the session twice when the record lands.
  - 7. A user who starts a second session offline finds the first one's record kept.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session's end screen; states: offline end.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-18500, AMB-11100, AMB-13200.
- **Acceptance:**
  - [ ] End shown.
  - [ ] Chime plays.
  - [ ] Record kept.
  - [ ] No connection line.
  - [ ] Counted once.
- **Test plan:** unit (offline end), manual script (run a session offline to its end).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session ending offline at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18504 What a missing network never does

- **Parent / sub-features:** child of AMB-18500, children AMB-18504.1 (no ending), AMB-18504.2 (no report), AMB-18504.3 (limits)
- **What it does:** Keeps a missing connection from ending a session, losing a record or reaching anyone else.
- **Rules and edge cases:**
  - 1. A missing network never ends a session or holds its timer.
  - 2. The app never loses a session record for having no connection.
  - 3. The app never reports a device's connection to anyone.
  - 4. The app never tells a focus partner that a user was offline, on the rule in AMB-3600.
  - 5. The app never asks for a network permission it does not need.
  - 6. The app never sends a session's own record to another service, on the rule in AMB-3800.
  - 7. The help states in one sentence that a session runs without a connection.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18500, AMB-3600, AMB-3800.
- **Acceptance:**
  - [ ] Session not ended.
  - [ ] No record lost.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (run a session offline and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a missing network may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
