# 08.307 Ambient focus: a scene pack the user removes to free space

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene pack that needs an update is AMB-26800, a scene the user keeps but never plays is AMB-27800, and the pack's own files live in `packages/db/src/repos/audio.ts`.

### AMB-30700 A scene pack the user removes to free space

- **Parent / sub-features:** child of AMB-26800, children AMB-30700.1 (the removal), AMB-30700.2 (the listener), AMB-30700.3 (limits)
- **What it does:** Removes a pack's own files to free space and says how much it freed, and never removes a scene the user kept without a word.
- **Rules and edge cases:**
  - 1. A user removes a pack in one step and sees how much space it freed, on the rule in AMB-26800.
  - 2. The app never removes a scene the user kept without a word, on the rule in AMB-30704.
  - 3. A user who removes a pack sees which scenes it held in plain words, on the rule in AMB-30700.
  - 4. The app never removes another pack's own files, on the rule in AMB-30700.
  - 5. A user who had a scene playing from that pack sees the session stop with one plain line, on the rule in AMB-30702.
  - 6. The app never counts a removed pack as a broken scene, on the rule in AMB-30704.
  - 7. A user who adds the pack again sees the scenes back as they were, on the rule in AMB-30701.
- **Data:** the pack's own files and its scenes.
- **API and events:** none.
- **UI:** the scene list; states: pack removed.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the pack's own files.
- **Dependencies:** AMB-26800.
- **Acceptance:**
  - [ ] Space freed stated.
  - [ ] Nothing removed silently.
  - [ ] Scenes named.
  - [ ] Other packs kept.
  - [ ] Scenes back on re-adding.
- **Test plan:** unit (removal path), manual script (remove a pack and add it again).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the pack's own files at commit 37105ab and no rule covers removing a pack to free space.
- **Arabic and RTL:** The freed amount reads in the user's own direction.

### AMB-30701 A pack the user adds again

- **Parent / sub-features:** child of AMB-30700, children AMB-30701.1 (the return), AMB-30701.2 (the listener), AMB-30701.3 (limits)
- **What it does:** Brings back the scenes a user kept when they add a removed pack again, and never reorders their own list.
- **Rules and edge cases:**
  - 1. A pack added again brings back the scenes the user kept, on the rule in AMB-30700.
  - 2. The app never reorders the user's own scene list on a return, on the rule in AMB-30704.
  - 3. A user who adds the pack sees the scenes where they were, on the rule in AMB-30701.
  - 4. The app never adds a scene the user did not keep, on the rule in AMB-30701.
  - 5. A user who plays a returned scene hears it as before, on the rule in AMB-30700.
  - 6. The app never counts a return as a new pack, on the rule in AMB-30704.
  - 7. A user who removes it again sees the same space freed, on the rule in AMB-30701.
- **Data:** the pack's own scenes.
- **API and events:** none.
- **UI:** the scene list; states: pack back.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the pack's own files.
- **Dependencies:** AMB-30700.
- **Acceptance:**
  - [ ] Kept scenes back.
  - [ ] Order kept.
  - [ ] Nothing extra.
  - [ ] Same sound.
  - [ ] Same space on removal.
- **Test plan:** unit (return path), manual script (remove a pack, add it, play a kept scene).
- **Sources:** our design.
- **Baseline:** no rule covers a pack the user adds again at commit 37105ab.
- **Arabic and RTL:** Direction follows the scene's own name.

### AMB-30702 A session playing from a pack the user removes

- **Parent / sub-features:** child of AMB-30700, children AMB-30702.1 (the stop), AMB-30702.2 (the listener), AMB-30702.3 (limits)
- **What it does:** Stops a session when its own pack goes, and never leaves the timer running against silence.
- **Rules and edge cases:**
  - 1. A session whose pack is removed stops with one plain line, on the rule in AMB-30700.
  - 2. The app never leaves the timer running against silence, on the rule in AMB-30704.
  - 3. A user who sees the line sees the session's own length so far, on the rule in AMB-30702.
  - 4. The app never counts the stop as a break, on the rule in AMB-30702.
  - 5. A user who ends the session sees its own record kept, on the rule in AMB-30700.
  - 6. The app never restarts the session on its own after a return, on the rule in AMB-30704.
  - 7. A user who plays another scene sees a new session, on the rule in AMB-30702.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: pack gone.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the pack's own files.
- **Dependencies:** AMB-30700.
- **Acceptance:**
  - [ ] Session stops.
  - [ ] Timer stops with it.
  - [ ] Length shown.
  - [ ] Record kept.
  - [ ] Nothing restarted.
- **Test plan:** unit (stop path), manual script (remove the pack a session is playing from).
- **Sources:** our design.
- **Baseline:** no rule covers a session playing from a pack the user removes at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30703 A phone with no room for a pack

- **Parent / sub-features:** child of AMB-30700, children AMB-30703.1 (the space), AMB-30703.2 (the listener), AMB-30703.3 (limits)
- **What it does:** Says plainly when the phone has no room for a pack, and never removes another pack to make room.
- **Rules and edge cases:**
  - 1. A user adding a pack with no room sees one plain line, on the rule in AMB-30700.
  - 2. The app never removes another pack to make room, on the rule in AMB-30704.
  - 3. A user who sees the line sees how much space the pack needs, on the rule in AMB-30703.
  - 4. The app never adds part of a pack to fit, on the rule in AMB-30703.
  - 5. A user who frees space by hand adds the pack as any other, on the rule in AMB-30700.
  - 6. The app never counts a full phone as a broken pack, on the rule in AMB-30704.
  - 7. A user who frees space sees the line go on the next try, on the rule in AMB-30703.
- **Data:** the pack's own size.
- **API and events:** none.
- **UI:** the scene list; states: no room.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the pack's own files.
- **Dependencies:** AMB-30700.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing removed for them.
  - [ ] Size stated.
  - [ ] No partial pack.
  - [ ] Works after freeing space.
- **Test plan:** unit (space path), manual script (fill the phone and add a pack).
- **Sources:** our design.
- **Baseline:** no rule covers a phone with no room for a pack at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30704 What a pack removal never changes

- **Parent / sub-features:** child of AMB-30700, children AMB-30704.1 (the limits), AMB-30704.2 (the listener), AMB-30704.3 (limits)
- **What it does:** Keeps a removal a change to the phone's own files, and never a change to the user's scenes, their settings or their record.
- **Rules and edge cases:**
  - 1. A removal never changes the user's own scene list, on the rule in AMB-30704.
  - 2. A removal never changes the timer's own settings, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A removal never changes the volume the user set, on the rule in AMB-30303.
  - 4. A removal never changes the session's own record, on the rule in AMB-30704.
  - 5. A removal never changes a pack the user did not pick, on the rule in AMB-30704.
  - 6. A removal never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A removal never changes what the app stores about the user, on the rule in AMB-30704.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: any removal.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the pack's own files.
- **Dependencies:** AMB-30700.
- **Acceptance:**
  - [ ] Scene list kept.
  - [ ] Timer settings kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Other packs kept.
- **Test plan:** unit (no stored change), manual script (remove a pack and compare the scene list).
- **Sources:** our design.
- **Baseline:** no rule covers what a pack removal never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
