# 08.327 Ambient focus: a session the user starts from the home screen

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user starts from the menu bar is AMB-23200, a session the user starts from a key press is AMB-32000, and a session's own settings live in `packages/db/src/repos/focus-extras.ts`.

### AMB-32700 A session the user starts from the home screen

- **Parent / sub-features:** child of AMB-23200, children AMB-32700.1 (the tap), AMB-32700.2 (the user), AMB-32700.3 (limits)
- **What it does:** Starts a session from a tap on the home screen with the user's own last settings, and never starts one from a tap the user did not make.
- **Rules and edge cases:**
  - 1. A user starts a session with one tap on the home screen, on the rule in AMB-23200.
  - 2. The app never starts a session from a tap the user did not make, on the rule in AMB-32704.
  - 3. A user who taps sees the session start with their own last settings, on the rule in AMB-32700.
  - 4. The app never changes the user's own last settings for a tap, on the rule in AMB-32700.
  - 5. A session started this way runs as any other, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never counts a tap as a session the user set up, on the rule in AMB-32704.
  - 7. A user who taps while a session runs sees that session, not a second one, on the rule in AMB-32702.
- **Data:** the user's own last settings.
- **API and events:** none.
- **UI:** the home screen; states: tapped.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] One tap starts.
  - [ ] Nothing starts unasked.
  - [ ] Last settings used.
  - [ ] Settings kept.
  - [ ] No second session.
- **Test plan:** unit (tap path), manual script (start a session from the home screen).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the user's own settings at commit 37105ab and no rule covers a start from the home screen.
- **Arabic and RTL:** Direction independent.

### AMB-32701 A home screen shortcut the user removes

- **Parent / sub-features:** child of AMB-32700, children AMB-32701.1 (the removal), AMB-32701.2 (the user), AMB-32701.3 (limits)
- **What it does:** Removes the home screen shortcut and keeps the user's own settings, and never removes the app itself.
- **Rules and edge cases:**
  - 1. A user removes the home screen shortcut, on the rule in AMB-23200.
  - 2. The app never removes itself or its own sounds for a shortcut, on the rule in AMB-32704.
  - 3. A user who removes it sees the app still in their own list, on the rule in AMB-32701.
  - 4. The app never changes the user's own last settings for a removal, on the rule in AMB-32701.
  - 5. A user who opens the app sees it as before, on the rule in AMB-32700.
  - 6. The app never counts a removed shortcut as an uninstall, on the rule in AMB-32704.
  - 7. A user who adds it again sees one tap start a session, on the rule in AMB-32701.
- **Data:** the user's own settings.
- **API and events:** none.
- **UI:** the home screen; states: shortcut removed.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-32700.
- **Acceptance:**
  - [ ] Shortcut gone.
  - [ ] App kept.
  - [ ] App still listed.
  - [ ] Settings kept.
  - [ ] Adding it again works.
- **Test plan:** unit (removal path), manual script (remove and re-add the shortcut).
- **Sources:** our design.
- **Baseline:** no rule covers a home screen shortcut the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32702 A tap while a session is already running

- **Parent / sub-features:** child of AMB-32700, children AMB-32702.1 (the second tap), AMB-32702.2 (the user), AMB-32702.3 (limits)
- **What it does:** Opens the running session on a second tap, and never starts a second session beside it.
- **Rules and edge cases:**
  - 1. A second tap opens the session already running, on the rule in AMB-23200.
  - 2. The app never runs two sessions at once from the home screen, on the rule in AMB-32704.
  - 3. A user who taps twice sees one session with its own time, on the rule in AMB-32702.
  - 4. The app never restarts the running session's own time, on the rule in AMB-32702.
  - 5. A user who ends it from there sees the time kept, on the rule in AMB-32700.
  - 6. The app never counts a second tap as a new session, on the rule in AMB-32704.
  - 7. A user who taps after the end sees a fresh session, on the rule in AMB-32702.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: opened from a tap.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32700.
- **Acceptance:**
  - [ ] Opens the running one.
  - [ ] Only one session.
  - [ ] Time not restarted.
  - [ ] End keeps time.
  - [ ] Fresh after the end.
- **Test plan:** unit (second tap path), manual script (tap the shortcut during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a tap while a session is already running at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32703 A shortcut that opens the wrong session length

- **Parent / sub-features:** child of AMB-32700, children AMB-32703.1 (the length), AMB-32703.2 (the user), AMB-32703.3 (limits)
- **What it does:** Starts the length the user last picked, and says plainly which length it used when that is not the one they expected.
- **Rules and edge cases:**
  - 1. A tap starts the length the user last picked, on the rule in AMB-23200.
  - 2. The app never starts a length the user did not pick, on the rule in AMB-32704.
  - 3. A user who expected another length sees one plain line with the one used, on the rule in AMB-32703.
  - 4. The app never changes the user's own last length without a pick, on the rule in AMB-32703.
  - 5. A user who changes the length sees the next tap use it, on the rule in AMB-32700.
  - 6. The app never counts a wrong length as a broken session, on the rule in AMB-32704.
  - 7. A user who ends it early sees the time kept as it ran, on the rule in AMB-32703.
- **Data:** the user's own last length.
- **API and events:** none.
- **UI:** the session; states: length used.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-32700.
- **Acceptance:**
  - [ ] Last length used.
  - [ ] Nothing unasked.
  - [ ] Line shown.
  - [ ] Next tap uses the new length.
  - [ ] Time kept.
- **Test plan:** unit (length path), manual script (change the length and tap the shortcut).
- **Sources:** our design.
- **Baseline:** no rule covers a shortcut that opens the wrong session length at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32704 What a home screen tap never changes

- **Parent / sub-features:** child of AMB-32700, children AMB-32704.1 (the limits), AMB-32704.2 (the user), AMB-32704.3 (limits)
- **What it does:** Keeps a tap a way to start a session, and never a change to the user's settings, sounds or history.
- **Rules and edge cases:**
  - 1. A tap never changes the user's own last settings, on the rule in AMB-32704.
  - 2. A tap never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. A tap never changes the user's own session history, on the rule in AMB-32704.
  - 4. A tap never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 5. A tap never changes another app on the user's own home screen, on the rule in AMB-32704.
  - 6. A tap never changes another person's own session, on the rule in AMB-32704.
  - 7. A tap never changes what the app stores about the user's own time, on the rule in AMB-32704.
- **Data:** none.
- **API and events:** none.
- **UI:** the home screen; states: any tap.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-32700.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] History kept.
  - [ ] Volume kept.
  - [ ] Other apps kept.
- **Test plan:** unit (no stored change), manual script (tap the shortcut twice and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a home screen tap never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
