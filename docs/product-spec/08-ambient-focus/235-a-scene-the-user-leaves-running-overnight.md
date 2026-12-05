# 08.235 Ambient focus: a scene the user leaves running overnight

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that keeps running in the background is AMB-9100, a scene that plays while the phone charges is AMB-22800, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-23500 A scene the user leaves running overnight

- **Parent / sub-features:** child of AMB-9100, children AMB-23500.1 (the night), AMB-23500.2 (the user), AMB-23500.3 (limits)
- **What it does:** Lets a user leave a scene playing through the night, and never keeps it playing past the point their phone can carry it.
- **Rules and edge cases:**
  - 1. A scene left overnight keeps playing with the screen off, on the rule in AMB-9100.
  - 2. The app never ends the scene because a timer would have ended, on the rule in AMB-19700.
  - 3. A scene left overnight fades out when the phone's own battery runs low, on the rule in AMB-23501.
  - 4. The app never starts a scene at a set hour for the night on its own, on the rule in AMB-10600.
  - 5. A user who picks up the phone at night finds the scene's own controls where they left them.
  - 6. The app never shows a notification about a scene running through the night, on the rule in AMB-19503.
  - 7. A scene left overnight keeps its own layers and their own volumes, on the rule in AMB-10700.
- **Data:** the user's own scene and the phone's own state.
- **API and events:** none.
- **UI:** the app; states: playing overnight.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-9100.
- **Acceptance:**
  - [ ] Plays with the screen off.
  - [ ] Not ended by a timer.
  - [ ] Fades on low battery.
  - [ ] Never starts itself.
  - [ ] No notification.
- **Test plan:** unit (long running scene), manual script (leave a scene on overnight and read it in the morning).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the playing scene at commit 37105ab and no rule covers a night.
- **Arabic and RTL:** Direction independent.

### AMB-23501 A scene that ends when the battery runs low

- **Parent / sub-features:** child of AMB-23500, children AMB-23501.1 (the battery), AMB-23501.2 (the user), AMB-23501.3 (limits)
- **What it does:** Ends a scene before the phone's own battery is gone, and never leaves the phone unable to ring an alarm.
- **Rules and edge cases:**
  - 1. A scene fades out when the phone's own battery reaches the level the system warns at, on the rule in AMB-11104.
  - 2. The app never keeps playing until the phone turns itself off.
  - 3. A user who wakes finds the scene ended and the phone still able to ring its alarm, on the rule in AMB-23302.
  - 4. The app never restarts a scene the battery ended, on the rule in AMB-23500.
  - 5. The app never shows the user a line about the battery on the scene's own screen.
  - 6. A scene the battery ended counts as ended in the user's own history, on the rule in AMB-11100.
  - 7. The app never changes the scene's own saved volumes because the battery ran low, on the rule in AMB-9600.
- **Data:** the user's own scene and the phone's own battery.
- **API and events:** none.
- **UI:** the app; states: battery low.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-23500.
- **Acceptance:**
  - [ ] Fades out.
  - [ ] Phone stays on.
  - [ ] No restart.
  - [ ] Counted as ended.
  - [ ] Saved volumes kept.
- **Test plan:** unit (battery level), manual script (run a scene until the battery warns).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that ends on low battery at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23502 A scene overnight and the phone's own alarm

- **Parent / sub-features:** child of AMB-23500, children AMB-23502.1 (the alarm), AMB-23502.2 (the user), AMB-23502.3 (limits)
- **What it does:** Keeps the phone's own alarm louder than a scene playing through the night, and never lets the scene cover it.
- **Rules and edge cases:**
  - 1. The phone's own alarm rings over an overnight scene and the app never ducks it, on the rule in AMB-11103.
  - 2. The app never stops the alarm when the scene is ended by the user, on the rule in AMB-23302.
  - 3. A user who turns the alarm off hears the scene at its own volume again.
  - 4. The app never lowers the scene's own volume in the hour before an alarm, on the rule in AMB-23500.
  - 5. The app never sets an alarm of its own for the night, on the rule in AMB-23500.
  - 6. A scene that fades out on low battery under an alarm fades under it, on the rule in AMB-23501.
  - 7. The app never shows the alarm's own time in the app's own screen.
- **Data:** the user's own scene and the phone's own alarm.
- **API and events:** none.
- **UI:** the app; states: alarm ringing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-23500.
- **Acceptance:**
  - [ ] Alarm not covered.
  - [ ] Not stopped.
  - [ ] Scene returns.
  - [ ] Volume steady.
  - [ ] No alarm set.
- **Test plan:** unit (no interference), manual script (leave a scene on and let the alarm ring).
- **Sources:** our design.
- **Baseline:** no rule covers an overnight scene and the alarm at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23503 A scene the user ends in the morning

- **Parent / sub-features:** child of AMB-23500, children AMB-23503.1 (the end), AMB-23503.2 (the user), AMB-23503.3 (limits)
- **What it does:** Lets a user end an overnight scene with one press, and never keeps a sound going after it.
- **Rules and edge cases:**
  - 1. A user who ends an overnight scene hears it fade out, on the rule in AMB-11104.
  - 2. The app never keeps a layer playing after the user ends the scene, on the rule in AMB-22602.
  - 3. The app never restarts the scene the next night on its own, on the rule in AMB-23500.
  - 4. A user who ends the scene sees the app's own screen as they left it, on the rule in AMB-9100.
  - 5. The app never counts the whole night as listening in the user's own history, on the rule in AMB-11100.
  - 6. A scene the user ends in the morning keeps its own saved volumes, on the rule in AMB-9600.
  - 7. The app never shows the user how long the scene played.
- **Data:** the user's own scene and its own history.
- **API and events:** none.
- **UI:** the app; states: ended in the morning.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-23500.
- **Acceptance:**
  - [ ] Fades out.
  - [ ] Nothing keeps playing.
  - [ ] No restart the next night.
  - [ ] Screen as left.
  - [ ] Saved volumes kept.
- **Test plan:** unit (end path), manual script (end an overnight scene in the morning).
- **Sources:** our design.
- **Baseline:** no rule covers a scene ended in the morning at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23504 What an overnight scene never changes

- **Parent / sub-features:** child of AMB-23500, children AMB-23504.1 (the limits), AMB-23504.2 (the user), AMB-23504.3 (limits)
- **What it does:** Keeps a night a stretch of time a scene plays, and never a change to the scene, the user's own record, or anyone else's listening.
- **Rules and edge cases:**
  - 1. A night never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A night never changes the user's own saved scenes.
  - 3. A night never changes the user's own listening history beyond the time the scene played, on the rule in AMB-11100.
  - 4. A night never changes the user's own timer, on the rule in AMB-19700.
  - 5. A night never reaches another user, on the rule in AMB-13502.
  - 6. A night never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
  - 7. A night never changes the phone's own alarm or its own settings, on the rule in AMB-23502.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any night.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-23500.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] History honest.
  - [ ] Timer untouched.
  - [ ] Alarm untouched.
- **Test plan:** unit (nothing stored), manual script (leave a scene on overnight and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what an overnight scene never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
