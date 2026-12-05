# 08.245 Ambient focus: a focus session with the phone in a pocket

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The media buttons are AMB-5500, a session while the phone charges is AMB-18000, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-24500 A focus session with the phone in a pocket

- **Parent / sub-features:** child of AMB-18000, children AMB-24500.1 (the pocket), AMB-24500.2 (the user), AMB-24500.3 (limits)
- **What it does:** Keeps a session running with the screen off and the phone in a pocket, and never stops it because the phone moved.
- **Rules and edge cases:**
  - 1. A session keeps running when the user puts the phone in a pocket, on the rule in AMB-18000.
  - 2. The app never stops a session because the phone moved, on the rule in AMB-24504.
  - 3. A user who takes the phone out finds the session where it should be, on the rule in AMB-5500.
  - 4. The app never counts a pocketed session as paused, on the rule in AMB-24501.
  - 5. A session in a pocket keeps its own timer counting, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never lights the screen for a pocketed session's own ticks.
  - 7. A session in a pocket keeps its own sound at the level the user set, on the rule in AMB-9600.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: pocketed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-18000.
- **Acceptance:**
  - [ ] Keeps running.
  - [ ] Nothing stops it.
  - [ ] State right on return.
  - [ ] Timer counts.
  - [ ] Screen stays dark.
- **Test plan:** unit (state across screen off), manual script (start a session and pocket the phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own state at commit 37105ab and no rule covers a pocketed session.
- **Arabic and RTL:** Direction independent.

### AMB-24501 A session the phone's own battery saver shortens

- **Parent / sub-features:** child of AMB-24500, children AMB-24501.1 (the saver), AMB-24501.2 (the user), AMB-24501.3 (limits)
- **What it does:** Keeps a session honest when the phone's own battery saver cuts its sound, and never shows a session as running when it is silent.
- **Rules and edge cases:**
  - 1. A session whose sound the phone cut shows that its sound stopped, on the rule in AMB-24500.
  - 2. The app never shows a silent session as playing, on the rule in AMB-24504.
  - 3. A user who finds the sound gone sees the reason on their own session screen, on the rule in AMB-9600.
  - 4. The app never turns the phone's own saver off, on the rule in AMB-24504.
  - 5. A session whose sound stopped keeps its own timer counting, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never counts a silent stretch as listening time, on the rule in AMB-15603.
  - 7. A session that comes back when the phone charges shows the sound back, on the rule in AMB-22800.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: sound stopped.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-24500.
- **Acceptance:**
  - [ ] Stop shown.
  - [ ] Not called playing.
  - [ ] Reason visible.
  - [ ] Saver untouched.
  - [ ] Not counted as listening.
- **Test plan:** unit (silent state), manual script (start a session and turn on the phone's saver).
- **Sources:** our design.
- **Baseline:** no rule covers a battery saver that cuts a session's sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24502 A session the user ends without looking

- **Parent / sub-features:** child of AMB-24500, children AMB-24502.1 (the end), AMB-24502.2 (the user), AMB-24502.3 (limits)
- **What it does:** Lets a user end a pocketed session from the phone's own buttons, and never leaves the sound playing after it.
- **Rules and edge cases:**
  - 1. A user ends a pocketed session with the phone's own pause button, on the rule in AMB-5500.
  - 2. The app never keeps the sound playing after the user ends the session, on the rule in AMB-24500.
  - 3. A user who ends a session sees the summary when they next look, on the rule in AMB-15603.
  - 4. The app never asks the user to confirm an end they asked for, on the rule in AMB-5500.
  - 5. A session ended from the phone's own buttons counts as ended by the user, on the rule in AMB-15603.
  - 6. The app never resumes a session the user ended, on the rule in AMB-24504.
  - 7. A session ended in a pocket leaves no sound on the next session, on the rule in AMB-9600.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: ended.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-24500.
- **Acceptance:**
  - [ ] Ends from the buttons.
  - [ ] Sound stops.
  - [ ] Summary kept.
  - [ ] No confirm.
  - [ ] Never resumed.
- **Test plan:** unit (end path), manual script (end a pocketed session from the phone's buttons).
- **Sources:** our design.
- **Baseline:** no rule covers a session ended without looking at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24503 A pocketed session and the phone's own lock

- **Parent / sub-features:** child of AMB-24500, children AMB-24503.1 (the lock), AMB-24503.2 (the user), AMB-24503.3 (limits)
- **What it does:** Keeps a session running through a lock and never asks the user to unlock to keep it going.
- **Rules and edge cases:**
  - 1. A session keeps running when the phone locks, on the rule in AMB-24500.
  - 2. The app never asks the user to unlock to keep a session going, on the rule in AMB-24504.
  - 3. A user who unlocks sees the session's own screen as they left it, on the rule in AMB-5500.
  - 4. The app never counts a lock as a pause, on the rule in AMB-24501.
  - 5. A session that ran through a lock counts the locked stretch, on the rule in AMB-15603.
  - 6. The app never shows a lock screen notice about the session, on the rule in AMB-23200.
  - 7. A session on a phone with no lock keeps running the same way, on the rule in AMB-24500.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: locked.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-24500.
- **Acceptance:**
  - [ ] Runs through a lock.
  - [ ] No unlock asked.
  - [ ] Screen as left.
  - [ ] Not a pause.
  - [ ] Stretch counted.
- **Test plan:** unit (lock state), manual script (lock the phone mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a pocketed session and the phone's own lock at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24504 What a pocketed session never changes

- **Parent / sub-features:** child of AMB-24500, children AMB-24504.1 (the limits), AMB-24504.2 (the user), AMB-24504.3 (limits)
- **What it does:** Keeps a pocketed session the same session, and never a change to the user's own settings, their sound, or their own record.
- **Rules and edge cases:**
  - 1. A pocketed session never changes the user's own sound level, on the rule in AMB-9600.
  - 2. A pocketed session never changes the phone's own settings, on the rule in AMB-24501.
  - 3. A pocketed session never changes the user's own record beyond its own stretch, on the rule in AMB-15603.
  - 4. A pocketed session never changes another session the user has running, on the rule in AMB-24500.
  - 5. A pocketed session never changes the scene's own parts, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 6. A pocketed session never changes what the user hears after it ends, on the rule in AMB-24502.
  - 7. A pocketed session never changes the phone's own volume, on the rule in AMB-9600.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any pocket.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-24500.
- **Acceptance:**
  - [ ] Level untouched.
  - [ ] Phone untouched.
  - [ ] Record honest.
  - [ ] Other sessions untouched.
  - [ ] Volume untouched.
- **Test plan:** unit (no stored change beyond the stretch), manual script (pocket a session and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a pocketed session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
