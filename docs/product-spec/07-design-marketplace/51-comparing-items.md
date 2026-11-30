# 07.51 Design marketplace: comparing two items

Repo checked at commit 60380c19. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace pages. Everything below is our design unless a Sources line says otherwise.

### MKT-5100 There is no comparison feature

- **Parent / sub-features:** child of MKT-3600, children MKT-5100.1 (decision), MKT-5100.2 (route), MKT-5100.3 (limits)
- **What it does:** Records the decision not to build a side by side comparison, and what a reader does instead.
- **Rules and edge cases:**
  - 1. The marketplace has no compare view, no selection tray and no comparison table.
  - 2. A reader compares by opening two item pages, which the app supports by keeping each page's state independent.
  - 3. No copy offers a comparison or a shortlist, and none is implied by a selection control.
  - 4. The item page keeps a stable order of facts (MKT-3603 rule 1), so two pages can be read side by side by eye.
  - 5. No count of how many people viewed or installed either item is shown, since none exists.
  - 6. A reader can keep a note of an item outside the app, and no copy offers to save one.
  - 7. A test asserts no compare action exists on any marketplace screen.
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond the existing item page.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-3600.
- **Acceptance:**
  - [ ] No compare view or selection tray.
  - [ ] Two pages can be opened independently.
  - [ ] No shortlist wording.
  - [ ] Stable fact order.
- **Test plan:** copy review, unit (no compare action).
- **Sources:** our design.
- **Baseline:** `[ ]` no comparison feature.
- **Arabic and RTL:** Not applicable beyond page direction.

### MKT-5101 Reading two item pages at once

- **Parent / sub-features:** child of MKT-5100, children MKT-5101.1 (independent), MKT-5101.2 (state), MKT-5101.3 (limits)
- **What it does:** Keeps two open item pages from interfering, since that is the only comparison route.
- **Rules and edge cases:**
  - 1. Each open item page keeps its own scroll and its own expanded sections, so switching between them does not reset either.
  - 2. Installing from one page never changes the other page's state, except that an item's own installed marker updates.
  - 3. A search or filter applied on one page does not apply on the other.
  - 4. The back action returns to the page the reader came from, with its scroll position kept.
  - 5. No page shares a selection with another, since there is no selection.
  - 6. A reader can open the same item twice, and both copies stay in step on installed state only.
  - 7. A test asserts installing from one page leaves the other page's scroll and sections untouched.
- **Data:** per page state.
- **API and events:** none.
- **UI:** independent item pages.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-5100.
- **Acceptance:**
  - [ ] Independent scroll and sections.
  - [ ] Install updates only the installed marker.
  - [ ] Search state is per page.
  - [ ] Back keeps scroll.
- **Test plan:** integration (two pages open), unit (state isolation).
- **Sources:** our design.
- **Baseline:** `[ ]` no independence rules.
- **Arabic and RTL:** Each page follows its own direction.

### MKT-5102 The facts that make two items comparable

- **Parent / sub-features:** child of MKT-5100, children MKT-5102.1 (facts), MKT-5102.2 (same order), MKT-5102.3 (limits)
- **What it does:** Keeps the same facts in the same order on every item page, so two pages can actually be compared by eye.
- **Rules and edge cases:**
  - 1. Every item page shows the same seven parts in the same order, whatever the kind (MKT-3603 rule 1).
  - 2. Size, version and declared kinds appear in the same position for every kind, so a scene and a block line up.
  - 3. A fact an item does not have, such as a scene with no sound, shows as not applicable in one word rather than being omitted.
  - 4. The order never varies by item, by language or by device, apart from mirroring for direction.
  - 5. No item page adds a promotional section that would break the alignment.
  - 6. A test asserts the fact order is identical across the four kinds.
  - 7. A visual check runs with two item pages of different kinds side by side.
