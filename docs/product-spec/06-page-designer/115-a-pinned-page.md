# 06.115 Page designer: a page pinned to the top

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page list order is set by the list's own rule; nothing in the repo stores a pin today, so every rule here is new.

### DSG-11600 Pinning a page in the list

- **Parent / sub-features:** child of DSG-2100, children DSG-11600.1 (the pin), DSG-11600.2 (the order), DSG-11600.3 (limits)
- **What it does:** Holds a page at the top of the list so a user reaches it without scrolling.
- **Rules and edge cases:**
  - 1. A pinned page sits above every unpinned page and the app never mixes the two groups.
  - 2. Pinned pages keep their own order by the time they were pinned, and the app never sorts them by name.
  - 3. The app never pins a page a user did not pin and never pins one on the user's behalf.
  - 4. A page pinned on one device is pinned on that device only, and the app never sends a pin to another device.
  - 5. The app never shows a pin count and never limits how many pages a user pins.
  - 6. A pinned page's row keeps its own shape and its own name, and the app never enlarges it.
  - 7. The app never pins a page inside another page's list and never pins a block.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Pinned above unpinned.
  - [ ] Order by pin time.
  - [ ] No pin on the user's behalf.
  - [ ] No count or limit.
  - [ ] Row shape kept.
- **Test plan:** unit (list order with three pins), visual check on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no pin is stored for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** The list follows the device's direction.

### DSG-11601 Unpinning a page

- **Parent / sub-features:** child of DSG-11600, children DSG-11601.1 (where it lands), DSG-11601.2 (the action), DSG-11601.3 (limits)
- **What it does:** Returns an unpinned page to its place in the list without a question.
- **Rules and edge cases:**
  - 1. An unpinned page returns to the place its own order gives it, and the app never leaves it at the top.
  - 2. The app never asks a user to confirm an unpin and never offers an undo.
  - 3. Unpinning changes no page content and no page name.
  - 4. A user who unpins the last pinned page sees the list with no pinned group and no empty heading.
  - 5. The app never hides an unpin action behind a long press only, and the action sits where the pin was.
  - 6. A page unpinned while it is open stays open and the app never closes it.
  - 7. The app never reports an unpin and never shows a message after one.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-11600.
- **Acceptance:**
  - [ ] Returns to its own place.
  - [ ] No confirmation.
  - [ ] Content unchanged.
  - [ ] No empty heading.
  - [ ] No message.
- **Test plan:** unit (list order after an unpin), check the action's position.
- **Sources:** our design.
- **Baseline:** `[ ]` no pin is stored for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** The action's label is translated.

### DSG-11602 A pinned page that is renamed

- **Parent / sub-features:** child of DSG-11600, children DSG-11602.1 (the name), DSG-11602.2 (the place), DSG-11602.3 (limits)
- **What it does:** Keeps a pinned page pinned when its name changes, since a pin is not a sort order.
- **Rules and edge cases:**
  - 1. A renamed page keeps its pin and its place among the pinned pages.
  - 2. The app never reorders pinned pages when one is renamed and never sorts them again.
  - 3. A name change follows the rule in DSG-9400, and the app never asks about the pin.
  - 4. A page renamed to a name another page holds keeps its own pin, on the rule in DSG-9500.
  - 5. The app never moves a renamed page to the top of the pinned group.
  - 6. A pinned page whose name is emptied keeps its place until the user saves a name, on the rule in DSG-9402.
  - 7. The app never shows a pin mark next to a page that is not pinned.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-11600.
- **Acceptance:**
  - [ ] Pin kept on rename.
  - [ ] Order kept.
  - [ ] No question asked.
  - [ ] Empty name keeps place.
  - [ ] Mark matches the pin.
- **Test plan:** unit (pin state after a rename), visual check of the mark.
- **Sources:** our design.
- **Baseline:** `[ ]` no pin is stored for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** The mark sits at the row's own edge.

### DSG-11603 A pinned page that is deleted

- **Parent / sub-features:** child of DSG-11600, children DSG-11603.1 (the delete), DSG-11603.2 (the group), DSG-11603.3 (limits)
- **What it does:** Removes a pinned page's pin with the page, and leaves no mark behind.
- **Rules and edge cases:**
  - 1. Deleting a pinned page removes its pin, and the app never keeps a pin for a page that is gone.
  - 2. The app never shows a pinned row for a deleted page and never shows an empty row in its place.
  - 3. Deleting follows the rule in DSG-6200, and the app never asks about the pin.
  - 4. A user who deletes every pinned page sees the list with no pinned group.
  - 5. The app never restores a pin when a page is restored, and the app never restores a page at all.
  - 6. The app never counts deleted pinned pages.
  - 7. The app never leaves a pin mark on the row that takes the deleted page's place.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-11600.
- **Acceptance:**
  - [ ] Pin removed with the page.
  - [ ] No empty row.
  - [ ] No question asked.
  - [ ] No group left.
  - [ ] No stray mark.
- **Test plan:** unit (pin state after a delete), visual check of the list.
- **Sources:** our design.
- **Baseline:** `[ ]` no pin is stored for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** Direction independent.

### DSG-11604 What a pin is not

- **Parent / sub-features:** child of DSG-11600, children DSG-11604.1 (no share), DSG-11604.2 (no counts), DSG-11604.3 (limits)
- **What it does:** Keeps a pin a private ordering choice and not a signal to anyone else.
- **Rules and edge cases:**
  - 1. A pin stays on the user's device and is never sent with a shared page, on the rule in DSG-5100.
  - 2. The app never shows a page's pin state to a reader of a shared page.
  - 3. The app never counts pins and never shows a popular page.
  - 4. The app never orders the page list by pin count.
  - 5. A pinned page's pin is not a reminder and the app never sends one about it.
  - 6. The app never pins a page on a schedule and never repeats a pin.
  - 7. The help states in one sentence that a pin changes the list's order on this device only.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11600.
- **Acceptance:**
  - [ ] Pin never shared.
  - [ ] Not shown to a reader.
  - [ ] No counts.
  - [ ] No reminders.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the shared page carries no pin.
- **Sources:** our design.
- **Baseline:** `[ ]` no pin is stored for a page at commit 37105ab; the rule is new.
- **Arabic and RTL:** The sentence is translated.
