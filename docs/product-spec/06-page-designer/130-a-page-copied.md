# 06.130 Page designer: a page copied

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's name is DSG-9300, its blocks are DSG-2000 and a page made from a template is DSG-12600. Nothing copies a page at this commit.

### DSG-13100 Copying a page

- **Parent / sub-features:** child of DSG-2100, children DSG-13100.1 (the copy), DSG-13100.2 (the original), DSG-13100.3 (limits)
- **What it does:** Makes a second page with the same blocks and a name of its own.
- **Rules and edge cases:**
  - 1. A copied page carries the original's blocks once and the app never keeps a link between the two.
  - 2. The copy takes a name the app makes from the original's own name and the app never reuses the original's name exactly.
  - 3. A change to the copy never changes the original and the app never writes back to it.
  - 4. The copy sits under the original in the list and the app never puts it at the top.
  - 5. The app never copies a page's cover without its blocks and never copies one without the other.
  - 6. The app never asks whether to copy a page's blocks or its settings, and copies both.
  - 7. The app never counts copies.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Blocks copied.
  - [ ] Own name.
  - [ ] Original untouched.
  - [ ] Copy sits under the original.
  - [ ] No question asked.
- **Test plan:** unit (copy and original after an edit), visual check of the list.
- **Sources:** our design.
- **Baseline:** `[ ]` no page copy path exists at commit 37105ab.
- **Arabic and RTL:** The copy's name follows the original's direction.

### DSG-13101 A copied page's name

- **Parent / sub-features:** child of DSG-13100, children DSG-13101.1 (the name), DSG-13101.2 (a clash), DSG-13101.3 (limits)
- **What it does:** Gives a copy a name a user can tell apart, without numbering pages for them.
- **Rules and edge cases:**
  - 1. A copy's name is the original's name with one short word added and the app never uses a number alone.
  - 2. A second copy of the same page takes the same short word and the app never numbers copies.
  - 3. Two pages may hold the same name and the app never blocks a copy for that, on the rule in DSG-9500.
  - 4. The app never renames the original to make room for a copy.
  - 5. A user may rename the copy at once, on the rule in DSG-9400.
  - 6. The app never shows a line about the name it chose.
  - 7. The app never counts how many copies share a name.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-13100.
- **Acceptance:**
  - [ ] One word added.
  - [ ] No numbering.
  - [ ] Same names allowed.
  - [ ] Original never renamed.
  - [ ] No line about it.
- **Test plan:** unit (two copies of one page), visual check of the names.
- **Sources:** our design.
- **Baseline:** `[ ]` no page copy path exists at commit 37105ab.
- **Arabic and RTL:** The added word follows the device's language.

### DSG-13102 A page copied while it is open

- **Parent / sub-features:** child of DSG-13100, children DSG-13102.1 (the open page), DSG-13102.2 (unsaved changes), DSG-13102.3 (limits)
- **What it does:** Keeps an open page whole when a user copies it from the list.
- **Rules and edge cases:**
  - 1. Copying a page from the list leaves an open page as it was and the app never closes it.
  - 2. The copy carries the page as it was last saved and the app never carries unsaved changes.
  - 3. The app never switches the open page to the copy.
  - 4. The app never saves the original because a copy was made.
  - 5. A page copied while a save is waiting follows the rule in DSG-11703 and the app never copies a half saved page.
  - 6. The app never shows the copy on screen and never opens it for the user.
  - 7. The app never blocks a copy while a save waits.
- **Data:** pages.
- **API and events:** page save.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-13100.
- **Acceptance:**
  - [ ] Open page untouched.
  - [ ] Last saved state copied.
  - [ ] Open page not switched.
  - [ ] No save forced.
  - [ ] Copy not opened.
- **Test plan:** unit (copy during a save), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no page copy path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13103 A page copied on a second device

- **Parent / sub-features:** child of DSG-13100, children DSG-13103.1 (the copy), DSG-13103.2 (the list), DSG-13103.3 (limits)
- **What it does:** Keeps a copy on the device where it was made and out of another device's list.
- **Rules and edge cases:**
  - 1. A copy made on one device appears on that device and the app never shows it on another.
  - 2. The app never sends a copy to another device.
  - 3. A copy's blocks stay on the device that made them, on the rule in DSG-12403.
  - 4. The app never merges two devices' copies.
  - 5. The app never asks which device should hold the copy.
  - 6. The app never counts copies per device.
  - 7. The app never shows a copy's own device anywhere.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-13100.
- **Acceptance:**
  - [ ] Copy stays on its device.
  - [ ] Nothing sent.
  - [ ] No merging.
  - [ ] Nothing asked.
  - [ ] No counts.
- **Test plan:** unit (copy state per device).
- **Sources:** our design.
- **Baseline:** `[ ]` no page copy path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13104 What a copy never does

- **Parent / sub-features:** child of DSG-13100, children DSG-13104.1 (no share), DSG-13104.2 (no counts), DSG-13104.3 (limits)
- **What it does:** Keeps a copy a private page and never a share or a report.
- **Rules and edge cases:**
  - 1. The app never shares a copy and never sends one anywhere.
  - 2. The app never copies a page a user cannot open.
  - 3. The app never counts copies and never shows a copy mark.
  - 4. The app never links two copies together after the fact.
  - 5. The app never copies a page's group and never moves the original's group.
  - 6. The app never copies a page on the user's behalf.
  - 7. The help states in one sentence that a copy is a page of its own once it is made.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-13100.
- **Acceptance:**
  - [ ] Nothing shared.
  - [ ] No copy of a page a user cannot open.
  - [ ] No counts.
  - [ ] No link between copies.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no share path from a copy.
- **Sources:** our design.
- **Baseline:** `[ ]` no page copy path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
