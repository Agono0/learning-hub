# 07.53 Design marketplace: two items with the same name

Repo checked at commit c42c699b. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page code. Everything below is our design unless a Sources line says otherwise. Search is MKT-3602 and author pages are MKT-3604; this covers telling two same-named items apart.

### MKT-5300 When a name is already taken

- **Parent / sub-features:** child of MKT-3501, children MKT-5300.1 (allowed), MKT-5300.2 (warning), MKT-5300.3 (limits)
- **What it does:** Allows a publisher to use a name another item already uses, since a name is not an identifier here.
- **Rules and edge cases:**
  - 1. Names are not unique and a publisher may reuse a name that exists, including their own.
  - 2. Before publishing, the editor states that an item with this name already exists and shows how many, without saying who published them.
  - 3. The warning never blocks publishing, since the publisher may have a reason.
  - 4. Two items from the same publisher with the same name are allowed and are distinguished by their ids on every page.
  - 5. The warning names no author, so it cannot be used to find out who else has a name.
  - 6. A test asserts the warning appears and publishing still succeeds.
  - 7. A test asserts the warning carries a count and no author.
- **Data:** name collision count.
- **API and events:** none.
- **UI:** a warning in the editor.
- **Repo placement:** marketplace pages, item editor.
- **Dependencies:** MKT-3501.
- **Acceptance:**
  - [ ] Names not unique.
  - [ ] Count stated, no author.
  - [ ] Never blocks.
  - [ ] Same publisher allowed.
- **Test plan:** unit (collision count), integration (publish a duplicate name).
- **Sources:** our design.
- **Baseline:** `[ ]` no collision warning.
- **Arabic and RTL:** Names are compared after Arabic normalisation.

### MKT-5301 Telling them apart in search results

- **Parent / sub-features:** child of MKT-5300, children MKT-5301.1 (row), MKT-5301.2 (order), MKT-5301.3 (limits)
- **What it does:** Gives a reader enough on each row to know which of two same-named items they want.
- **Rules and edge cases:**
  - 1. Each row shows the name, the kind, the publisher's display name and the price, so two rows with the same name differ in at least one of those.
  - 2. Rows are ordered by name and then by publisher display name, never by a score.
  - 3. The row never shows a number of installs, a rating or an age to break the tie, since none of those exist.
  - 4. Two rows that differ only in id are shown in a stable order that does not change between visits.
  - 5. No copy calls one of them the original or the official version.
  - 6. A test asserts two same-named rows differ in kind, publisher or price when those differ.
  - 7. A test asserts the order is stable across reloads.
- **Data:** result rows.
- **API and events:** none.
- **UI:** search result rows.
- **Repo placement:** marketplace pages, search.
- **Dependencies:** MKT-5300.
- **Acceptance:**
  - [ ] Four fields per row.
  - [ ] Name then publisher order.
  - [ ] No popularity tie-breaker.
  - [ ] Stable order.
- **Test plan:** unit (row fields and ordering), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no tie-breaking rule.
- **Arabic and RTL:** Rows mirror; names keep their direction.

### MKT-5302 Installing both

- **Parent / sub-features:** child of MKT-5300, children MKT-5302.1 (installed), MKT-5302.2 (labelling), MKT-5302.3 (limits)
- **What it does:** Keeps two same-named items separate once installed, since the user's list would otherwise read as a duplicate.
- **Rules and edge cases:**
  - 1. Both can be installed at the same time and appear as two separate entries.
  - 2. Each entry shows the publisher's display name next to the name when another installed item shares the name.
  - 3. Removing one never removes the other, and the remove confirmation names the publisher so the right one goes.
  - 4. The two keep separate settings and separate update state, and updating one never touches the other.
  - 5. No copy calls either a duplicate.
  - 6. A test asserts removing one leaves the other installed with its settings.
  - 7. A test asserts the publisher name appears only when a name is shared.
- **Data:** installed items.
- **API and events:** none.
- **UI:** the installed list and remove confirmation.
- **Repo placement:** marketplace pages, installed items.
- **Dependencies:** MKT-5300, MKT-3100.
- **Acceptance:**
  - [ ] Both installable.
  - [ ] Publisher shown when shared.
  - [ ] Removal independent.
  - [ ] Separate settings and updates.
- **Test plan:** unit (install and remove), integration (two installs).
- **Sources:** our design.
- **Baseline:** `[ ]` no shared-name labelling.
- **Arabic and RTL:** Labelling follows the list's direction.

### MKT-5303 A link to one of them

- **Parent / sub-features:** child of MKT-5300, children MKT-5303.1 (link), MKT-5303.2 (shared link), MKT-5303.3 (limits)
- **What it does:** Makes sure a shared link opens the item it came from, not a same-named neighbour.
- **Rules and edge cases:**
  - 1. An item link carries the item's id, so it opens that item and never a same-named one.
  - 2. A link whose id no longer resolves shows the withdrawn state (MKT-3502) and never falls back to a same-named item.
  - 3. The link preview shows the name and the publisher, so two previews of same-named items differ.
  - 4. A link never contains the name, so renaming an item does not break an existing link.
  - 5. No redirect ever resolves a missing id to a same-named item.
  - 6. A test asserts an id link opens the exact item and a dead id shows withdrawn.
  - 7. A test asserts the preview includes the publisher.
- **Data:** item links.
- **API and events:** none.
- **UI:** item links and previews.
- **Repo placement:** marketplace pages, routing.
- **Dependencies:** MKT-5300, MKT-3502.
- **Acceptance:**
  - [ ] Id in every link.
  - [ ] Dead id shows withdrawn.
  - [ ] Publisher in the preview.
  - [ ] No name-based redirect.
- **Test plan:** unit (routing), integration (open a stale link).
- **Sources:** our design.
- **Baseline:** `[ ]` no link rules.
- **Arabic and RTL:** Previews render the name in its own direction.

### MKT-5304 What same-name handling does not do

- **Parent / sub-features:** child of MKT-5300, children MKT-5304.1 (no reservation), MKT-5304.2 (no protection), MKT-5304.3 (limits)
- **What it does:** States that a name is not owned, so no publisher expects protection the app does not give.
- **Rules and edge cases:**
  - 1. No name is reserved, protected or held for a publisher, and there is no name claim process.
  - 2. The app never renames one of two same-named items automatically and never appends a number.
  - 3. The app does not detect look-alike names that use different characters, and no copy says it does.
  - 4. The publishing terms state that names are not unique, in one line.
  - 5. No copy calls a name a brand, a trademark or a reserved title.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no name reservation route exists and no automatic renaming occurs.
- **Data:** terms text.
- **API and events:** none.
- **UI:** one line in the publishing terms.
- **Repo placement:** strings.
- **Dependencies:** MKT-5300.
- **Acceptance:**
  - [ ] No reservation.
  - [ ] No automatic rename.
  - [ ] Look-alike names not claimed as detected.
  - [ ] Names not unique, stated.
- **Test plan:** copy review, unit (no reservation route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
