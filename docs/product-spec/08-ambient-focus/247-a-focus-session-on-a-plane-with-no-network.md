# 08.247 Ambient focus: a focus session on a plane with no network

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Offline continuity is AMB-2300, a pack uninstalled mid session is AMB-5800, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-24700 A focus session on a plane with no network

- **Parent / sub-features:** child of AMB-2300, children AMB-24700.1 (the session), AMB-24700.2 (the user), AMB-24700.3 (limits)
- **What it does:** Starts and runs a session with no network at all, and never shows a session as broken because it cannot reach the app.
- **Rules and edge cases:**
  - 1. A session starts with no network, on the rule in AMB-2300.
  - 2. The app never shows an error for a session that needs nothing from the network, on the rule in AMB-24704.
  - 3. A user on a plane hears the sound they had already, on the rule in AMB-5800.
  - 4. The app never plays a sound the user never had on their own device, on the rule in AMB-24702.
  - 5. A session with no network keeps its own timer counting, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never holds a session's own end because it cannot reach the app, on the rule in AMB-24701.
  - 7. A session that ran with no network keeps its own stretch for later, on the rule in AMB-2300.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: no network.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-2300.
- **Acceptance:**
  - [ ] Starts offline.
  - [ ] No error.
  - [ ] Own sound plays.
  - [ ] Timer counts.
  - [ ] Stretch kept.
- **Test plan:** unit (offline start), manual script (start a session with the network off).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own state at commit 37105ab and no rule covers a session with no network.
- **Arabic and RTL:** Direction independent.

### AMB-24701 A session that ends with no network

- **Parent / sub-features:** child of AMB-24700, children AMB-24701.1 (the end), AMB-24701.2 (the user), AMB-24701.3 (limits)
- **What it does:** Ends a session on time with no network and never keeps the sound playing because the end could not be sent.
- **Rules and edge cases:**
  - 1. A session ends at its own time with no network, on the rule in AMB-24700.
  - 2. The app never keeps the sound playing while it waits to send the end, on the rule in AMB-24704.
  - 3. A user who ends a session offline sees the summary on their own screen, on the rule in AMB-15603.
  - 4. The app never loses the session's own stretch for want of a network, on the rule in AMB-24703.
  - 5. A session ended offline shows its own stretch once the device is back, on the rule in AMB-2300.
  - 6. The app never counts one offline session twice when it syncs, on the rule in AMB-24703.
  - 7. A session ended offline leaves the next one starting normally, on the rule in AMB-24700.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: ended offline.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-24700.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] Sound stops.
  - [ ] Summary shown.
  - [ ] Stretch kept.
  - [ ] Not counted twice.
- **Test plan:** unit (offline end), manual script (end a session with the network off).
- **Sources:** our design.
- **Baseline:** no rule covers a session that ends with no network at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24702 A scene the user never had on the device

- **Parent / sub-features:** child of AMB-24700, children AMB-24702.1 (the absence), AMB-24702.2 (the user), AMB-24702.3 (limits)
- **What it does:** Tells a user plainly that a scene needs a download, and never plays silence while showing a scene as playing.
- **Rules and edge cases:**
  - 1. A scene that was never on the device shows as needing a download, on the rule in AMB-24700.
  - 2. The app never shows a scene as playing while it has nothing to play, on the rule in AMB-24704.
  - 3. A user who picks a scene they have already hears it with no network, on the rule in AMB-5800.
  - 4. The app never downloads a scene while the device has no network, on the rule in AMB-24700.
  - 5. A scene that needs a download leaves the user's own session able to start with another, on the rule in AMB-200.
  - 6. The app never counts a scene the user could not play as used, on the rule in AMB-15603.
  - 7. A scene the user had and lost shows the same line as one they never had, on the rule in AMB-5800.
- **Data:** the session's own state and the device's own scenes.
- **API and events:** none.
- **UI:** the session; states: needs download.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-24700.
- **Acceptance:**
  - [ ] Download line shown.
  - [ ] Nothing called playing.
  - [ ] Own scenes play.
  - [ ] No download tried.
  - [ ] Not counted as used.
- **Test plan:** unit (absent scene), manual script (pick a scene never downloaded with the network off).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the user never had on the device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24703 A stretch that syncs when the device is back

- **Parent / sub-features:** child of AMB-24700, children AMB-24703.1 (the sync), AMB-24703.2 (the user), AMB-24703.3 (limits)
- **What it does:** Keeps every stretch a user ran offline and adds it once when the device is back, and never twice.
- **Rules and edge cases:**
  - 1. A stretch run offline shows on the user's own record once the device is back, on the rule in AMB-2300.
  - 2. The app never counts the same offline stretch twice, on the rule in AMB-24701.
  - 3. A user who ran three sessions offline finds all three, on the rule in AMB-15603.
  - 4. The app never changes a stretch's own length when it syncs, on the rule in `packages/core/src/focus-timer.ts`.
  - 5. A stretch that syncs after the user reinstalled the app is kept, on the rule in AMB-24704.
  - 6. The app never drops an offline stretch because it is old.
  - 7. A device that never comes back keeps its own stretches on itself, on the rule in AMB-2300.
- **Data:** the session's own state and the user's own record.
- **API and events:** none.
- **UI:** the session; states: syncing.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-24700.
- **Acceptance:**
  - [ ] Stretch appears once.
  - [ ] Not doubled.
  - [ ] All three kept.
  - [ ] Length unchanged.
  - [ ] Nothing dropped.
- **Test plan:** unit (sync once), manual script (run a session offline and reconnect).
- **Sources:** our design.
- **Baseline:** no rule covers a stretch that syncs later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24704 What a session with no network never changes

- **Parent / sub-features:** child of AMB-24700, children AMB-24704.1 (the limits), AMB-24704.2 (the user), AMB-24704.3 (limits)
- **What it does:** Keeps an offline session the same session, and never a change to the user's own scenes, their settings, or the app's own behaviour once back.
- **Rules and edge cases:**
  - 1. An offline session never changes the user's own scene list, on the rule in AMB-200.
  - 2. An offline session never changes the user's own settings, on the rule in AMB-9600.
  - 3. An offline session never changes another device's own state, on the rule in AMB-24703.
  - 4. An offline session never changes the user's own record beyond its own stretch, on the rule in AMB-15603.
  - 5. An offline session never changes what the app does on its next start with a network, on the rule in AMB-2300.
  - 6. An offline session never changes the phone's own network settings, on the rule in AMB-24700.
  - 7. An offline session never changes the sound's own level, on the rule in AMB-9600.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any offline session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-24700.
- **Acceptance:**
  - [ ] Scenes untouched.
  - [ ] Settings untouched.
  - [ ] Other devices untouched.
  - [ ] Record honest.
  - [ ] Next start normal.
- **Test plan:** unit (no stored change beyond the stretch), manual script (run a session offline and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a session with no network never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
