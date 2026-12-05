# 08.273 Ambient focus: a scene the user keeps for one hour of the day

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user starts from a calendar entry is AMB-22100, setting a break is AMB-8600, and scenes live in `packages/core/src/focus-soundscape.ts`.

### AMB-27300 A scene the user keeps for one hour of the day

- **Parent / sub-features:** child of AMB-22100, children AMB-27300.1 (the hour), AMB-27300.2 (the user), AMB-27300.3 (limits)
- **What it does:** Ties a scene to one hour of the user's own day and offers it when that hour comes, and never starts it for them.
- **Rules and edge cases:**
  - 1. A scene tied to an hour is offered when that hour comes, on the rule in AMB-22100.
  - 2. The app never starts a scene for the user at that hour, on the rule in AMB-27304.
  - 3. A user who sets an hour sees the scene's own name beside it in the list, on the rule in AMB-27300.
  - 4. The app never changes the scene's own layers through the hour, on the rule in AMB-27304.
  - 5. A user who plays the scene outside its hour hears it as any other, on the rule in AMB-27300.
  - 6. The app never counts an hour that passed without a session as a missed one, on the rule in AMB-27301.
  - 7. A user who removes the hour keeps the scene, on the rule in AMB-27300.
- **Data:** the scene's own hour and layers.
- **API and events:** none.
- **UI:** the scene list; states: hour set.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-22100.
- **Acceptance:**
  - [ ] Offered at the hour.
  - [ ] Nothing started alone.
  - [ ] Name beside the hour.
  - [ ] Playing outside the hour works.
  - [ ] Scene kept after the hour is removed.
- **Test plan:** unit (hour path), manual script (tie a scene to the current hour and wait for the offer).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own layers at commit 37105ab and no rule covers tying one to an hour of the day.
- **Arabic and RTL:** The hour reads in the user's own clock and language, and the scene's own name keeps its direction.

### AMB-27301 An hour that passes while the phone is off

- **Parent / sub-features:** child of AMB-27300, children AMB-27301.1 (the missed hour), AMB-27301.2 (the user), AMB-27301.3 (limits)
- **What it does:** Says nothing about an hour that passed while the phone was off, and never plays a scene late to catch up.
- **Rules and edge cases:**
  - 1. An hour that passed with the phone off leaves no offer behind, on the rule in AMB-27300.
  - 2. The app never plays a scene late to make up for a missed hour, on the rule in AMB-27304.
  - 3. A user who turns the phone on after the hour sees the next offer at the next hour, on the rule in AMB-27301.
  - 4. The app never tells the user they missed their own hour, on the rule in AMB-27301.
  - 5. A user who plays the scene anyway hears it as any other, on the rule in AMB-27300.
  - 6. The app never counts a missed hour in the user's own record, on the rule in AMB-15603.
  - 7. A user whose phone was off for a day sees one offer at the next hour, not a queue, on the rule in AMB-27301.
- **Data:** the scene's own hour.
- **API and events:** none.
- **UI:** the scene list; states: hour passed.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-27300.
- **Acceptance:**
  - [ ] No late offer.
  - [ ] Nothing played to catch up.
  - [ ] Next offer at the next hour.
  - [ ] Nothing said about the miss.
  - [ ] One offer, not a queue.
- **Test plan:** unit (missed hour path), manual script (turn the phone off across a scene's hour).
- **Sources:** our design.
- **Baseline:** no rule covers an hour that passes while the phone is off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27302 Two scenes for the same hour

- **Parent / sub-features:** child of AMB-27300, children AMB-27302.1 (the pair), AMB-27302.2 (the user), AMB-27302.3 (limits)
- **What it does:** Offers both scenes a user tied to one hour, and never picks between them.
- **Rules and edge cases:**
  - 1. Two scenes tied to one hour are both offered, on the rule in AMB-27300.
  - 2. The app never picks one of the two for the user, on the rule in AMB-27304.
  - 3. A user who sees both offers picks the one they want, on the rule in AMB-27302.
  - 4. The app never plays both scenes at once from one hour, on the rule in AMB-17200.
  - 5. A user who picks one leaves the other offer in place until the hour passes, on the rule in AMB-27302.
  - 6. The app never counts the unpicked scene as missed, on the rule in AMB-27301.
  - 7. A user who removes one of the two keeps the other's own hour, on the rule in AMB-27300.
- **Data:** the scenes' own hours.
- **API and events:** none.
- **UI:** the scene list; states: two offers at one hour.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-27300.
- **Acceptance:**
  - [ ] Both offered.
  - [ ] Nothing picked alone.
  - [ ] One plays at a time.
  - [ ] Other offer kept.
  - [ ] Other hour kept after a removal.
- **Test plan:** unit (pair path), manual script (tie two scenes to the current hour).
- **Sources:** our design.
- **Baseline:** no rule covers two scenes for the same hour at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27303 An hour the user moves

- **Parent / sub-features:** child of AMB-27300, children AMB-27303.1 (the move), AMB-27303.2 (the user), AMB-27303.3 (limits)
- **What it does:** Moves a scene's own hour when the user changes it, and never plays it at the old hour after the move.
- **Rules and edge cases:**
  - 1. A moved hour takes effect from the next offer, on the rule in AMB-27300.
  - 2. The app never offers the scene at its old hour after a move, on the rule in AMB-27304.
  - 3. A user who moves an hour sees the new one beside the scene at once, on the rule in AMB-27303.
  - 4. The app never keeps two hours for one scene, on the rule in AMB-27303.
  - 5. A user who moves an hour into the past sees the next offer the next day, on the rule in AMB-27301.
  - 6. The app never changes the scene's own layers through a move, on the rule in AMB-27304.
  - 7. A user who moves an hour and moves it back keeps the scene as it was, on the rule in AMB-27300.
- **Data:** the scene's own hour.
- **API and events:** none.
- **UI:** the scene list; states: hour moved.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-27300.
- **Acceptance:**
  - [ ] New hour from the next offer.
  - [ ] Nothing at the old hour.
  - [ ] One hour per scene.
  - [ ] Past hour offers tomorrow.
  - [ ] Scene kept after a move back.
- **Test plan:** unit (move path), manual script (move a scene's hour and wait for the next offer).
- **Sources:** our design.
- **Baseline:** no rule covers an hour the user moves at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27304 What an hour never changes

- **Parent / sub-features:** child of AMB-27300, children AMB-27304.1 (the limits), AMB-27304.2 (the user), AMB-27304.3 (limits)
- **What it does:** Keeps an hour a time the app offers a scene, and never a change to the scene, the user's own record, or the phone's own alarms.
- **Rules and edge cases:**
  - 1. An hour never changes the scene's own layers or its name, on the rule in AMB-200.
  - 2. An hour never changes the user's own record of listening, on the rule in AMB-15603.
  - 3. An hour never changes the phone's own alarms or reminders, on the rule in AMB-6300.
  - 4. An hour never changes another scene's own hour, on the rule in AMB-27302.
  - 5. An hour never changes the user's own default scene, on the rule in AMB-21000.
  - 6. An hour never changes what a friend's own phone shows, on the rule in AMB-22300.
  - 7. An hour never changes the app's own break setting, on the rule in AMB-8600.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: any hour.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-27300.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Record kept.
  - [ ] Alarms kept.
  - [ ] Other hours kept.
  - [ ] Break setting kept.
- **Test plan:** unit (no stored change), manual script (set an hour and compare the scene and the phone's alarms).
- **Sources:** our design.
- **Baseline:** no rule covers what an hour never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
