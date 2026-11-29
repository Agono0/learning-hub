# 06.129 Page designer: the page list grouped

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page list's own order is DSG-2100, a pinned page is DSG-11600 and a page's name is DSG-9300. Nothing groups the list at this commit.

### DSG-13000 Pages shown in groups

- **Parent / sub-features:** child of DSG-2100, children DSG-13000.1 (the groups), DSG-13000.2 (the order), DSG-13000.3 (limits)
- **What it does:** Puts the list's pages into a few groups a user can scan, without a second list.
- **Rules and edge cases:**
  - 1. The list shows pages under a small set of headings and the app never adds a heading for one page alone.
  - 2. A group keeps the order in DSG-2100 inside it and the app never sorts a group by name.
  - 3. The app never shows a page in two groups.
  - 4. A group with no pages is not shown and the app never shows an empty heading.
  - 5. The app never moves a page between groups on its own.
  - 6. A pinned page stays above the groups, on the rule in DSG-11600.
  - 7. The app never shows a count beside a heading.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Groups shown.
  - [ ] Order kept inside a group.
  - [ ] No page twice.
  - [ ] No empty heading.
  - [ ] Pins above groups.
- **Test plan:** unit (list grouping), visual check on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no grouping exists in the page list at commit 37105ab.
- **Arabic and RTL:** Headings follow the device's language.

### DSG-13001 A page that belongs to no group

- **Parent / sub-features:** child of DSG-13000, children DSG-13001.1 (the page), DSG-13001.2 (the heading), DSG-13001.3 (limits)
- **What it does:** Keeps a page with no group visible at the end of the list rather than hidden.
- **Rules and edge cases:**
  - 1. A page with no group shows under the app's own last heading and the app never hides it.
  - 2. The app never moves such a page into a group of its own choosing.
  - 3. The heading uses the app's own words and the app never names a page's own group for it.
  - 4. The app never shows a line saying a page has no group.
  - 5. A page that gains a group moves under that group's heading at once.
  - 6. The app never asks the user to give the page a group.
  - 7. The app never counts pages with no group.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-13000.
- **Acceptance:**
  - [ ] Shown under the last heading.
  - [ ] Nothing moved for it.
  - [ ] App's own heading.
  - [ ] No line about it.
  - [ ] Nothing asked.
- **Test plan:** unit (page with no group), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no grouping exists in the page list at commit 37105ab.
- **Arabic and RTL:** The heading is translated.

### DSG-13002 A group whose heading runs long

- **Parent / sub-features:** child of DSG-13000, children DSG-13002.1 (the heading), DSG-13002.2 (the rows), DSG-13002.3 (limits)
- **What it does:** Keeps a long group heading from pushing the rows off the screen.
- **Rules and edge cases:**
  - 1. A heading longer than its space is cut with a mark and the app never wraps it to a second line.
  - 2. A heading keeps its own size and the app never shrinks it to fit.
  - 3. The rows under a cut heading keep their own place.
  - 4. A heading in Arabic draws right to left, on the rule in DSG-11200.
  - 5. The app never shortens a heading in its own words.
  - 6. The app never shows a heading twice in one list.
  - 7. The app never counts the letters in a heading.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list.
- **Dependencies:** DSG-13000.
- **Acceptance:**
  - [ ] Cut with a mark.
  - [ ] Size kept.
  - [ ] Rows unaffected.
  - [ ] Direction kept.
  - [ ] Never rewritten.
- **Test plan:** visual check with a long heading in both languages.
- **Sources:** our design.
- **Baseline:** `[ ]` no grouping exists in the page list at commit 37105ab.
- **Arabic and RTL:** This entry covers the direction case.

### DSG-13003 Groups and the keyboard

- **Parent / sub-features:** child of DSG-13000, children DSG-13003.1 (the order), DSG-13003.2 (the heading), DSG-13003.3 (limits)
- **What it does:** Lets a keyboard user pass headings and pages in the order they are shown.
- **Rules and edge cases:**
  - 1. A keyboard passes a heading and then its pages and the app never skips the headings.
  - 2. A heading takes one stop and the app never stops on each of its words.
  - 3. The app never focuses a heading as a page.
  - 4. A heading is read as a heading by a screen reader and the app never reads it as a page's name.
  - 5. Moving between groups takes one stop per heading and the app never jumps a group.
  - 6. The app never binds a key to opening or closing a group, since groups are always open.
  - 7. The app never keeps a focus order for the list, on the rule in DSG-12704.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list, keyboard.
- **Repo placement:** page list.
- **Dependencies:** DSG-13000.
- **Acceptance:**
  - [ ] Headings in the order.
  - [ ] One stop per heading.
  - [ ] Read as a heading.
  - [ ] One stop per group move.
  - [ ] No group keys.
- **Test plan:** keyboard pass over a grouped list.
- **Sources:** our design.
- **Baseline:** `[ ]` no grouping exists in the page list at commit 37105ab.
- **Arabic and RTL:** Keys follow the list's direction.

### DSG-13004 What a group never does

- **Parent / sub-features:** child of DSG-13000, children DSG-13004.1 (no folding), DSG-13004.2 (no counts), DSG-13004.3 (limits)
- **What it does:** Keeps a group a heading over rows and not a thing a user opens and closes.
- **Rules and edge cases:**
  - 1. A group is never folded and the app never hides a group's pages behind an action.
  - 2. The app never shows a group's page count.
  - 3. The app never orders groups by size.
  - 4. The app never keeps a group a user hid.
  - 5. The app never sends a page's group with a shared page.
  - 6. The app never shows a group in a page's own name.
  - 7. The help states in one sentence that the list shows pages under a few headings.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-13000.
- **Acceptance:**
  - [ ] Never folded.
  - [ ] No counts.
  - [ ] Groups not ordered by size.
  - [ ] Nothing sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the list's interactions.
- **Sources:** our design.
- **Baseline:** `[ ]` no grouping exists in the page list at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
