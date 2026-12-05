# 06.72 Page designer: two pages with the same name

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from the page list and the page route. Everything below is our design unless a Sources line says otherwise. Page naming is DSG-003 and the page list is DSG-200; this covers names that match.

### DSG-7200 Two pages named the same

- **Parent / sub-features:** child of DSG-003, children DSG-7200.1 (allowed), DSG-7200.2 (list), DSG-7200.3 (limits)
- **What it does:** Lets two pages share a name without merging them, since a name is a label and not an identity.
- **Rules and edge cases:**
  - 1. Two pages may share a name, and the app does not block the second one or ask for a different name.
  - 2. Each page keeps its own address and its own blocks, and neither shows the other's content.
  - 3. The page list shows both, in the order the user set, with nothing added to tell them apart.
  - 4. The app never renames a page on its own to make names unique.
  - 5. A test asserts two pages with one name both save and load.
  - 6. A test asserts each keeps its own address.
  - 7. A test asserts no automatic rename path exists.
- **Data:** page name, page address.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** page list, routes.
- **Dependencies:** DSG-003.
- **Acceptance:**
  - [ ] Same name allowed.
  - [ ] Separate addresses.
  - [ ] Both listed.
  - [ ] Never auto renamed.
- **Test plan:** unit (save two), integration (load each).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a duplicate name.
- **Arabic and RTL:** Names render in their own direction.

### DSG-7201 Renaming one of them

- **Parent / sub-features:** child of DSG-7200, children DSG-7201.1 (rename), DSG-7201.2 (address), DSG-7201.3 (limits)
- **What it does:** Keeps a rename from touching anything but the name.
- **Rules and edge cases:**
  - 1. Renaming a page changes only its name, and its address stays as it was.
  - 2. Renaming never touches the other page with the same old name.
  - 3. An empty name is refused and the old name stays, with one line saying a name is needed.
  - 4. A rename is recorded in the page history with its time (DSG-4300).
  - 5. A test asserts the address is unchanged after a rename.
  - 6. A test asserts an empty name is refused.
  - 7. A test asserts the history records the rename.
- **Data:** page name.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** page header.
- **Dependencies:** DSG-7200.
- **Acceptance:**
  - [ ] Name only.
  - [ ] Other page untouched.
  - [ ] Empty refused.
  - [ ] History records it.
- **Test plan:** unit (rename), integration (history).
- **Sources:** our design.
- **Baseline:** `[ ]` rename scope unstated.
- **Arabic and RTL:** The refusal line is translated.

### DSG-7202 Which page a link opens

- **Parent / sub-features:** child of DSG-7200, children DSG-7202.1 (address), DSG-7202.2 (no name lookup), DSG-7202.3 (limits)
- **What it does:** Makes a link resolve by address and never by name, since a name can match two pages.
- **Rules and edge cases:**
  - 1. A page address carries the page's own identifier, so a link opens exactly one page.
  - 2. The app never resolves a page by its name from a link, a search result or a redirect.
  - 3. Where a name is ambiguous in a picker, both pages are offered with their addresses shown as text.
  - 4. A picker never picks one of two same named pages on the user's behalf.
  - 5. A test asserts a link with an identifier opens that page.
  - 6. A test asserts no name lookup path exists.
  - 7. A test asserts an ambiguous picker offers both.
- **Data:** page address.
- **API and events:** none.
- **UI:** the picker.
- **Repo placement:** routes.
- **Dependencies:** DSG-7200.
- **Acceptance:**
  - [ ] Address identifies the page.
  - [ ] No name lookup.
  - [ ] Ambiguity shown.
  - [ ] Never auto picks.
- **Test plan:** unit (resolve), integration (picker).
- **Sources:** our design.
- **Baseline:** `[ ]` resolution rule unstated.
- **Arabic and RTL:** Addresses render left to right.

### DSG-7203 Searching for a name that matches twice

- **Parent / sub-features:** child of DSG-7200, children DSG-7203.1 (results), DSG-7203.2 (order), DSG-7203.3 (limits)
- **What it does:** Shows both pages in search rather than one result that hides the other.
- **Rules and edge cases:**
  - 1. Search returns every page whose name matches, including both of two with the same name.
  - 2. Results are ordered by the user's page order and not by how recently a page was opened.
  - 3. Each result states when the page was last edited, so two same named results can be told apart by time.
  - 4. Search never merges two pages into one result.
  - 5. A test asserts both pages appear.
  - 6. A test asserts the order follows the page order.
  - 7. A test asserts the edited time appears on each.
- **Data:** page name, edited time.
- **API and events:** none.
- **UI:** search results.
- **Repo placement:** search.
- **Dependencies:** DSG-7200.
- **Acceptance:**
  - [ ] Both appear.
  - [ ] Order by page order.
  - [ ] Edited time shown.
  - [ ] Never merged.
- **Test plan:** unit (result set), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` search behaviour unstated.
- **Arabic and RTL:** Times use locale format and digits.

### DSG-7204 What a name does not promise

- **Parent / sub-features:** child of DSG-7200, children DSG-7204.1 (no identity), DSG-7204.2 (wording), DSG-7204.3 (limits)
- **What it does:** Keeps the app from treating a name as an identifier in copy or in code.
- **Rules and edge cases:**
  - 1. No copy says a page name is unique, reserved or taken.
  - 2. No copy offers to claim a name.
  - 3. Nothing in the app keys a page, a share or an export by name.
  - 4. The help states that two pages can share a name and that a link uses the address, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no uniqueness claim string exists.
  - 7. A test asserts no name keyed lookup exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-7200.
- **Acceptance:**
  - [ ] No uniqueness claim.
  - [ ] No claiming a name.
  - [ ] Nothing keyed by name.
  - [ ] Help states it.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
