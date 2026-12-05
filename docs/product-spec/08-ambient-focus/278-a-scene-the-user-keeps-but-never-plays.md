# 08.278 Ambient focus: a scene the user keeps but never plays

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The order of the scene list is AMB-17400, removing a scene that is playing is AMB-5800, and scenes live in `packages/core/src/focus-soundscape.ts`.

### AMB-27800 A scene the user keeps but never plays

- **Parent / sub-features:** child of AMB-17400, children AMB-27800.1 (the kept scene), AMB-27800.2 (the user), AMB-27800.3 (limits)
- **What it does:** Keeps a scene the user never plays in their list without nagging them, and never counts it as one they use.
- **Rules and edge cases:**
  - 1. A scene with no plays stays in the user's own list, on the rule in AMB-17400.
  - 2. The app never removes a scene the user never played, on the rule in AMB-27804.
  - 3. A user who keeps a scene sees it in the list with no plays shown, on the rule in AMB-27800.
  - 4. The app never asks the user about a scene they never played, on the rule in AMB-27804.
  - 5. A user who plays such a scene for the first time sees it counted from that play, on the rule in AMB-27800.
  - 6. The app never sorts a never played scene above one the user plays often, on the rule in AMB-17400.
  - 7. A user who removes a never played scene loses nothing but the scene, on the rule in AMB-27801.
- **Data:** the user's own scenes and their plays.
- **API and events:** none.
- **UI:** the scene list; states: never played.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-17400.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Nothing removed alone.
  - [ ] No plays shown.
  - [ ] No nagging.
  - [ ] Counted from the first play.
- **Test plan:** unit (never played path), manual script (keep a scene and never play it for a week).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own layers at commit 37105ab and no rule covers a scene the user never plays.
- **Arabic and RTL:** Direction independent.

### AMB-27801 A never played scene the user removes

- **Parent / sub-features:** child of AMB-27800, children AMB-27801.1 (the removal), AMB-27801.2 (the user), AMB-27801.3 (limits)
- **What it does:** Removes a scene the user never played without asking them to confirm, and never takes its sound files with it if another scene uses them.
- **Rules and edge cases:**
  - 1. A never played scene is removed without a second confirmation, on the rule in AMB-27800.
  - 2. The app never removes a sound file another scene still uses, on the rule in AMB-26501.
  - 3. A user who removes such a scene sees it gone from the list at once, on the rule in AMB-27801.
  - 4. The app never keeps the scene's own name in the list after a removal, on the rule in AMB-27801.
  - 5. A user who removes a never played scene keeps their own record of any session that played it, on the rule in AMB-15603.
  - 6. The app never counts the removal as a lost scene, on the rule in AMB-27801.
  - 7. A user who removes a never played scene and wants it back sees it in the app's own packs, on the rule in AMB-27800.
- **Data:** the user's own scenes and their sound files.
- **API and events:** none.
- **UI:** the scene list; states: removed.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-27800.
- **Acceptance:**
  - [ ] No second confirmation.
  - [ ] Shared files kept.
  - [ ] Gone from the list.
  - [ ] Name gone.
  - [ ] Back from the packs.
- **Test plan:** unit (removal path), manual script (remove a scene that was never played).
- **Sources:** our design.
- **Baseline:** no rule covers a never played scene the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27802 A never played scene on a full phone

- **Parent / sub-features:** child of AMB-27800, children AMB-27802.1 (the room), AMB-27802.2 (the user), AMB-27802.3 (limits)
- **What it does:** Tells a user when their never played scenes take room the app needs, and never removes one to make room.
- **Rules and edge cases:**
  - 1. A user whose never played scenes take room sees the figure plainly, on the rule in AMB-27800.
  - 2. The app never removes a never played scene to make room, on the rule in AMB-27804.
  - 3. A user who needs room sees which scenes they never played, on the rule in AMB-27802.
  - 4. The app never counts a never played scene as wasted room, on the rule in AMB-27802.
  - 5. A user who removes two never played scenes sees the room figure change, on the rule in AMB-27801.
  - 6. The app never keeps a removed scene's own sound files when nothing else uses them, on the rule in AMB-27802.
  - 7. A user on a phone with room to spare sees no figure at all, on the rule in AMB-27800.
- **Data:** the user's own scenes and the app's own storage.
- **API and events:** none.
- **UI:** the settings screen; states: full phone.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-27800.
- **Acceptance:**
  - [ ] Figure shown plainly.
  - [ ] Nothing removed to make room.
  - [ ] Never played scenes listed.
  - [ ] Room figure updates.
  - [ ] No figure with room to spare.
- **Test plan:** unit (storage path), manual script (fill the phone and open the settings).
- **Sources:** our design.
- **Baseline:** no rule covers a never played scene on a full phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27803 A never played scene the user shares

- **Parent / sub-features:** child of AMB-27800, children AMB-27803.1 (the share), AMB-27803.2 (the user), AMB-27803.3 (limits)
- **What it does:** Lets a user share a scene they never played, and never plays it for them to check first.
- **Rules and edge cases:**
  - 1. A scene the user never played can be shared as it is, on the rule in AMB-22300.
  - 2. The app never plays a scene to check it before a share, on the rule in AMB-27804.
  - 3. A user who shares such a scene sees its own name and layers in the share text, on the rule in AMB-27803.
  - 4. The app never counts a share as a play, on the rule in AMB-27803.
  - 5. A user who shares a never played scene sees it in their own list afterwards, on the rule in AMB-27800.
  - 6. The app never tells the person who receives it that the user never played it, on the rule in AMB-27804.
  - 7. A user whose shared scene is played by a friend sees their own play count unchanged, on the rule in AMB-27803.
- **Data:** the scene's own layers and the share.
- **API and events:** none.
- **UI:** the scene list; states: shared.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-27800.
- **Acceptance:**
  - [ ] Share works unplayed.
  - [ ] Nothing played to check.
  - [ ] Name and layers in the text.
  - [ ] Not counted as a play.
  - [ ] Play count unchanged by a friend.
- **Test plan:** unit (share path), manual script (share a scene that was never played).
- **Sources:** our design.
- **Baseline:** no rule covers a never played scene the user shares at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27804 What a never played scene never changes

- **Parent / sub-features:** child of AMB-27800, children AMB-27804.1 (the limits), AMB-27804.2 (the user), AMB-27804.3 (limits)
- **What it does:** Keeps a scene the user keeps a scene, and never a change to the user's record, their default, or the app's own order beyond its plays.
- **Rules and edge cases:**
  - 1. A never played scene never changes the user's own record, on the rule in AMB-15603.
  - 2. A never played scene never changes the user's own default scene, on the rule in AMB-21000.
  - 3. A never played scene never changes another scene's own plays, on the rule in AMB-27800.
  - 4. A never played scene never changes the app's own break setting, on the rule in AMB-8600.
  - 5. A never played scene never changes the phone's own volume, on the rule in AMB-9600.
  - 6. A never played scene never changes what the app stores about the user, on the rule in AMB-27804.
  - 7. A never played scene never changes a friend's own copy of it, on the rule in AMB-22300.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: any never played scene.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-27800.
- **Acceptance:**
  - [ ] Record kept.
  - [ ] Default kept.
  - [ ] Other plays kept.
  - [ ] Break setting kept.
  - [ ] Friends' copies kept.
- **Test plan:** unit (no stored change), manual script (keep a scene unplayed and read the record and the list).
- **Sources:** our design.
- **Baseline:** no rule covers what a never played scene never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
