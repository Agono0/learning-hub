# 06.74 Page designer: duplicating a page

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from the page list and the page route. Everything below is our design unless a Sources line says otherwise. Creating a page is DSG-003 and the starter is DSG-100; this covers copying an existing page.

### DSG-7400 Copying a page

- **Parent / sub-features:** child of DSG-003, children DSG-7400.1 (copy), DSG-7400.2 (name), DSG-7400.3 (limits)
- **What it does:** Makes a second page with the same blocks, since starting from a page that works is the usual reason to copy.
- **Rules and edge cases:**
  - 1. The copy holds every block with its position, size and settings as they were at the moment of copying.
  - 2. The copy gets a name of its own, made from the original's name with a number added in the user's language.
  - 3. The copy is a separate page from that moment, and editing one never changes the other.
  - 4. The copy is created in one step, and the user is taken to it.
  - 5. A test asserts blocks and settings match the original.
  - 6. A test asserts editing the copy leaves the original unchanged.
  - 7. A test asserts the copy is opened after it is made.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the page list and page menu.
- **Repo placement:** page list.
- **Dependencies:** DSG-003.
- **Acceptance:**
  - [ ] All blocks copied.
  - [ ] Own name.
  - [ ] Independent afterwards.
  - [ ] Opens the copy.
- **Test plan:** unit (copy), integration (edit copy).
- **Sources:** our design.
- **Baseline:** `[ ]` no duplicate action.
- **Arabic and RTL:** The added number uses locale digits.

### DSG-7401 What the copy does not carry

- **Parent / sub-features:** child of DSG-7400, children DSG-7401.1 (history), DSG-7401.2 (links), DSG-7401.3 (limits)
- **What it does:** Keeps the copy from looking like the original's past, since it has none.
- **Rules and edge cases:**
  - 1. The copy starts with an empty history, and the original's history is not copied.
  - 2. A share link to the original stays on the original, and the copy is not shared by copying.
  - 3. The copy records that it was made from a page, with the time, as its first history entry.
  - 4. Comments or notes attached to the original stay on the original, and the copy gets none.
  - 5. A test asserts the copy's history holds one entry.
  - 6. A test asserts the copy is not shared.
  - 7. A test asserts the copy carries no notes.
- **Data:** history, share state.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** page list.
- **Dependencies:** DSG-7400.
- **Acceptance:**
  - [ ] Empty history plus one entry.
  - [ ] Not shared.
  - [ ] Origin recorded.
  - [ ] No notes carried.
- **Test plan:** unit (copy state), integration (share check).
- **Sources:** our design.
- **Baseline:** `[ ]` copy scope unstated.
- **Arabic and RTL:** The history line is translated.

### DSG-7402 Copying a page that is being edited

- **Parent / sub-features:** child of DSG-7400, children DSG-7402.1 (unsaved), DSG-7402.2 (saved), DSG-7402.3 (limits)
- **What it does:** Settles which version gets copied when the original has unsaved changes.
- **Rules and edge cases:**
  - 1. The copy holds the page as it was last saved, and unsaved changes in an open editor are not copied.
  - 2. Where the user copies from inside the editor with unsaved changes, the app says the copy holds the saved version and offers to save first.
  - 3. The offer is one line with two actions and no dialog that blocks the editor.
  - 4. Copying never saves the original as a side effect.
  - 5. A test asserts the copy matches the saved version.
  - 6. A test asserts the original is not saved by copying.
  - 7. A test asserts the line appears only with unsaved changes.
- **Data:** saved page, draft.
- **API and events:** none.
- **UI:** the editor.
- **Repo placement:** page list, editor.
- **Dependencies:** DSG-7400.
- **Acceptance:**
  - [ ] Saved version copied.
  - [ ] One line with a save offer.
  - [ ] Original not saved.
  - [ ] Line only when needed.
- **Test plan:** unit (draft case), integration (copy from editor).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for unsaved changes.
- **Arabic and RTL:** The line is translated.

### DSG-7403 Copying many pages at once

- **Parent / sub-features:** child of DSG-7400, children DSG-7403.1 (single), DSG-7403.2 (naming), DSG-7403.3 (limits)
- **What it does:** Keeps copying to one page at a time, since a bulk copy makes a pile nobody asked for.
- **Rules and edge cases:**
  - 1. There is no way to copy more than one page in one action, and no multi select for copying.
  - 2. Each copy is made from its own action and gets its own name.
  - 3. Copying a page ten times gives ten pages with numbered names and no merged result.
  - 4. The app never copies a page on its own, including when a page is opened from a template.
  - 5. A test asserts no bulk copy path exists.
  - 6. A test asserts ten copies give ten pages.
  - 7. A test asserts no automatic copy path exists.
- **Data:** page count.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-7400.
- **Acceptance:**
  - [ ] One at a time.
  - [ ] Own name each.
  - [ ] Ten copies, ten pages.
  - [ ] Never automatic.
- **Test plan:** unit (no bulk), integration (repeat copy).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule on bulk copying.
- **Arabic and RTL:** Names use locale digits.

### DSG-7404 What copying does not promise

- **Parent / sub-features:** child of DSG-7400, children DSG-7404.1 (no sync), DSG-7404.2 (wording), DSG-7404.3 (limits)
- **What it does:** Keeps the copy from being described as linked, synced or a version of the original.
- **Rules and edge cases:**
  - 1. No copy says the pages are linked, synced, mirrored or share changes.
  - 2. Changing a block in the original never changes the copy, and the reverse is also true.
  - 3. No copy calls the copy a version, a variant or a fork.
  - 4. The help states that a copy is separate from the moment it is made, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no sync path between copies exists.
  - 7. A test asserts no linking copy string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-7400.
- **Acceptance:**
  - [ ] No sync claim.
  - [ ] Edits never cross.
  - [ ] Not called a version.
  - [ ] Help states it.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
