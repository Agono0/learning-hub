# 08.214 Ambient focus: a scene the user rates

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user has heard too often is AMB-20700, the order scenes are listed in is AMB-13300, and a scene is described in `packages/core/src/focus-soundscape.ts`.

### AMB-21400 A scene the user rates

- **Parent / sub-features:** child of AMB-20700, children AMB-21400.1 (the rating), AMB-21400.2 (the user), AMB-21400.3 (limits)
- **What it does:** Lets a user say how well a scene worked for them, and never lets the rating change what the scene sounds like.
- **Rules and edge cases:**
  - 1. A rating belongs to the user who gave it and the app never shows it to anyone else, on the rule in AMB-16700.
  - 2. The app never changes a scene's own sound, its own layers, or its own volume through a rating.
  - 3. The app never shows a rating as a score the scene carries for everyone.
  - 4. The app never asks a user to rate a scene they have not played, on the rule in AMB-20700.
  - 5. A scene the user rates keeps its own place in their list, on the rule in AMB-13300.
  - 6. The app never counts a rating as a change to the scene's own record, on the rule in AMB-11402.
  - 7. The app never sends a rating anywhere and never uses it to order anyone else's list.
- **Data:** the user's own rating for a scene.
- **API and events:** none.
- **UI:** the scene; states: unrated, rated.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own rating; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-20700.
- **Acceptance:**
  - [ ] Only the user sees it.
  - [ ] Sound untouched.
  - [ ] Not a public score.
  - [ ] Only played scenes.
  - [ ] Nothing sent.
- **Test plan:** unit (rating stored per user), manual script (rate a scene and open it again).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the user's own scene data at commit 37105ab and no rule covers a rating.
- **Arabic and RTL:** The rating control follows the app's own direction.

### AMB-21401 A rating the user changes

- **Parent / sub-features:** child of AMB-21400, children AMB-21401.1 (the change), AMB-21401.2 (the user), AMB-21401.3 (limits)
- **What it does:** Lets a user move a rating up or down, and never keeps two ratings for one scene.
- **Rules and edge cases:**
  - 1. A new rating replaces the old one and the app never keeps both, on the rule in AMB-21400.
  - 2. The app never asks the user to confirm the change.
  - 3. A rating the user moves down to nothing removes it and the app never shows an empty rating.
  - 4. The app never changes the scene's own place in the user's list through a rating change, on the rule in AMB-13300.
  - 5. The app never shows the user a history of their own ratings.
  - 6. The app never tells the user that a rating was already given.
  - 7. A change the user makes during a session applies at once and the app never waits for the session to end, on the rule in AMB-19700.
- **Data:** the user's own rating for a scene.
- **API and events:** none.
- **UI:** the scene; states: rated, changed, removed.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own rating.
- **Dependencies:** AMB-21400.
- **Acceptance:**
  - [ ] One rating kept.
  - [ ] No confirmation.
  - [ ] Removing works.
  - [ ] Place unchanged.
  - [ ] Applied at once.
- **Test plan:** unit (rating replaced), manual script (change a rating and reopen the scene).
- **Sources:** our design.
- **Baseline:** no rule covers changing a rating at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21402 What a rating shows the user

- **Parent / sub-features:** child of AMB-21400, children AMB-21402.1 (the sign), AMB-21402.2 (the user), AMB-21402.3 (limits)
- **What it does:** Shows a user their own rating on a scene in one quiet sign, and never turns it into a number they have to read.
- **Rules and edge cases:**
  - 1. The user's own rating shows on the scene's card and the app never shows it anywhere else.
  - 2. The app never shows a rating as a figure out of ten and keeps it a sign.
  - 3. The app never shows a scene's rating on the session screen while the user listens, on the rule in AMB-11401.
  - 4. The app never shows the user's rating in a session's own record, on the rule in AMB-11402.
  - 5. The app never shows a rating to a guest or to someone the scene is shared with, on the rule in AMB-16700.
  - 6. A scene with no rating shows no sign at all and the app never shows an empty one.
  - 7. The app never shows a rating in a list of scenes the user has not opened, on the rule in AMB-21103.
- **Data:** the user's own rating for a scene.
- **API and events:** none.
- **UI:** the scene card; states: rated, unrated.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own rating; the scene card in `apps/web/src/components`.
- **Dependencies:** AMB-21400.
- **Acceptance:**
  - [ ] Sign on the card only.
  - [ ] No figure.
  - [ ] Nothing during a session.
  - [ ] Nothing in the record.
  - [ ] Nothing shown when unrated.
- **Test plan:** unit (rating shown), manual script (rate a scene and read the list).
- **Sources:** our design.
- **Baseline:** no rule covers what a rating shows at commit 37105ab.
- **Arabic and RTL:** The sign sits on the card's leading edge for the app's direction.

### AMB-21403 A scene a user rates while a session plays it

- **Parent / sub-features:** child of AMB-21400, children AMB-21403.1 (the session), AMB-21403.2 (the user), AMB-21403.3 (limits)
- **What it does:** Lets a user rate the scene they are hearing without stopping it, and never takes the rating as a request to change it.
- **Rules and edge cases:**
  - 1. A rating given during a session leaves the session running and the app never stops the scene, on the rule in AMB-19700.
  - 2. The app never changes the scene's own volume or its own layers through the rating.
  - 3. The app never starts a new session because a rating was given, on the rule in AMB-21001.
  - 4. A rating given during a session counts once and the app never counts it again when the session ends.
  - 5. The app never shows the rating in the session's own record, on the rule in AMB-11402.
  - 6. The app never asks the user to rate the scene when the session ends, on the rule in AMB-11100.
  - 7. A rating the user gives in the last minute of a session is kept as any other.
- **Data:** the user's own rating for a scene.
- **API and events:** none.
- **UI:** the session screen; states: rating given mid session.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own rating; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-21400.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Sound untouched.
  - [ ] No new session.
  - [ ] Counted once.
  - [ ] Nothing asked at the end.
- **Test plan:** unit (rating during a session), manual script (rate a scene while it plays).
- **Sources:** our design.
- **Baseline:** no rule covers a rating given during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21404 What a rating never does

- **Parent / sub-features:** child of AMB-21400, children AMB-21404.1 (the limits), AMB-21404.2 (the user), AMB-21404.3 (limits)
- **What it does:** Keeps a rating the user's own note about a scene, and never a lever on the app's own behaviour.
- **Rules and edge cases:**
  - 1. A rating never hides a scene from the user's list and never removes one, on the rule in AMB-13300.
  - 2. A rating never changes the scene a session starts with, on the rule in AMB-21100.
  - 3. A rating never changes the app's own choice of scene for a user with no pins, on the rule in AMB-21103.
  - 4. A rating never appears in a scene's own name or in a search for scenes, on the rule in AMB-11404.
  - 5. A rating never reaches another user's list, on the rule in AMB-16700.
  - 6. A rating never survives the scene being deleted and the app keeps no rating for a scene that is gone, on the rule in AMB-19903.
  - 7. A rating never changes the app's own chime or the length of a session, on the rule in AMB-11104.
- **Data:** the user's own rating for a scene.
- **API and events:** none.
- **UI:** the scene; states: any rating.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own rating.
- **Dependencies:** AMB-21400.
- **Acceptance:**
  - [ ] Scenes never hidden.
  - [ ] Session start unchanged.
  - [ ] Nothing in names or search.
  - [ ] Nothing shared.
  - [ ] Removed with the scene.
- **Test plan:** unit (rating has no effect on lists), manual script (rate a scene low and read the list).
- **Sources:** our design.
- **Baseline:** no rule covers what a rating never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
