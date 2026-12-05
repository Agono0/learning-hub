# 08.325 Ambient focus: a session the user runs while waiting in a queue

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user starts from the menu bar is AMB-23200, a session the user hears with the screen off is AMB-32100, and the focus timer lives in `packages/core/src/focus-timer.ts`.

### AMB-32500 A session the user runs while waiting in a queue

- **Parent / sub-features:** child of AMB-23200, children AMB-32500.1 (the short session), AMB-32500.2 (the user), AMB-32500.3 (limits)
- **What it does:** Lets a user run a short session while they wait in a queue, and never counts waiting time as focus on its own.
- **Rules and edge cases:**
  - 1. A user starts a short session while they wait, on the rule in AMB-23200.
  - 2. The app never counts time a user did not start as focus, on the rule in AMB-32504.
  - 3. A user who starts it sees how long is left in plain words, on the rule in AMB-32500.
  - 4. The app never changes the user's own length for a queue, on the rule in AMB-32500.
  - 5. A user whose turn comes before the end can stop it in one tap, on the rule in AMB-32502.
  - 6. The app never counts a stopped session as a finished one, on the rule in AMB-32504.
  - 7. A user who comes back later sees the time they did focus kept, on the rule in AMB-32501.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: short.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] Short session works.
  - [ ] Nothing counted unstarted.
  - [ ] Time left shown.
  - [ ] Length kept.
  - [ ] Stop in one tap.
- **Test plan:** unit (short path), manual script (run a short session and stop it early).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs a session's own timer at commit 37105ab and no rule covers a session while waiting in a queue.
- **Arabic and RTL:** The time left reads in the user's own direction.

### AMB-32501 A session the user stops when their turn comes

- **Parent / sub-features:** child of AMB-32500, children AMB-32501.1 (the stop), AMB-32501.2 (the user), AMB-32501.3 (limits)
- **What it does:** Stops a session the moment the user says so and keeps the time they focused, and never asks them to confirm twice.
- **Rules and edge cases:**
  - 1. A user stops a session in one tap when their turn comes, on the rule in AMB-23200.
  - 2. The app never asks a second time before stopping, on the rule in AMB-32504.
  - 3. A user who stops sees the time they focused in plain words, on the rule in AMB-32501.
  - 4. The app never counts the time after the stop, on the rule in AMB-32501.
  - 5. A user who starts again after a stop sees a fresh timer, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never counts a stopped session as a broken one, on the rule in AMB-32504.
  - 7. A user who stops with sound playing hears it fade at once, on the rule in AMB-32501.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: stopped.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32500.
- **Acceptance:**
  - [ ] One tap stops.
  - [ ] No second ask.
  - [ ] Time shown.
  - [ ] Nothing after the stop.
  - [ ] Sound fades.
- **Test plan:** unit (stop path), manual script (stop a session mid way).
- **Sources:** our design.
- **Baseline:** no rule covers a session stopped when the user's turn comes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32502 A session that ends while the user is not looking

- **Parent / sub-features:** child of AMB-32500, children AMB-32502.1 (the end), AMB-32502.2 (the user), AMB-32502.3 (limits)
- **What it does:** Ends a session quietly when the user is not looking at the phone, and never makes a sound in a public place without their yes.
- **Rules and edge cases:**
  - 1. A session ends quietly when the user is not looking, on the rule in AMB-23200.
  - 2. The app never makes a sound in a public place without the user's yes, on the rule in AMB-32504.
  - 3. A user who looks later sees the session ended and its own time kept, on the rule in AMB-32502.
  - 4. The app never keeps a session running to catch the user's attention, on the rule in AMB-32502.
  - 5. A user who turned the end sound on hears it as they chose, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a quiet end as a missed one, on the rule in AMB-32504.
  - 7. A user who starts another session sees a clean start, on the rule in AMB-32502.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: ended quietly.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32500.
- **Acceptance:**
  - [ ] Quiet end.
  - [ ] No sound unasked.
  - [ ] Time kept.
  - [ ] Nothing runs on.
  - [ ] Chosen sound plays.
- **Test plan:** unit (quiet path), manual script (let a session end with the phone in a pocket).
- **Sources:** our design.
- **Baseline:** no rule covers a session that ends while the user is not looking at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32503 A session the user runs in a queue twice in one day

- **Parent / sub-features:** child of AMB-32500, children AMB-32503.1 (the repeats), AMB-32503.2 (the user), AMB-32503.3 (limits)
- **What it does:** Keeps two short sessions in one day apart, and never adds them into one long session.
- **Rules and edge cases:**
  - 1. Two short sessions in one day stay two, on the rule in AMB-23200.
  - 2. The app never adds two sessions into one, on the rule in AMB-32504.
  - 3. A user who runs both sees each one's own time in their history, on the rule in AMB-32503.
  - 4. The app never changes the first session's own time for a second, on the rule in AMB-32503.
  - 5. A user who looks at the day sees the total and both parts, on the rule in AMB-32500.
  - 6. The app never counts a short session as half a session, on the rule in AMB-32504.
  - 7. A user who runs a third sees it kept apart too, on the rule in AMB-32503.
- **Data:** each session's own time.
- **API and events:** none.
- **UI:** the history; states: two sessions.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for each session's own record.
- **Dependencies:** AMB-32500.
- **Acceptance:**
  - [ ] Two stay two.
  - [ ] Nothing merged.
  - [ ] Each time shown.
  - [ ] Total and parts.
  - [ ] Third kept apart.
- **Test plan:** unit (repeat path), manual script (run two short sessions in one day).
- **Sources:** our design.
- **Baseline:** no rule covers two short sessions in one day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32504 What a short session never changes

- **Parent / sub-features:** child of AMB-32500, children AMB-32504.1 (the limits), AMB-32504.2 (the user), AMB-32504.3 (limits)
- **What it does:** Keeps a short session a real session, and never a change to the user's own settings, sounds or history.
- **Rules and edge cases:**
  - 1. A short session never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 2. A short session never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. A short session never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 4. A short session never changes another session's own time, on the rule in AMB-32504.
  - 5. A short session never changes what the app stores about the user's own day, on the rule in AMB-32504.
  - 6. A short session never changes another person's own session, on the rule in AMB-32504.
  - 7. A short session never changes the user's own reminders, on the rule in AMB-32504.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any short session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32500.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] Volume kept.
  - [ ] Other times kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (run a short session and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a short session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