- **Data:** fact order.
- **API and events:** none.
- **UI:** identical order on every item page.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-5100, MKT-3603.
- **Acceptance:**
  - [ ] Seven parts, same order.
  - [ ] Not applicable shown, not omitted.
  - [ ] Order never varies.
  - [ ] No extra promotional section.
- **Test plan:** unit (order across kinds), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no fixed fact order across kinds.
- **Arabic and RTL:** The order mirrors, never reorders.

### MKT-5103 What a reader cannot compare

- **Parent / sub-features:** child of MKT-5100, children MKT-5103.1 (no figures), MKT-5103.2 (wording), MKT-5103.3 (limits)
- **What it does:** States that some comparisons a reader might want are not possible, because the figures do not exist.
- **Rules and edge cases:**
  - 1. A reader cannot compare install counts, ratings, review counts or popularity, since none is collected (MKT-3605 rule 3).
  - 2. A reader cannot compare how well an item works, since nothing measures that.
  - 3. A reader can compare size, version, declared kinds, kind and the author's description.
  - 4. The item page states the four things that cannot be compared, in one line each.
  - 5. No copy implies a figure is hidden rather than absent.
  - 6. No copy says one item is better than another, in any wording.
  - 7. A test asserts no comparison figure field exists on any item page.
- **Data:** statement text.
- **API and events:** none.
- **UI:** a limitations section on the item page.
- **Repo placement:** marketplace pages, strings.
- **Dependencies:** MKT-5100.
- **Acceptance:**
  - [ ] Four things named as not comparable.
  - [ ] Comparable facts listed.
  - [ ] No hidden figure implication.
  - [ ] No better or worse wording.
- **Test plan:** unit (field check), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The section is translated.

### MKT-5104 Comparing an installed item with one that is not

- **Parent / sub-features:** child of MKT-5100, children MKT-5104.1 (states), MKT-5104.2 (action), MKT-5104.3 (limits)
- **What it does:** Keeps the installed state from confusing a comparison, since the two pages will differ in one obvious way.
- **Rules and edge cases:**
  - 1. An installed item's page shows its installed version, and an uninstalled one shows the available version, each labelled.
  - 2. The installed marker appears in the same position on every page, so its absence is meaningful rather than ambiguous.
  - 3. An installed item's page shows the update row when a newer version exists (MKT-4002), and the uninstalled page does not.
  - 4. No copy says an installed item is better or worse than one that is not.
  - 5. The reader can remove an installed item from its page, and the removal lists dependents before confirming (MKT-4203).
  - 6. A test asserts the installed marker position is identical across kinds.
- **Data:** installed state per item.
- **API and events:** none.
- **UI:** a labelled installed version line.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-5100, MKT-4202.
- **Acceptance:**
  - [ ] Versions labelled per state.
  - [ ] Marker in a fixed position.
  - [ ] Update row only when installed and newer exists.
  - [ ] Removal lists dependents.
- **Test plan:** integration (installed and uninstalled pages), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no state labelling rules.
- **Arabic and RTL:** Labels are translated.

### MKT-5105 What the marketplace does not do about choice

- **Parent / sub-features:** child of MKT-5100, children MKT-5105.1 (no advice), MKT-5105.2 (wording), MKT-5105.3 (limits)
- **What it does:** Keeps the marketplace from advising a reader which item to choose, since it has nothing to base advice on.
- **Rules and edge cases:**
  - 1. No copy recommends an item, says one is a good choice, or calls one a favourite.
  - 2. No copy says an item is popular, most used or commonly installed.
  - 3. No copy offers help choosing, a quiz or a guided pick.
  - 4. The item page states that the marketplace does not recommend items, in one line.
  - 5. No copy compares two items in prose on either page.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no marketplace string recommends an item.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line on the item page.
- **Repo placement:** strings.
- **Dependencies:** MKT-5100.
- **Acceptance:**
  - [ ] No recommendation or favourite wording.
  - [ ] No popularity wording.
  - [ ] No guided pick.
  - [ ] No prose comparison.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
