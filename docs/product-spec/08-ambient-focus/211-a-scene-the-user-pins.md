# 08.211 Ambient focus: a scene the user pins

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The order scenes are listed in is AMB-13300, a scene is described in `packages/core/src/focus-soundscape.ts`, and a scene the user deletes while a session uses it is AMB-19903.

### AMB-21100 A scene the user pins

- **Parent / sub-features:** child of AMB-13300, children AMB-21100.1 (the pin), AMB-21100.2 (the user), AMB-21100.3 (limits)
- **What it does:** Keeps the scenes a user reaches for most at the top of their list, and never changes a scene's own name or order among the others.
- **Rules and edge cases:**
  - 1. A pinned scene sits above the unpinned ones and the app never moves the other scenes' own order, on the rule in AMB-13300.
  - 2. The app never changes a scene's own settings through a pin.
  - 3. The app never counts a pin as a change to the scene and never writes it into the scene itself.
  - 4. The pin belongs to the user and the app never shows it to anyone the scene is shared with, on the rule in AMB-16700.
  - 5. The app never pins a scene on the user's behalf.
  - 6. A pinned scene keeps its own place when the user reorders the unpinned scenes, on the rule in AMB-20800.
  - 7. The app never shows a count of pins on a scene's own card.
- **Data:** the user's own pin for a scene.
- **API and events:** none.
- **UI:** the scene list; states: unpinned, pinned.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's place; db repo `packages/db/src/repos/focus-extras.ts` for the user's own list.
- **Dependencies:** AMB-13300.
- **Acceptance:**
  - [ ] Pinned above.
  - [ ] Others' order kept.
  - [ ] Settings untouched.
  - [ ] Only the user sees it.
  - [ ] Survives a reorder.
