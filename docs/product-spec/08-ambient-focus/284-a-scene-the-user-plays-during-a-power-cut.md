# 08.284 Ambient focus: a scene the user plays during a power cut

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session with no network is AMB-17200, a scene's own files on the phone are AMB-18000, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-28400 A scene the user plays during a power cut

- **Parent / sub-features:** child of AMB-17200, children AMB-28400.1 (the cut), AMB-28400.2 (the user), AMB-28400.3 (limits)
- **What it does:** Keeps a scene playing when the power goes and the network goes with it, and never stops a session because the phone cannot reach the app's own server.
- **Rules and edge cases:**
  - 1. A scene plays from the phone's own files during a cut, on the rule in AMB-18000.
  - 2. The app never stops a session because the network is gone, on the rule in AMB-28404.
  - 3. A user in a cut hears the scene they chose without a break, on the rule in AMB-28400.
  - 4. The app never asks the user to reconnect before it keeps playing, on the rule in AMB-28404.
  - 5. A user whose scene is not on the phone hears a plain line about it, on the rule in AMB-28401.
  - 6. The app never counts a cut session as one that did not happen, on the rule in AMB-15603.
  - 7. A user whose power comes back hears no change in the scene, on the rule in AMB-28400.
- **Data:** the session's own output and the phone's own files.
- **API and events:** none.
- **UI:** the session; states: power cut.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-17200.
- **Acceptance:**
  - [ ] Plays from the phone.
  - [ ] Nothing stopped by the network.
  - [ ] No break in the scene.
  - [ ] No reconnect prompt.
  - [ ] Session counted.
- **Test plan:** unit (offline path), manual script (turn off the router and the power mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a session during a power cut.
- **Arabic and RTL:** The line about a missing scene reads in the user's own direction.

### AMB-28401 A scene the user chose that the phone does not hold

- **Parent / sub-features:** child of AMB-28400, children AMB-28401.1 (the missing file), AMB-28401.2 (the user), AMB-28401.3 (limits)
- **What it does:** Tells a user in a cut that their scene is not on the phone, and never plays a silent stand in for it.
- **Rules and edge cases:**
  - 1. A scene not on the phone is named in one plain line, on the rule in AMB-28400.
  - 2. The app never plays a silent stand in for a scene the phone lacks, on the rule in AMB-28404.
  - 3. A user who sees the line can pick a scene the phone holds, on the rule in AMB-28401.
  - 4. The app never removes the missing scene from the user's own list, on the rule in AMB-28401.
  - 5. A user who starts anyway hears the app's own default and knows it, on the rule in AMB-21000.
  - 6. The app never counts a missing scene as one the user removed, on the rule in AMB-28404.
  - 7. A user whose network returns sees the scene download without asking again, on the rule in AMB-17200.
- **Data:** the phone's own files.
- **API and events:** none.
- **UI:** the scene list; states: file missing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28400.
- **Acceptance:**
  - [ ] Missing scene named.
  - [ ] Nothing played in its place.
  - [ ] Another scene offered.
  - [ ] List entry kept.
  - [ ] Download on return.
- **Test plan:** unit (missing path), manual script (delete a scene's files and play it offline).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the user chose that the phone does not hold at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28402 A cut that runs the phone's own battery down

- **Parent / sub-features:** child of AMB-28400, children AMB-28402.1 (the battery), AMB-28402.2 (the user), AMB-28402.3 (limits)
- **What it does:** Ends a session when the phone's own battery is nearly gone, and never spends the last of it on a scene the user cannot hear.
- **Rules and edge cases:**
  - 1. A session stops when the phone's own battery is nearly gone, on the rule in AMB-28400.
  - 2. The app never spends the last of the battery on a scene, on the rule in AMB-28404.
  - 3. A user whose session stops sees the stretch it ran kept, on the rule in AMB-15603.
  - 4. The app never stops a session early for a battery that is still fine, on the rule in AMB-28402.
  - 5. A user who is told the session will stop can plug the phone in, on the rule in AMB-28402.
  - 6. The app never counts a battery stop as the user's own end, on the rule in AMB-28404.
  - 7. A user whose phone charges again starts a session as any other, on the rule in AMB-28400.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: battery nearly gone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28400.
- **Acceptance:**
  - [ ] Stops near empty.
  - [ ] Last of the battery kept.
  - [ ] Stretch kept.
  - [ ] Nothing stopped early.
  - [ ] Not counted as the user's end.
- **Test plan:** unit (battery path), manual script (run a session on a phone at low charge).
- **Sources:** our design.
- **Baseline:** no rule covers a cut that runs the phone's own battery down at commit 37105ab.
- **Arabic and RTL:** The warning about the battery reads in the user's own direction.

### AMB-28403 A cut during a room session on the house's own speakers

- **Parent / sub-features:** child of AMB-28400, children AMB-28403.1 (the room cut), AMB-28403.2 (the user), AMB-28403.3 (limits)
- **What it does:** Ends a room's own session when the power takes the speakers, and never tells the user it is still playing.
- **Rules and edge cases:**
  - 1. A room's own session ends when its speakers lose power, on the rule in AMB-25300.
  - 2. The app never shows a room session as playing after its speakers are gone, on the rule in AMB-28404.
  - 3. A user who looks at the room sees it ended and why, on the rule in AMB-28403.
  - 4. The app never counts the cut as the user's own end, on the rule in AMB-28404.
  - 5. A user whose speakers come back starts a session as any other, on the rule in AMB-28403.
  - 6. The app never restarts the room's scene on its own after a cut, on the rule in AMB-28400.
  - 7. A user whose phone still has the scene can play it while the room is dark, on the rule in AMB-28400.
- **Data:** the room's own state.
- **API and events:** none.
- **UI:** the room; states: speakers without power.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28400.
- **Acceptance:**
  - [ ] Room session ended.
  - [ ] Nothing shown playing.
  - [ ] Reason shown.
  - [ ] Not the user's end.
  - [ ] No restart on its own.
- **Test plan:** unit (room cut path), manual script (cut power to a room's speakers mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a cut during a room session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28404 What a power cut never changes

- **Parent / sub-features:** child of AMB-28400, children AMB-28404.1 (the limits), AMB-28404.2 (the user), AMB-28404.3 (limits)
- **What it does:** Keeps a cut a thing that happened to the power, and never a change to the user's scenes, their record, or the app's own settings.
- **Rules and edge cases:**
  - 1. A cut never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. A cut never changes the user's own record beyond the stretch played, on the rule in AMB-15603.
  - 3. A cut never changes the app's own default scene, on the rule in AMB-21000.
  - 4. A cut never changes the phone's own volume, on the rule in AMB-9600.
  - 5. A cut never changes another person's own session on the phone, on the rule in AMB-23600.
  - 6. A cut never changes a scene's own files on the phone, on the rule in AMB-18000.
  - 7. A cut never changes what the app stores about the user, on the rule in AMB-28404.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any cut.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28400.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record honest.
  - [ ] Default kept.
  - [ ] Volume kept.
  - [ ] Files kept.
- **Test plan:** unit (no stored change), manual script (cut the power mid session and compare the app afterwards).
- **Sources:** our design.
- **Baseline:** no rule covers what a power cut never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
