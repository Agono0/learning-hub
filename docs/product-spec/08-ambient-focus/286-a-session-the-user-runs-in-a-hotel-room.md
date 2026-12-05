# 08.286 Ambient focus: a session the user runs in a hotel room

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene heard through the home's own speakers is AMB-25300, a scene a neighbour can hear is AMB-20000, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-28600 A session the user runs in a hotel room

- **Parent / sub-features:** child of AMB-25300, children AMB-28600.1 (the room), AMB-28600.2 (the user), AMB-28600.3 (limits)
- **What it does:** Plays a scene in a room the user does not own, and never connects to a speaker that belongs to someone else.
- **Rules and edge cases:**
  - 1. A session in a hotel room plays on the phone or the user's own earphones, on the rule in AMB-25300.
  - 2. The app never connects to a speaker the user does not own, on the rule in AMB-28604.
  - 3. A user who opens the app in a hotel room sees their own scenes, on the rule in AMB-28600.
  - 4. The app never asks the hotel's own network for anything about the room, on the rule in AMB-28604.
  - 5. A user who plays a scene at night hears it at the level they set, on the rule in AMB-28600.
  - 6. The app never counts a session away from home as a different scene, on the rule in AMB-15603.
  - 7. A user who leaves the room hears the session keep playing on the phone, on the rule in AMB-28300.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: away from home.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25300.
- **Acceptance:**
  - [ ] Plays on the phone.
  - [ ] No foreign speaker.
  - [ ] Own scenes shown.
  - [ ] Level as set.
  - [ ] Keeps playing on leaving.
- **Test plan:** unit (away path), manual script (start a session in a room whose speakers belong to someone else).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a session in a hotel room.
- **Arabic and RTL:** Direction independent.

### AMB-28601 A scene that could reach the next room

- **Parent / sub-features:** child of AMB-28600, children AMB-28601.1 (the next room), AMB-28601.2 (the user), AMB-28601.3 (limits)
- **What it does:** Tells a user when a scene at their level could be heard through the wall, and never turns the level down for them.
- **Rules and edge cases:**
  - 1. A scene at a level that could reach the next room says so in one plain line, on the rule in AMB-20000.
  - 2. The app never turns the level down on the user's behalf, on the rule in AMB-28604.
  - 3. A user who sees the line can lower the level themselves, on the rule in AMB-28601.
  - 4. The app never shows the line at a level that cannot reach a wall, on the rule in AMB-28601.
  - 5. A user who wears earphones sees no line, on the rule in AMB-28600.
  - 6. The app never tells the user the room's own walls are thin as a fact, on the rule in AMB-28604.
  - 7. A user who lowers the level sees the line go, on the rule in AMB-28601.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: level could carry.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28600.
- **Acceptance:**
  - [ ] Line at a high level.
  - [ ] Nothing turned down.
  - [ ] Lowering it clears the line.
  - [ ] No line with earphones.
  - [ ] No claim about the walls.
- **Test plan:** unit (level path), manual script (raise the level in a quiet room and read the line).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that could reach the next room at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-28602 A session that crosses a time zone

- **Parent / sub-features:** child of AMB-28600, children AMB-28602.1 (the zone), AMB-28602.2 (the user), AMB-28602.3 (limits)
- **What it does:** Shows a session's own times in the phone's current zone, and never shifts the user's own record by the hours they flew.
- **Rules and edge cases:**
  - 1. A session's own times show in the phone's current zone, on the rule in AMB-28600.
  - 2. The app never shifts the user's own record by a zone change, on the rule in AMB-28604.
  - 3. A user who flies east sees their stretch counted as heard, on the rule in AMB-15603.
  - 4. The app never counts a session twice across a zone change, on the rule in AMB-28602.
  - 5. A user who sets a session to start later sees it start at the phone's own time, on the rule in AMB-25200.
  - 6. The app never changes a scene's own schedule for a zone, on the rule in AMB-27300.
  - 7. A user who returns home sees their own record as it was, on the rule in AMB-28602.
- **Data:** the session's own times and the user's own record.
- **API and events:** none.
- **UI:** the record; states: another zone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own record.
- **Dependencies:** AMB-28600.
- **Acceptance:**
  - [ ] Current zone shown.
  - [ ] Record not shifted.
  - [ ] Stretch counted once.
  - [ ] Start time local.
  - [ ] Record as it was at home.
- **Test plan:** unit (zone path), manual script (change the phone's zone and open the record).
- **Sources:** our design.
- **Baseline:** no rule covers a session that crosses a time zone at commit 37105ab.
- **Arabic and RTL:** Times read in the user's own direction, and any scene name in its own.

### AMB-28603 A session the user runs with the phone on a hotel's own network

- **Parent / sub-features:** child of AMB-28600, children AMB-28603.1 (the network), AMB-28603.2 (the user), AMB-28603.3 (limits)
- **What it does:** Plays a scene through a network the user does not trust, and never sends what they are listening to over it.
- **Rules and edge cases:**
  - 1. A scene plays from the phone's own files on a network the user does not trust, on the rule in AMB-18000.
  - 2. The app never sends what the user is listening to over a network it does not trust, on the rule in AMB-28604.
  - 3. A user on a hotel's own network sees a plain line about it once, on the rule in AMB-28603.
  - 4. The app never asks the user to sign in to a network page, on the rule in AMB-28603.
  - 5. A user whose network asks for a sign in hears the scene keep playing, on the rule in AMB-28600.
  - 6. The app never counts an untrusted network as an error, on the rule in AMB-28604.
  - 7. A user who moves to their own data hears no change in the scene, on the rule in AMB-28603.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: untrusted network.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28600.
- **Acceptance:**
  - [ ] Plays from the phone.
  - [ ] Nothing sent about listening.
  - [ ] Line once.
  - [ ] No sign in asked.
  - [ ] No change on moving networks.
- **Test plan:** unit (network path), manual script (run a session on a network with a sign in page).
- **Sources:** our design.
- **Baseline:** no rule covers a session on a hotel's own network at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-28604 What a room the user does not own never changes

- **Parent / sub-features:** child of AMB-28600, children AMB-28604.1 (the limits), AMB-28604.2 (the user), AMB-28604.3 (limits)
- **What it does:** Keeps a strange room a place the user listens in, and never a change to their scenes, their record, or the app's own settings.
- **Rules and edge cases:**
  - 1. A strange room never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. A strange room never changes the user's own record, on the rule in AMB-15603.
  - 3. A strange room never changes the app's own default scene, on the rule in AMB-21000.
  - 4. A strange room never changes the phone's own volume, on the rule in AMB-9600.
  - 5. A strange room never changes another person's own session, on the rule in AMB-23600.
  - 6. A strange room never changes what the app stores about the user, on the rule in AMB-28604.
  - 7. A strange room never changes the user's own settings for their home's speakers, on the rule in AMB-25300.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28600.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record kept.
  - [ ] Default kept.
  - [ ] Volume kept.
  - [ ] Home settings kept.
- **Test plan:** unit (no stored change), manual script (run a session in another building and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a room the user does not own never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
