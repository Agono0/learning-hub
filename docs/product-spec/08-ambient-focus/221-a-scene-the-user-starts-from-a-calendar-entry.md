# 08.221 Ambient focus: a scene the user starts from a calendar entry

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A shortcut that starts a session is AMB-10700, a session started from a widget at a planned time is AMB-13502, and a scene the user deletes while a session uses it is AMB-19903.

### AMB-22100 A scene the user starts from a calendar entry

- **Parent / sub-features:** child of AMB-13502, children AMB-22100.1 (the entry), AMB-22100.2 (the user), AMB-22100.3 (limits)
- **What it does:** Lets a user open a session from a calendar entry, and never starts one without their own press.
- **Rules and edge cases:**
  - 1. A calendar entry opens the app on a session with a scene and a length and the app never starts it on its own, on the rule in AMB-10700.
  - 2. The app never reads the user's calendar and never picks an entry for them.
  - 3. The app never writes anything into the user's calendar.
  - 4. The app never shows the entry's own title in the session screen.
  - 5. A user who opens the entry twice starts one session, on the rule in AMB-12101.
  - 6. The app never counts an entry opened as a session started.
  - 7. A scene the entry names that the user deleted shows the app's own choice instead, on the rule in AMB-22101.
- **Data:** the scene and length the entry carries.
- **API and events:** none.
- **UI:** the session screen; states: opened from an entry.
- **Repo placement:** the calendar entry in `apps/web/src/components`; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-13502.
- **Acceptance:**
  - [ ] Opens on a session.
  - [ ] Nothing starts alone.
  - [ ] Calendar untouched.
  - [ ] One session.
  - [ ] Nothing counted.
- **Test plan:** unit (entry opens the app), manual script (open a session from a calendar entry).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session at commit 37105ab and no rule covers a calendar entry.
- **Arabic and RTL:** The session screen follows the app's own direction.

### AMB-22101 A calendar entry that points at a scene the user deleted

- **Parent / sub-features:** child of AMB-22100, children AMB-22101.1 (the entry), AMB-22101.2 (the user), AMB-22101.3 (limits)
- **What it does:** Opens a session with a scene that still exists when the one the entry names is gone, and never opens an empty session.
- **Rules and edge cases:**
  - 1. An entry whose scene was deleted opens on the app's own choice of scene and the app never opens a session with no sound, on the rule in AMB-19903.
  - 2. The app says once that the scene is gone and never shows the line again, on the rule in AMB-22102.
  - 3. The app never starts the session before the user presses.
  - 4. The entry's own length is kept, on the rule in AMB-22103.
  - 5. The app never recreates a scene to fill the gap.
  - 6. The app never changes the calendar entry itself.
  - 7. The app never shows the deleted scene's own name in the session screen, on the rule in AMB-22100.
- **Data:** the scene and length the entry carries.
- **API and events:** none.
- **UI:** the session screen; states: scene gone.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session; `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-22100.
- **Acceptance:**
  - [ ] Opens with a scene.
  - [ ] Said once.
  - [ ] Nothing starts alone.
  - [ ] Length kept.
  - [ ] Nothing recreated.
- **Test plan:** unit (missing scene), manual script (delete a scene then open an entry naming it).
- **Sources:** our design.
- **Baseline:** no rule covers an entry pointing at a deleted scene at commit 37105ab.
- **Arabic and RTL:** The line follows the app's own direction.

### AMB-22102 A calendar entry that starts a scene at a set time

- **Parent / sub-features:** child of AMB-22100, children AMB-22102.1 (the time), AMB-22102.2 (the user), AMB-22102.3 (limits)
- **What it does:** Keeps a session the user starts from an entry at the time the entry holds, and never moves it to when they press.
- **Rules and edge cases:**
  - 1. A session started from an entry for a time that has passed starts at the user's press and the app never backdates it.
  - 2. The app never starts a session at the entry's own time without the user's press, on the rule in AMB-22100.
  - 3. The app never counts the gap between the entry's time and the press as session time.
  - 4. A session that runs past the entry's own end keeps running until the user ends it, on the rule in AMB-19701.
  - 5. The app never shows the entry's own time in the session's record.
  - 6. The app never changes the session's own length to match the entry's end.
  - 7. A user who starts twice from the same entry starts one session, on the rule in AMB-22100.
- **Data:** the length the entry carries.
- **API and events:** none.
- **UI:** the session screen; states: late start.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-22100.
- **Acceptance:**
  - [ ] No backdating.
  - [ ] Nothing starts alone.
  - [ ] Gap not counted.
  - [ ] Runs past the end.
  - [ ] One session.
- **Test plan:** unit (late press), manual script (open an entry an hour after its time).
- **Sources:** our design.
- **Baseline:** no rule covers an entry for a time that has passed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22103 A session started from a calendar entry and its own length

- **Parent / sub-features:** child of AMB-22100, children AMB-22103.1 (the length), AMB-22103.2 (the user), AMB-22103.3 (limits)
- **What it does:** Uses the length an entry carries when it has one, and the app's own default when it does not.
- **Rules and edge cases:**
  - 1. An entry that carries a length opens a session of that length and the app never asks the user to pick one.
  - 2. An entry with no length opens the app's own default and the app never leaves the session with no length, on the rule in AMB-19700.
  - 3. The app never changes the length the user set in the app through an entry.
  - 4. A length longer than the app allows is cut to the app's own longest and the app never starts a longer one, on the rule in AMB-13502.
  - 5. The app never shows the user the length before they press.
  - 6. The app never counts the entry's own length in the session's record differently from any other, on the rule in AMB-19704.
  - 7. A user who changes the length after starting keeps the session running, on the rule in AMB-13800.
- **Data:** the length the entry carries.
- **API and events:** none.
- **UI:** the session screen; states: entry length, default length.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-22100.
- **Acceptance:**
  - [ ] Entry length used.
  - [ ] Default when none.
  - [ ] App setting kept.
  - [ ] Longest respected.
  - [ ] Session keeps running.
- **Test plan:** unit (length from an entry), manual script (open entries with and without a length).
- **Sources:** our design.
- **Baseline:** no rule covers the length a calendar entry carries at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22104 What a calendar entry never changes

- **Parent / sub-features:** child of AMB-22100, children AMB-22104.1 (the limits), AMB-22104.2 (the user), AMB-22104.3 (limits)
- **What it does:** Keeps an entry a way into the app, and never a change to a scene, a setting, or the user's calendar.
- **Rules and edge cases:**
  - 1. An entry never changes a scene's own settings or its place in the user's list, on the rule in AMB-13300.
  - 2. An entry never changes the app's own volume, on the rule in AMB-21203.
  - 3. An entry never changes the app's own default length, on the rule in AMB-22103.
  - 4. An entry never changes what a session's own record holds, on the rule in AMB-19704.
  - 5. An entry never changes a scene the user shares, on the rule in AMB-16700.
  - 6. An entry never changes the app's own chime, on the rule in AMB-11104.
  - 7. An entry never leaves a session running after the user leaves it, on the rule in AMB-22100.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any entry.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session; `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-22100.
- **Acceptance:**
  - [ ] Scenes untouched.
  - [ ] Volume unchanged.
  - [ ] Default length unchanged.
  - [ ] Record clean.
  - [ ] Nothing left running.
- **Test plan:** unit (no stored change), manual script (start a session from an entry and read the app's settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a calendar entry never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
