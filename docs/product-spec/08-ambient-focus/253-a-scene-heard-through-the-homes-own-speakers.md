# 08.253 Ambient focus: a scene heard through the home's own speakers

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene played through a car's own speakers is AMB-23000, the audio engine is `apps/web/src/lib/audio-engine.ts`, and a scene the user hears on a laptop speaker is AMB-21600.

### AMB-25300 A scene heard through the home's own speakers

- **Parent / sub-features:** child of AMB-23000, children AMB-25300.1 (the speakers), AMB-25300.2 (the user), AMB-25300.3 (limits)
- **What it does:** Plays a scene through the speakers in a room and never shows the phone as the thing playing it.
- **Rules and edge cases:**
  - 1. A user picks the home's own speakers as where a scene plays, on the rule in AMB-23000.
  - 2. The app never shows the phone as playing while the room's speakers carry the sound, on the rule in AMB-25304.
  - 3. A user who picks the speakers hears the scene at the level the scene carries, on the rule in AMB-9600.
  - 4. The app never turns the phone's own speaker up when the room's speakers are chosen, on the rule in AMB-25302.
  - 5. A scene that plays through the room's speakers keeps the session's own timer counting, on the rule in AMB-25302.
  - 6. The app never plays through a speaker the user did not pick, on the rule in AMB-25304.
  - 7. A user who goes back to the phone's own speaker hears the scene there at once, on the rule in AMB-25302.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: room speakers.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-23000.
- **Acceptance:**
  - [ ] Room speakers play.
  - [ ] Phone not called playing.
  - [ ] Scene level kept.
  - [ ] Timer counts.
  - [ ] Switch back works.
- **Test plan:** unit (output route), manual script (play a scene on the room's speakers).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers the home's own speakers.
- **Arabic and RTL:** Direction independent.

### AMB-25301 A group of the home's speakers

- **Parent / sub-features:** child of AMB-25300, children AMB-25301.1 (the group), AMB-25301.2 (the user), AMB-25301.3 (limits)
- **What it does:** Plays a scene through several speakers at once and never sets them at different levels behind the user's back.
- **Rules and edge cases:**
  - 1. A user plays a scene through a group of speakers, on the rule in AMB-25300.
  - 2. The app never sets one speaker in the group at another level, on the rule in AMB-25304.
  - 3. A user who plays through a group hears the same scene from each speaker, on the rule in AMB-25300.
  - 4. The app never adds a speaker to the group the user did not add, on the rule in AMB-25301.
  - 5. A group whose own speakers differ in delay plays the scene as the room's own setting has it, on the rule in AMB-25303.
  - 6. The app never counts a group as several sessions, on the rule in AMB-15603.
  - 7. A user who plays through one speaker of the group hears only that one, on the rule in AMB-25300.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: speaker group.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25300.
- **Acceptance:**
  - [ ] Group plays.
  - [ ] Levels equal.
  - [ ] Nothing added.
  - [ ] One session.
  - [ ] Single speaker works.
- **Test plan:** unit (group route), manual script (play a scene through two speakers).
- **Sources:** our design.
- **Baseline:** no rule covers a group of the home's speakers at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25302 A session on the room's speakers and the phone

- **Parent / sub-features:** child of AMB-25300, children AMB-25302.1 (the pair), AMB-25302.2 (the user), AMB-25302.3 (limits)
- **What it does:** Keeps the phone's own screen and the room's sound in step through a session, and never leaves one playing after the other stopped.
- **Rules and edge cases:**
  - 1. A user ends a session on the phone and the room's speakers stop, on the rule in AMB-25300.
  - 2. The app never keeps the room's speakers playing after the session ended, on the rule in AMB-25304.
  - 3. A user who pauses on the phone hears the room's speakers pause too, on the rule in AMB-5500.
  - 4. The app never shows the session as playing when the room's speakers went quiet, on the rule in AMB-25303.
  - 5. A phone that leaves the home's own network ends the room's sound, on the rule in AMB-25300.
  - 6. The app never moves a session to the phone's own speaker without the user's own word, on the rule in AMB-25300.
  - 7. A session ended on the room's own control shows as ended on the phone, on the rule in AMB-25302.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: phone and speakers.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25300.
- **Acceptance:**
  - [ ] End stops the room.
  - [ ] Pause both.
  - [ ] Quiet shown.
  - [ ] Leaving the network ends it.
  - [ ] No silent move.
- **Test plan:** unit (paired control), manual script (end a session from the phone while the room plays).
- **Sources:** our design.
- **Baseline:** no rule covers a session on the room's speakers and the phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25303 A speaker that drops out mid session

- **Parent / sub-features:** child of AMB-25300, children AMB-25303.1 (the drop), AMB-25303.2 (the user), AMB-25303.3 (limits)
- **What it does:** Tells a user when one speaker of the home's own went quiet, and never keeps the session running as if the room still heard it.
- **Rules and edge cases:**
  - 1. A speaker that drops out shows on the session's own screen, on the rule in AMB-25300.
  - 2. The app never shows a session as playing in a room where the speakers went quiet, on the rule in AMB-25304.
  - 3. A user whose speaker dropped keeps the session's own timer counting, on the rule in AMB-25302.
  - 4. The app never turns the phone's own speaker on to cover a dropped one, on the rule in AMB-25300.
  - 5. A speaker that comes back joins the session where it is, on the rule in AMB-25301.
  - 6. The app never counts a dropped stretch as heard in the room, on the rule in AMB-15603.
  - 7. A user who ends a session after a drop ends it for every speaker, on the rule in AMB-25302.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: speaker dropped.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25300.
- **Acceptance:**
  - [ ] Drop shown.
  - [ ] Not called playing.
  - [ ] Timer counts.
  - [ ] No cover up.
  - [ ] Return joins.
- **Test plan:** unit (drop path), manual script (turn a speaker off mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a speaker that drops out mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25304 What a session on the room's speakers never changes

- **Parent / sub-features:** child of AMB-25300, children AMB-25304.1 (the limits), AMB-25304.2 (the user), AMB-25304.3 (limits)
- **What it does:** Keeps the room's speakers where a session plays, and never a change to the home's own settings, the scene, or anyone else's listening.
- **Rules and edge cases:**
  - 1. A session on the room's speakers never changes the home's own speaker settings, on the rule in AMB-25301.
  - 2. A session on the room's speakers never changes the scene or its levels, on the rule in AMB-200.
  - 3. A session on the room's speakers never changes another person's own session in the home, on the rule in AMB-25300.
  - 4. A session on the room's speakers never changes the phone's own volume, on the rule in AMB-9600.
  - 5. A session on the room's speakers never changes the user's own record beyond its own stretch, on the rule in AMB-15603.
  - 6. A session on the room's speakers never reaches a speaker outside the home's own group, on the rule in AMB-25301.
  - 7. A session on the room's speakers never changes what the user hears next on the phone, on the rule in AMB-25302.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any room session.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25300.
- **Acceptance:**
  - [ ] Home settings untouched.
  - [ ] Scene untouched.
  - [ ] Others untouched.
  - [ ] Volume untouched.
  - [ ] No outside speaker.
- **Test plan:** unit (no stored change beyond the stretch), manual script (run a session on the room's speakers and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a session on the room's speakers never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
