# 06.89 Page designer: the blocks a user used recently

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from the designer shell and the block registry. Everything below is our design unless a Sources line says otherwise. The block picker is DSG-8800 and block settings are DSG-1100s; this covers a shortcut to recent kinds.

### DSG-8900 The recently used list

- **Parent / sub-features:** child of DSG-8800, children DSG-8900.1 (list), DSG-8900.2 (size), DSG-8900.3 (limits)
- **What it does:** Puts the last few kinds a user added within reach, since adding the same kind twice is common.
- **Rules and edge cases:**
  - 1. The picker holds a recently used list of the last five kinds the user added, most recent first.
  - 2. A kind appears once in the list, and adding it again moves it to the top.
  - 3. The list is kept on the device and is not shared with anyone.
  - 4. The app never adds a kind to the list that the user did not add themselves.
  - 5. A test asserts five at most and once each.
  - 6. A test asserts the most recent is first.
  - 7. A test asserts nothing is added without a user action.
- **Data:** recent block kinds.
- **API and events:** none.
- **UI:** the block picker.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8800
- **Acceptance:**
  - [ ] Five at most.
  - [ ] Once each.
  - [ ] Most recent first.
  - [ ] Only user actions.
- **Test plan:** unit (list), integration (picker).
- **Sources:** our design.
- **Baseline:** `[ ]` no recently used list.
- **Arabic and RTL:** Not applicable.

### DSG-8901 Clearing the recently used list

- **Parent / sub-features:** child of DSG-8900, children DSG-8901.1 (clear), DSG-8901.2 (confirmation), DSG-8901.3 (limits)
- **What it does:** Lets a user clear it without a question, since it holds no content.
- **Rules and edge cases:**
  - 1. The list offers one clear action, and clearing it takes effect at once.
  - 2. The action asks no question, since the list holds no content and nothing is lost.
  - 3. Clearing never changes a page, a block or a setting.
  - 4. The app never clears the list on its own, including after an update.
  - 5. A test asserts clearing works.
  - 6. A test asserts no dialog appears.
  - 7. A test asserts nothing else changes.
- **Data:** recent block kinds.
- **API and events:** none.
- **UI:** the block picker.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8900
- **Acceptance:**
  - [ ] Clear works.
  - [ ] No dialog.
  - [ ] Nothing else changes.
  - [ ] Never automatic.
- **Test plan:** unit (clear), integration (picker).
- **Sources:** our design.
- **Baseline:** `[ ]` no clear action.
- **Arabic and RTL:** The action is translated.

### DSG-8902 A recent kind the app no longer has

- **Parent / sub-features:** child of DSG-8900, children DSG-8902.1 (dropped), DSG-8902.2 (message), DSG-8902.3 (limits)
- **What it does:** Keeps a stale entry from adding a block that cannot be drawn.
- **Rules and edge cases:**
  - 1. A recent kind the app no longer has is dropped from the list the next time the picker opens.
  - 2. Where a user picks it before it is dropped, the picker states that the kind is no longer available and adds nothing.
  - 3. The app never adds a block it cannot draw and never substitutes another kind.
  - 4. The drop is silent, since there is nothing the user needs to do about it.
  - 5. A test asserts the stale kind is dropped.
  - 6. A test asserts the message on a pick.
  - 7. A test asserts no substitution.
- **Data:** recent block kinds.
- **API and events:** none.
- **UI:** the block picker.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8900
- **Acceptance:**
  - [ ] Stale kinds dropped.
  - [ ] Message on a pick.
  - [ ] Nothing substituted.
  - [ ] Silent drop.
- **Test plan:** unit (stale), integration (picker).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a missing kind.
- **Arabic and RTL:** The message is translated.

### DSG-8903 What the recent list does not do

- **Parent / sub-features:** child of DSG-8900, children DSG-8903.1 (no sync), DSG-8903.2 (wording), DSG-8903.3 (limits)
- **What it does:** Keeps the list from becoming a usage record the app reports anywhere.
- **Rules and edge cases:**
  - 1. The list is never synced between devices and never sent anywhere.
  - 2. The app keeps no count of how often a kind was added and no history beyond the five.
  - 3. No copy calls the list favourites, a history or a library.
  - 4. The help states that the list holds the last five kinds added on this device, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no sync path exists.
  - 7. A test asserts no count is kept.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-8900
- **Acceptance:**
  - [ ] No sync.
  - [ ] No counts.
  - [ ] No favourites wording.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no store).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.

### DSG-8904 The list and a page with many kinds

- **Parent / sub-features:** child of DSG-8900, children DSG-8904.1 (unchanged), DSG-8904.2 (order), DSG-8904.3 (limits)
- **What it does:** Keeps the list useful on a page that uses many kinds, without it growing into a full history.
- **Rules and edge cases:**
  - 1. The list stays at five however many kinds a page holds, and it never grows with page size.
  - 2. A page that uses the same kind twenty times adds that kind to the list once.
  - 3. The order reflects the last time each kind was added and not how many times it was added.
  - 4. The app never expands the list on a large page and never reorders it by count.
  - 5. A test asserts five entries on a large page.
  - 6. A test asserts one entry for a repeated kind.
  - 7. A test asserts no count ordering.
- **Data:** recent block kinds.
- **API and events:** none.
- **UI:** the block picker.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8900
- **Acceptance:**
  - [ ] Five at most.
  - [ ] One entry per kind.
  - [ ] Order by last use.
  - [ ] No count ordering.
- **Test plan:** unit (repeat), integration (large page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for repeats.
- **Arabic and RTL:** Not applicable.