- **Test plan:** unit (pin ordering), manual script (pin a scene and read the list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the user's own scene list at commit 37105ab and no rule covers a pin.
- **Arabic and RTL:** The list follows the app's own direction and the pin sits on the card's leading edge.

### AMB-21101 How many scenes a user can pin

- **Parent / sub-features:** child of AMB-21100, children AMB-21101.1 (the limit), AMB-21101.2 (the user), AMB-21101.3 (limits)
- **What it does:** Keeps the pinned row short enough to reach in one look, and says so when a user tries to pin one more.
- **Rules and edge cases:**
  - 1. The app stops a user at a set number of pinned scenes and says so in one line.
  - 2. The app never unpins an older scene to make room.
  - 3. The app never shows the line again after the user reads it.
  - 4. A user at the limit can unpin one and pin another in the same visit.
  - 5. The app never counts the limit against a scene the user shares, on the rule in AMB-16700.
  - 6. The app never applies the limit to the unpinned list.
  - 7. The app never hides a scene because it could not be pinned.
- **Data:** the user's own pins.
- **API and events:** none.
- **UI:** the scene list; states: under the limit, at it.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own list; `packages/core/src/archive-limits.ts` for the app's own limits.
- **Dependencies:** AMB-21100.
- **Acceptance:**
  - [ ] Limit enforced.
  - [ ] Nothing unpinned for the user.
  - [ ] Said once.
  - [ ] Swap works.
  - [ ] Unpinned list unaffected.
- **Test plan:** unit (pin limit), manual script (pin up to the limit and try one more).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/archive-limits.ts` holds the app's own limits at commit 37105ab and no rule covers how many scenes a user can pin.
- **Arabic and RTL:** The line follows the app's own direction.

### AMB-21102 A pinned scene the user deletes

- **Parent / sub-features:** child of AMB-21100, children AMB-21102.1 (the delete), AMB-21102.2 (the user), AMB-21102.3 (limits)
- **What it does:** Takes a deleted scene's pin with it, and never leaves a pinned card that leads nowhere.
- **Rules and edge cases:**
  - 1. A scene the user deletes loses its pin and the app never shows an empty pinned card, on the rule in AMB-19903.
  - 2. The app never shows the user a line about the pin after the scene is gone.
  - 3. A scene deleted while a session uses it keeps its pin until the session ends.
  - 4. The app never counts the freed place as one the user has to fill.
  - 5. The app restores the pin when the user undoes the delete and brings the scene back with it.
  - 6. A scene the user hides rather than deletes keeps its own pin out of sight, on the rule in AMB-21103.
  - 7. The app never leaves the pinned row shorter than the number of scenes that still exist.
- **Data:** the user's own pins.
- **API and events:** none.
- **UI:** the scene list; states: scene deleted.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own list; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-21100.
- **Acceptance:**
  - [ ] Pin removed.
  - [ ] No empty card.
  - [ ] Session keeps it.
  - [ ] Undo restores it.
  - [ ] Row consistent.
- **Test plan:** unit (delete a pinned scene), manual script (delete a pinned scene and undo it).
- **Sources:** our design.
- **Baseline:** no rule covers deleting a pinned scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21103 A pinned scene on the start screen

- **Parent / sub-features:** child of AMB-21100, children AMB-21103.1 (the screen), AMB-21103.2 (the user), AMB-21103.3 (limits)
- **What it does:** Puts the user's pinned scenes on the screen they see first, and never fills that screen with scenes they did not pin.
- **Rules and edge cases:**
  - 1. The start screen shows the user's pinned scenes and the app never shows an unpinned one in their place.
  - 2. The app never shows the start screen with no scene at all when the user has pinned one.
  - 3. A user with no pins sees the app's own choice and the app never treats it as a pin, on the rule in AMB-21100.
  - 4. The app never starts a session from the start screen without the user's own press.
  - 5. The app never shows a pinned scene's own volume on the start screen, on the rule in AMB-17800.
  - 6. A pinned scene the user hides leaves the start screen and the app never shows a gap where it was.
  - 7. The app never reorders the start screen on its own between visits.
- **Data:** the user's own pins.
- **API and events:** none.
- **UI:** the start screen; states: pins, no pins.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own list; the start screen in `apps/web/src/components`.
- **Dependencies:** AMB-21100.
- **Acceptance:**
  - [ ] Only pins shown.
  - [ ] Never empty with a pin.
  - [ ] App's choice not a pin.
  - [ ] Nothing starts unasked.
  - [ ] Order stable.
- **Test plan:** unit (start screen from pins), manual script (pin two scenes and open the app).
- **Sources:** our design.
- **Baseline:** no rule covers a pinned scene on the start screen at commit 37105ab.
- **Arabic and RTL:** The start screen follows the app's own direction.

### AMB-21104 Unpinning a scene

- **Parent / sub-features:** child of AMB-21100, children AMB-21104.1 (the change), AMB-21104.2 (the user), AMB-21104.3 (limits)
- **What it does:** Puts a scene back among the others in one step, and never changes anything else about it.
- **Rules and edge cases:**
  - 1. One control unpins a scene and the app never asks the user to confirm.
  - 2. The scene returns to its own place among the unpinned scenes and the app never puts it at the end, on the rule in AMB-13300.
  - 3. The app never changes the scene's own settings through an unpin.
  - 4. The app never unpins a scene the user did not pick.
  - 5. A session playing that scene carries on and the app never stops it, on the rule in AMB-19700.
  - 6. The app never keeps an empty place in the pinned row after an unpin.
  - 7. The app never shows the unpin to anyone the scene is shared with.
- **Data:** the user's own pins.
- **API and events:** none.
- **UI:** the scene list; states: pinned, unpinned.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own list.
- **Dependencies:** AMB-21100.
- **Acceptance:**
  - [ ] One step.
  - [ ] Own place back.
  - [ ] Settings untouched.
  - [ ] Session unaffected.
  - [ ] No empty place.
- **Test plan:** unit (unpin), manual script (unpin a scene during a session).
- **Sources:** our design.
- **Baseline:** no rule covers unpinning a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.
