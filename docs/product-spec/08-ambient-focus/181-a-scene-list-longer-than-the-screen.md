# 08.181 Ambient focus: a scene list longer than the screen

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The order of the scene list is AMB-8800 and the order scenes are listed in is AMB-13300. The list is built from `packages/core/src/focus-soundscape.ts`.

### AMB-18100 A scene list longer than the screen

- **Parent / sub-features:** child of AMB-8800, children AMB-18100.1 (the list), AMB-18100.2 (the user), AMB-18100.3 (limits)
- **What it does:** Keeps every scene reachable when a user's list runs past the screen.
- **Rules and edge cases:**
  - 1. A scene list longer than the screen scrolls and the app never hides a scene behind a fold it cannot reach.
  - 2. The app keeps the list's own order while scrolling, on the rule in AMB-13300.
  - 3. The app keeps the user's own place in the list when they come back to it.
  - 4. The app never shortens a scene's name to fit a narrow screen, on the rule in AMB-11400.
  - 5. The app never shows a line about a long list.
  - 6. The app keeps the list usable with one hand on a phone, on the rule in AMB-5400.
  - 7. A list of one scene shows one row and the app never fills the screen with empty rows.
- **Data:** the user's scene list.
- **API and events:** none.
- **UI:** the scene list; states: short list, long list.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-8800, AMB-13300, AMB-11400.
- **Acceptance:**
  - [ ] Every scene reachable.
  - [ ] Order kept.
  - [ ] Place kept on return.
  - [ ] Names not shortened.
  - [ ] One scene shows one row.
- **Test plan:** unit (long list render), manual script (add scenes until the list scrolls).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` builds the scene list at commit 37105ab and no rule covers a list longer than the screen.
- **Arabic and RTL:** The list follows the page's own direction.

### AMB-18101 A list with scenes the user removed

- **Parent / sub-features:** child of AMB-18100, children AMB-18101.1 (the gaps), AMB-18101.2 (the list), AMB-18101.3 (limits)
- **What it does:** Keeps a long list from closing up around removed scenes in a way the user cannot follow.
- **Rules and edge cases:**
  - 1. A scene removed from a long list closes the gap at once and the app never leaves an empty row.
  - 2. The app keeps the list's own order after a removal, on the rule in AMB-13300.
  - 3. The app keeps the user's own place near the removed scene.
  - 4. The app never jumps the list back to its top after a removal.
  - 5. The app never shows a line after a removal.
  - 6. The app keeps the scenes the user added themselves where they put them, on the rule in AMB-13300.
  - 7. A removal near the bottom keeps the list scrolled where it was.
- **Data:** the user's scene list.
- **API and events:** none.
- **UI:** the scene list; states: after a removal.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-18100, AMB-13300.
- **Acceptance:**
  - [ ] Gap closed.
  - [ ] Order kept.
  - [ ] Place kept.
  - [ ] No jump to the top.
  - [ ] Scroll kept.
- **Test plan:** unit (list after removal), manual script (remove a scene from the middle of a long list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a removal in a long list at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18102 Finding a scene in a long list

- **Parent / sub-features:** child of AMB-18100, children AMB-18102.1 (the search), AMB-18102.2 (the results), AMB-18102.3 (limits)
- **What it does:** Keeps a user's own search over their scenes from changing the list itself.
- **Rules and edge cases:**
  - 1. A search over a user's scenes shows the matching rows and the app never reorders the list behind it.
  - 2. The app keeps the list as it was when the search is cleared.
  - 3. The app never renames a scene to make it easier to find.
  - 4. The app never shows a scene the user removed in the results.
  - 5. The app never shows a line about a search in the scene list.
  - 6. The app keeps a search with no match as no match and the app never shows the whole list instead.
  - 7. A search for a scene's own name in another script finds it where the name holds that script.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: search on, search off.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-18100, AMB-13300.
- **Acceptance:**
  - [ ] Matches shown.
  - [ ] List restored when cleared.
  - [ ] No renaming.
  - [ ] Removed scenes absent.
  - [ ] No match stays empty.
- **Test plan:** unit (search over scenes), manual script (search a scene name in a long list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a search over a user's own scenes at commit 37105ab.
- **Arabic and RTL:** The search field follows the user's own direction.

### AMB-18103 A long list on a phone held sideways

- **Parent / sub-features:** child of AMB-18100, children AMB-18103.1 (the screen), AMB-18103.2 (the rows), AMB-18103.3 (limits)
- **What it does:** Keeps a long list usable when the screen turns.
- **Rules and edge cases:**
  - 1. A list shown sideways keeps the same rows in the same order and the app never reorders them for the wider screen.
  - 2. The app keeps the user's own place in the list through the turn.
  - 3. The app keeps each row's own controls reachable.
  - 4. The app never hides a scene in a sideways view that shows fewer rows.
  - 5. The app never shows a line about a screen turning.
  - 6. The app keeps the list's own scroll speed readable on a wide screen, on the rule in AMB-5400.
  - 7. A list that fits on a sideways screen shows all its scenes without scrolling.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: upright, sideways.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-18100, AMB-5400.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] Place kept.
  - [ ] Controls reachable.
  - [ ] No scene hidden.
  - [ ] All scenes visible when they fit.
- **Test plan:** unit (sideways layout), manual script (turn a phone sideways on a long list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene list on a sideways screen at commit 37105ab.
- **Arabic and RTL:** The rows keep their own direction on a sideways screen.

### AMB-18104 What a long list never does

- **Parent / sub-features:** child of AMB-18100, children AMB-18104.1 (no hiding), AMB-18104.2 (no report), AMB-18104.3 (limits)
- **What it does:** Keeps a long list from hiding scenes, counting them or reporting the user.
- **Rules and edge cases:**
  - 1. A long list never hides a scene to keep itself short.
  - 2. The app never groups scenes into folders on its own.
  - 3. The app never reports how many scenes a user keeps.
  - 4. The app never tells a focus partner which scenes a user has, on the rule in AMB-3600.
  - 5. The app never sorts the list by how often a scene is played without the user, on the rule in AMB-13300.
  - 6. The app never removes a scene the user never plays.
  - 7. The help states in one sentence that every scene a user keeps stays in the list.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18100, AMB-3600, AMB-13300.
- **Acceptance:**
  - [ ] No scene hidden.
  - [ ] No folders made.
  - [ ] Nothing reported.
  - [ ] Order as the user set it.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (grow a long list and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a long list may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
