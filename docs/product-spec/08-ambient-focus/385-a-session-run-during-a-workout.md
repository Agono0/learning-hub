# 08.385 Ambient focus: a session run during a workout

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session whose progress the user sees on a watch is AMB-37400, a session that thins out on a low battery is AMB-36700, and session time lives in `packages/core/src/focus-timer.ts`.

### AMB-38500 A session run during a workout

- **Parent / sub-features:** child of AMB-37400, children AMB-38500.1 (the workout), AMB-38500.2 (the user), AMB-38500.3 (limits)
- **What it does:** Runs a timed scene while the user exercises, and never counts the workout as focus time.
- **Rules and edge cases:**
  - 1. A user who exercises runs a timed scene, on the rule in AMB-37400.
  - 2. The app never counts the workout as focus time, on the rule in AMB-38504.
  - 3. A user who starts one sees it labelled as a workout, on the rule in AMB-38500.
  - 4. The app never changes the scene's own layers for it, on the rule in AMB-38500.
  - 5. A user who finishes sees the minutes named apart from focus, on the rule in AMB-38502.
  - 6. The app never adds the minutes to a focus streak, on the rule in AMB-38504.
  - 7. A user who relabels it as focus keeps the minutes there, on the rule in AMB-38501.
- **Data:** the session's own label.
- **API and events:** none.
- **UI:** the session screen; states: workout label.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37400.
- **Acceptance:**
  - [ ] Timed scene.
  - [ ] Not focus time.
  - [ ] Labelled.
  - [ ] Apart from streak.
  - [ ] Relabelling works.
- **Test plan:** unit (label path), manual script (run a workout session and check the totals).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers a workout label.
- **Arabic and RTL:** Direction independent.

### AMB-38501 A beat that follows the user's pace

- **Parent / sub-features:** child of AMB-38500, children AMB-38501.1 (the beat), AMB-38501.2 (the user), AMB-38501.3 (limits)
- **What it does:** Lets the user pick a steady beat for the scene, and never claims to measure their heart rate.
- **Rules and edge cases:**
  - 1. A user picks a steady beat for the scene, on the rule in AMB-37400.
  - 2. The app never claims to measure the heart rate, on the rule in AMB-38504.
  - 3. A user who picks one sees the beats per minute named, on the rule in AMB-38501.
  - 4. The app never changes the beat without the user, on the rule in AMB-38501.
  - 5. A user who changes it hears it shift within a bar, on the rule in AMB-38502.
  - 6. The app never gives health advice about the beat, on the rule in AMB-38504.
  - 7. A user who removes the beat hears the plain scene, on the rule in AMB-38500.
- **Data:** the session's own beat.
- **API and events:** none.
- **UI:** the session screen; states: beat chosen.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38500.
- **Acceptance:**
  - [ ] Beat chosen.
  - [ ] No heart claim.
  - [ ] Rate named.
  - [ ] Set by the user.
  - [ ] Removing works.
- **Test plan:** unit (beat path), manual script (change the beat during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a steady beat layer.
- **Arabic and RTL:** Direction independent.

### AMB-38502 A sound that stays clear over breathing and footsteps

- **Parent / sub-features:** child of AMB-38500, children AMB-38502.1 (the mix), AMB-38502.2 (the user), AMB-38502.3 (limits)
- **What it does:** Keeps the scene audible over the user's own noise at a safe level, and never raises it past the ceiling.
- **Rules and edge cases:**
  - 1. A scene stays audible over breathing and footsteps, on the rule in AMB-36700.
  - 2. The app never raises it past the volume ceiling, on the rule in AMB-38504.
  - 3. A user who exercises hears the scene without a jump, on the rule in AMB-38502.
  - 4. The app never reads the user's body to set the level, on the rule in AMB-38502.
  - 5. A user who sets the level keeps it, on the rule in AMB-38503.
  - 6. The app never fights outside noise with more volume, on the rule in AMB-38504.
  - 7. A user who lowers it hears it lower at once, on the rule in AMB-38501.
- **Data:** the session's own level.
- **API and events:** none.
- **UI:** the session screen; states: level set.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for output levels.
- **Dependencies:** AMB-38500.
- **Acceptance:**
  - [ ] Audible.
  - [ ] Under ceiling.
  - [ ] No jump.
  - [ ] Body unread.
  - [ ] User level kept.
- **Test plan:** unit (level path), manual script (run a session while walking fast).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds output levels at commit 37105ab and no rule covers a level for a workout.
- **Arabic and RTL:** Direction independent.

### AMB-38503 A cool-down at the end of a workout

- **Parent / sub-features:** child of AMB-38500, children AMB-38503.1 (the cool-down), AMB-38503.2 (the user), AMB-38503.3 (limits)
- **What it does:** Eases the scene down over the last two minutes, and never cuts it at the end of the timer.
- **Rules and edge cases:**
  - 1. A scene eases down over the last two minutes, on the rule in AMB-37400.
  - 2. The app never cuts it at the end of the timer, on the rule in AMB-38504.
  - 3. A user who finishes hears the scene settle, on the rule in AMB-38503.
  - 4. The app never starts a new session on its own, on the rule in AMB-38503.
  - 5. A user who ends early skips the cool-down, on the rule in AMB-38502.
  - 6. The app never lengthens the timer to fit the cool-down, on the rule in AMB-38504.
  - 7. A user who turns the cool-down off hears a plain end, on the rule in AMB-38500.
- **Data:** the session's own cool-down.
- **API and events:** none.
- **UI:** the session screen; states: cooling down.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38500.
- **Acceptance:**
  - [ ] Eases down.
  - [ ] No cut.
  - [ ] Settle heard.
  - [ ] Nothing starts.
  - [ ] Turning off works.
- **Test plan:** unit (cool-down path), manual script (finish a workout session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a cool-down.
- **Arabic and RTL:** Direction independent.

### AMB-38504 Limits of a session run during a workout

- **Parent / sub-features:** child of AMB-38500, children AMB-38504.1 (the limits), AMB-38504.2 (the user), AMB-38504.3 (checks)
- **What it does:** Holds the limits for a workout session, and never lets one case widen what the app promises about health.
- **Rules and edge cases:**
  - 1. A workout session follows the limits here, on the rule in AMB-37400.
  - 2. The app never promises any health result, on the rule in AMB-38504.
  - 3. A user who reads the limits finds them in plain words, on the rule in AMB-38504.
  - 4. The app never changes a limit for one user, on the rule in AMB-38500.
  - 5. A user who hits a limit sees which one, on the rule in AMB-38501.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-38503.
  - 7. A user who reports a limit finds it logged, on the rule in AMB-38502.
- **Data:** the session's own limits.
- **API and events:** none.
- **UI:** the session screen; states: limit shown.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-38500.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No health promise.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (set a beat above the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers workout limits.
- **Arabic and RTL:** Direction independent.
