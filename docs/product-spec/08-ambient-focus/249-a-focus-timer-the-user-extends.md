# 08.249 Ambient focus: a focus timer the user extends

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Break length is AMB-8600, the timer is `packages/core/src/focus-timer.ts`, and the timer's own state is read through `packages/db/src/repos/focus-extras.ts`.

### AMB-24900 A focus timer the user extends

- **Parent / sub-features:** child of AMB-8600, children AMB-24900.1 (the extend), AMB-24900.2 (the user), AMB-24900.3 (limits)
- **What it does:** Lets a user add time to a running timer and never makes them restart the session to do it.
- **Rules and edge cases:**
  - 1. A user adds time to a running timer and the timer counts the added time, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. The app never restarts a session to add time, on the rule in AMB-24904.
  - 3. A user who extends sees the new end at once, on the rule in AMB-24901.
  - 4. The app never adds time past the session's own longest length, on the rule in AMB-24903.
  - 5. A timer extended twice counts both additions, on the rule in AMB-24901.
  - 6. The app never changes the length of a session the user did not extend, on the rule in AMB-8600.
  - 7. A user who extends after the timer ended starts a new session instead, on the rule in AMB-24902.
- **Data:** the session's own timer.
- **API and events:** none.
- **UI:** the session; states: extended.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-8600.
- **Acceptance:**
  - [ ] Added time counted.
  - [ ] No restart.
  - [ ] New end shown.
  - [ ] Two extends counted.
  - [ ] Others unchanged.
- **Test plan:** unit (extend path), manual script (extend a running timer).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own timer at commit 37105ab and no rule covers an extend.
- **Arabic and RTL:** Direction independent.

### AMB-24901 A timer extended while the phone is away

- **Parent / sub-features:** child of AMB-24900, children AMB-24901.1 (the away), AMB-24901.2 (the user), AMB-24901.3 (limits)
- **What it does:** Keeps an extend the user asked for from another device, and never applies it twice.
- **Rules and edge cases:**
  - 1. An extend from the user's own other device reaches the running timer, on the rule in AMB-24900.
  - 2. The app never applies one extend twice, on the rule in AMB-24904.
  - 3. A user who extends on a phone and opens a tablet sees the same end, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 4. The app never keeps two ends for one session, on the rule in `packages/core/src/focus-timer.ts`.
  - 5. An extend that arrives after the timer ended starts nothing, on the rule in AMB-24902.
  - 6. The app never tells the user an extend failed when it arrived, on the rule in AMB-24904.
  - 7. A device that was away and comes back shows the end the session actually has, on the rule in `packages/db/src/repos/focus-extras.ts`.
- **Data:** the session's own timer.
- **API and events:** none.
- **UI:** the session; states: extended elsewhere.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-24900.
- **Acceptance:**
  - [ ] Extend arrives.
  - [ ] Applied once.
  - [ ] Same end on both.
  - [ ] One end only.
  - [ ] Return shows the truth.
- **Test plan:** unit (single application), manual script (extend from a second device).
- **Sources:** our design.
- **Baseline:** no rule covers an extend from another device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24902 An extend the user asks for after the end

- **Parent / sub-features:** child of AMB-24900, children AMB-24902.1 (the late ask), AMB-24902.2 (the user), AMB-24902.3 (limits)
- **What it does:** Offers a new session when a user asks to extend a timer that already ended, and never revives the ended one.
- **Rules and edge cases:**
  - 1. An extend asked for after the end offers a new session, on the rule in AMB-24900.
  - 2. The app never adds time to a session that already ended, on the rule in AMB-24904.
  - 3. A user who takes the offer gets a session with the same scene, on the rule in AMB-200.
  - 4. The app never counts the ended session's own stretch as part of the new one, on the rule in AMB-15603.
  - 5. An extend asked for a minute after the end and one asked for an hour after get the same offer.
  - 6. The app never starts the new session without the user's own yes, on the rule in AMB-24902.
  - 7. A user who says no keeps the ended session's own summary, on the rule in AMB-15603.
- **Data:** the session's own timer.
- **API and events:** none.
- **UI:** the session; states: ended.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-24900.
- **Acceptance:**
  - [ ] New session offered.
  - [ ] Ended one untouched.
  - [ ] Same scene.
  - [ ] Stretches apart.
  - [ ] Nothing starts unasked.
- **Test plan:** unit (late extend), manual script (ask to extend an ended timer).
- **Sources:** our design.
- **Baseline:** no rule covers an extend asked for after the end at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24903 A timer the user extends past the longest length

- **Parent / sub-features:** child of AMB-24900, children AMB-24903.1 (the cap), AMB-24903.2 (the user), AMB-24903.3 (limits)
- **What it does:** Stops an extend at the session's own longest length and never silently cuts it short.
- **Rules and edge cases:**
  - 1. An extend that would pass the longest length stops at that length, on the rule in AMB-24900.
  - 2. The app never adds less time than the user asked for without saying so, on the rule in AMB-24904.
  - 3. A user who reaches the cap sees the length the timer actually has, on the rule in AMB-24901.
  - 4. The app never raises the longest length because a user extended, on the rule in AMB-24903.
  - 5. A session at the cap still ends on time, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never counts a capped extend as a full one, on the rule in AMB-24901.
  - 7. A user who wants more than the cap starts a new session after the end, on the rule in AMB-24902.
- **Data:** the session's own timer.
- **API and events:** none.
- **UI:** the session; states: at the cap.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-24900.
- **Acceptance:**
  - [ ] Stops at the cap.
  - [ ] Cut said plainly.
  - [ ] Real length shown.
  - [ ] Cap unchanged.
  - [ ] Ends on time.
- **Test plan:** unit (cap path), manual script (extend a timer past the cap).
- **Sources:** our design.
- **Baseline:** no rule covers an extend past the longest length at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24904 What an extend never changes

- **Parent / sub-features:** child of AMB-24900, children AMB-24904.1 (the limits), AMB-24904.2 (the user), AMB-24904.3 (limits)
- **What it does:** Keeps an extend a change to when a session ends, and never a change to what it played, how long it already ran, or the user's own settings.
- **Rules and edge cases:**
  - 1. An extend never changes the scene or its own sound, on the rule in AMB-200.
  - 2. An extend never changes the stretch the session already ran, on the rule in AMB-15603.
  - 3. An extend never changes the user's own default session length, on the rule in AMB-8600.
  - 4. An extend never changes the user's own record beyond the added time, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 5. An extend never changes another session the user has running, on the rule in AMB-24900.
  - 6. An extend never changes the app's own sound settings, on the rule in AMB-9600.
  - 7. An extend never changes what the session's own summary says about its start, on the rule in AMB-15603.
- **Data:** the session's own timer.
- **API and events:** none.
- **UI:** the session; states: any extend.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-24900.
- **Acceptance:**
  - [ ] Sound untouched.
  - [ ] Stretch untouched.
  - [ ] Default untouched.
  - [ ] Other sessions untouched.
  - [ ] Summary honest.
- **Test plan:** unit (no stored change beyond the end), manual script (extend a session and read its summary).
- **Sources:** our design.
- **Baseline:** no rule covers what an extend never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
