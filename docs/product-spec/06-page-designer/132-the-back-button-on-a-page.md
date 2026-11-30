# 06.132 Page designer: the back button on a page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's shell is `apps/web/app/layout.tsx`. A page opened from a widget is DSG-12100 and a page restore is DSG-12400.

### DSG-13300 Going back from a page

- **Parent / sub-features:** child of DSG-2100, children DSG-13300.1 (the back), DSG-13300.2 (the list), DSG-13300.3 (limits)
- **What it does:** Sends a user back to the list they came from without losing their place.
- **Rules and edge cases:**
  - 1. A back action from a page returns to the list and the app never closes the app.
  - 2. The list returns at the place the user left and the app never jumps to the top.
  - 3. A page opened from a widget returns to the dashboard instead, on the rule in DSG-12100.
  - 4. The app never opens a page the user did not come from and never guesses one.
  - 5. A user who came from a search result returns to the search, on the rule in DSG-12002.
  - 6. The app never asks whether to save before going back.
  - 7. The app never shows a back action on the app's own home screen.
- **Data:** pages.
- **API and events:** none.
- **UI:** the app shell.
- **Repo placement:** app shell.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Back goes to the list.
  - [ ] Place kept.
  - [ ] Widget returns to the dashboard.
  - [ ] Search kept.
  - [ ] Nothing asked.
- **Test plan:** unit (back target from three entry points), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/layout.tsx` carries the app shell at commit 37105ab and no back rule.
- **Arabic and RTL:** The back action sits at the direction's own edge.

### DSG-13301 Back after a long stay on a page

- **Parent / sub-features:** child of DSG-13300, children DSG-13301.1 (the list), DSG-13301.2 (the page), DSG-13301.3 (limits)
- **What it does:** Keeps a user's place in the list after they spend a long time on one page.
- **Rules and edge cases:**
  - 1. A list left for a long time returns at the same place and the app never resets its scroll.
  - 2. A list that gained pages while the user was away returns at the top and the app says nothing about it.
  - 3. The app never reopens a search the user cleared.
  - 4. The app never scrolls the list to the page the user just read.
  - 5. The app never keeps a list's place for more than a day, on the rule in DSG-12402.
  - 6. The app never shows a line about where the user left off.
  - 7. The app never counts returns to the list.
- **Data:** pages.
- **API and events:** none.
- **UI:** the app shell.
- **Repo placement:** app shell.
- **Dependencies:** DSG-13300.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Grown list returns at the top.
  - [ ] Cleared search stays cleared.
  - [ ] No scrolling to the page read.
  - [ ] No counts.
- **Test plan:** unit (list place after a long stay).
- **Sources:** our design.
- **Baseline:** `[ ]` no back rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13302 Back with unsaved changes

- **Parent / sub-features:** child of DSG-13300, children DSG-13302.1 (the changes), DSG-13302.2 (the words), DSG-13302.3 (limits)
- **What it does:** Keeps a user from being asked a question the app cannot answer for them.
- **Rules and edge cases:**
  - 1. Going back with unsaved changes loses them and the app never asks whether to keep them, on the rule in DSG-12401.
  - 2. The app never blocks a back action while a save waits.
  - 3. A save that was in flight lands or does not, on the rule in DSG-8400.
  - 4. The app never shows a line about changes that were lost.
  - 5. A page opened again shows what was last saved.
  - 6. The app never keeps a draft after a back action.
  - 7. The app never counts back actions taken with unsaved changes.
- **Data:** pages.
- **API and events:** page save.
- **UI:** the app shell.
- **Repo placement:** app shell.
- **Dependencies:** DSG-13300.
- **Acceptance:**
  - [ ] No question asked.
  - [ ] Back never blocked.
  - [ ] Save lands or not.
  - [ ] No draft kept.
  - [ ] No counts.
- **Test plan:** unit (back with unsaved changes), check the next open.
- **Sources:** our design.
- **Baseline:** `[ ]` no draft copy is kept at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13303 Back from a shared page

- **Parent / sub-features:** child of DSG-13300, children DSG-13303.1 (the reader), DSG-13303.2 (the words), DSG-13303.3 (limits)
- **What it does:** Keeps a reader of a shared page from landing in the owner's own list.
- **Rules and edge cases:**
  - 1. A reader's back action returns to where the reader came from and the app never shows the owner's list.
  - 2. The app never shows a reader the app's own dashboard.
  - 3. A reader who came from a message returns to it and the app never opens another app for them.
  - 4. The app never keeps a reader's place in a list that is not theirs.
  - 5. The app never shows a reader a back action that leads nowhere.
  - 6. The app never counts a reader's back actions.
  - 7. The app never asks a reader to open the app to continue.
- **Data:** pages.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** app shell.
- **Dependencies:** DSG-13300.
- **Acceptance:**
  - [ ] Reader returns to their own place.
  - [ ] No owner list shown.
  - [ ] No other app opened.
  - [ ] No dead back action.
  - [ ] Nothing asked.
- **Test plan:** unit (reader's back target).
- **Sources:** our design.
- **Baseline:** `[ ]` no shared page exists in the app at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13304 What a back action never does

- **Parent / sub-features:** child of DSG-13300, children DSG-13304.1 (no history), DSG-13304.2 (no counts), DSG-13304.3 (limits)
- **What it does:** Keeps a back action simple rather than a history the app keeps.
- **Rules and edge cases:**
  - 1. The app never keeps a history of the pages a user opened and never shows one.
  - 2. The app never offers a forward action.
  - 3. The app never counts back actions and never reports one.
  - 4. The app never sends a back action's target anywhere.
  - 5. The app never shows a back action twice on one screen.
  - 6. The app never changes a back action's words for a page type.
  - 7. The help states in one sentence that back returns to the list a user came from.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-13300.
- **Acceptance:**
  - [ ] No history.
  - [ ] No forward action.
  - [ ] No counts.
  - [ ] One back action.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the screen's controls.
- **Sources:** our design.
- **Baseline:** `[ ]` no page history is kept at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
