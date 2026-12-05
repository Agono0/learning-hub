# 08.248 Ambient focus: a focus session with a friend nearby

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user plays for a short nap is AMB-23300, the audio engine is `apps/web/src/lib/audio-engine.ts`, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-24800 A focus session with a friend nearby

- **Parent / sub-features:** child of AMB-23300, children AMB-24800.1 (the session), AMB-24800.2 (the user), AMB-24800.3 (limits)
- **What it does:** Lets a user run a session whose sound is meant for a room with another person in it, and never turns their session into one shared with them.
- **Rules and edge cases:**
  - 1. A user marks a session as one for a room with another person, on the rule in AMB-23300.
  - 2. The app never joins another person's device to the session, on the rule in AMB-24804.
  - 3. A session marked that way keeps its own sound at a level the user sets, on the rule in AMB-9600.
  - 4. The app never tells the other person that a session is running, on the rule in AMB-24802.
  - 5. A session for a room keeps its own timer counting, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never plays a sound the user has not chosen because a room is mentioned.
  - 7. A user who ends the session ends it for themselves alone, on the rule in AMB-24803.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: for a room.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the session's own sound.
- **Dependencies:** AMB-23300.
- **Acceptance:**
  - [ ] Marked as for a room.
  - [ ] Nothing joined.
  - [ ] Level kept.
  - [ ] Other person not told.
  - [ ] Ends alone.
- **Test plan:** unit (room flag), manual script (start a session marked for a room).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a session's own sound at commit 37105ab and no rule covers a session for a room with another person.
- **Arabic and RTL:** Direction independent.

### AMB-24801 A session whose sound the other person hears

- **Parent / sub-features:** child of AMB-24800, children AMB-24801.1 (the hearing), AMB-24801.2 (the user), AMB-24801.3 (limits)
- **What it does:** Keeps the app honest that a phone's own speaker carries sound to whoever is in the room, and never claims the session is private.
- **Rules and edge cases:**
  - 1. A session on a phone's own speaker says that the sound carries to the room, on the rule in AMB-24800.
  - 2. The app never claims a session on a speaker is private to the user, on the rule in AMB-24804.
  - 3. A user on headphones sees no such line, on the rule in AMB-24800.
  - 4. The app never reads which headphones are connected, on the rule in AMB-24804.
  - 5. A session whose line the user closed stays closed for that session, on the rule in AMB-24802.
  - 6. The app never changes the phone's own volume when the line appears, on the rule in AMB-9600.
  - 7. A user who switches to headphones mid session finds the line gone, on the rule in AMB-24800.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: speaker, headphones.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the session's own sound.
- **Dependencies:** AMB-24800.
- **Acceptance:**
  - [ ] Line on a speaker.
  - [ ] No privacy claim.
  - [ ] No line on headphones.
  - [ ] Volume untouched.
  - [ ] Line follows the switch.
- **Test plan:** unit (output route), manual script (start a session on a speaker and switch to headphones).
- **Sources:** our design.
- **Baseline:** no rule covers a session the other person hears at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24802 A session the user hides from a glance

- **Parent / sub-features:** child of AMB-24800, children AMB-24802.1 (the hide), AMB-24802.2 (the user), AMB-24802.3 (limits)
- **What it does:** Lets a user keep a session's own screen plain when someone else is in the room, and never keeps the sound from running.
- **Rules and edge cases:**
  - 1. A hidden session shows a plain screen with only a stop control, on the rule in AMB-24800.
  - 2. The app never stops the sound because the screen is plain, on the rule in AMB-24803.
  - 3. A user who hides a session keeps their own timer counting, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. The app never shows the session's own name or scene on a hidden screen, on the rule in AMB-24800.
  - 5. A hidden session's own summary shows when the user unhides it, on the rule in AMB-15603.
  - 6. The app never tells another person the screen is hidden, on the rule in AMB-24804.
  - 7. A user who hides a session and leaves the phone keeps it hidden, on the rule in AMB-24802.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: hidden.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the session's own sound.
- **Dependencies:** AMB-24800.
- **Acceptance:**
  - [ ] Plain screen.
  - [ ] Sound keeps running.
  - [ ] Timer counts.
  - [ ] Nothing named.
  - [ ] Summary on unhide.
- **Test plan:** unit (hidden state), manual script (hide a session and read the screen).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user hides from a glance at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24803 A session that ends while the room is quiet

- **Parent / sub-features:** child of AMB-24800, children AMB-24803.1 (the end), AMB-24803.2 (the user), AMB-24803.3 (limits)
- **What it does:** Ends a session without a sudden loud sound when the user asked for a quiet end, and never leaves the sound running.
- **Rules and edge cases:**
  - 1. A session marked for a room ends with the sound fading out, on the rule in AMB-24800.
  - 2. The app never plays a loud end sound for a session marked that way, on the rule in AMB-24804.
  - 3. A user who ends the session early hears the same fade, on the rule in AMB-24803.
  - 4. The app never keeps the sound at its level through the fade, on the rule in AMB-9600.
  - 5. A session whose fade the user stops ends at once, on the rule in AMB-24803.
  - 6. The app never fades for a session the user did not mark, on the rule in AMB-23300.
  - 7. A session that faded out leaves the phone's own volume where it was, on the rule in AMB-9600.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: fading.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the session's own sound.
- **Dependencies:** AMB-24800.
- **Acceptance:**
  - [ ] Fades out.
  - [ ] No loud end.
  - [ ] Early end fades too.
  - [ ] Volume kept.
  - [ ] No fade unmarked.
- **Test plan:** unit (fade path), manual script (end a room session and listen).
- **Sources:** our design.
- **Baseline:** no rule covers a session that ends while the room is quiet at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24804 What a session for a room never changes

- **Parent / sub-features:** child of AMB-24800, children AMB-24804.1 (the limits), AMB-24804.2 (the user), AMB-24804.3 (limits)
- **What it does:** Keeps a session for a room the user's own session, and never a share, a join, or a change to anyone else's device.
- **Rules and edge cases:**
  - 1. A session for a room never sends anything to another person's device, on the rule in AMB-24800.
  - 2. A session for a room never changes the user's own scene list, on the rule in AMB-200.
  - 3. A session for a room never changes the user's own record beyond its own stretch, on the rule in AMB-15603.
  - 4. A session for a room never changes the phone's own volume or output, on the rule in AMB-24801.
  - 5. A session for a room never changes the app's own settings, on the rule in AMB-9600.
  - 6. A session for a room never reaches another user's own sessions, on the rule in AMB-24800.
  - 7. A session for a room never changes what the next session sounds like, on the rule in AMB-24803.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any room session.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the session's own sound.
- **Dependencies:** AMB-24800.
- **Acceptance:**
  - [ ] Nothing sent.
  - [ ] Scenes untouched.
  - [ ] Record honest.
  - [ ] Volume untouched.
  - [ ] Next session normal.
- **Test plan:** unit (no outgoing path), manual script (run a room session and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a session for a room never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
