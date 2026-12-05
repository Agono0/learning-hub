# 07.59 Design marketplace: filters on a search or a category

Repo checked at commit 74165639. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the search code. Everything below is our design unless a Sources line says otherwise. Search itself is MKT-3602 and category order is MKT-5400; this covers narrowing a list.

### MKT-5900 The four filters

- **Parent / sub-features:** child of MKT-3602, children MKT-5900.1 (list), MKT-5900.2 (behaviour), MKT-5900.3 (limits)
- **What it does:** Lets a reader narrow a list by facts the app actually holds, and nothing else.
- **Rules and edge cases:**
  - 1. Four filters exist: kind, price as free or paid, whether the reader has it installed, and whether it needs a newer app version.
  - 2. Each filter is a plain choice with a clear all option, and the count of matching items is stated.
  - 3. Filters combine with each other and with a search term, and every active filter is shown above the list with a way to remove it.
  - 4. There is no rating filter, no popularity filter and no publisher size filter, since none of those facts exist.
  - 5. A filter is applied to the current list only and is not kept on the account.
  - 6. A test asserts each filter narrows correctly and that combined filters intersect.
  - 7. A test asserts every active filter is visible with a remove action.
- **Data:** item facts.
- **API and events:** none.
- **UI:** a filter row above the list.
- **Repo placement:** marketplace pages, search.
- **Dependencies:** MKT-3602.
- **Acceptance:**
  - [ ] Four filters.
  - [ ] Combine with search.
  - [ ] Active filters visible and removable.
  - [ ] No rating or popularity filter.
- **Test plan:** unit (filter logic), integration (combine two filters).
- **Sources:** our design.
- **Baseline:** `[ ]` no filter set.
- **Arabic and RTL:** Filter labels are translated; the row mirrors.

### MKT-5901 When a filter removes everything

- **Parent / sub-features:** child of MKT-5900, children MKT-5901.1 (empty), MKT-5901.2 (recovery), MKT-5901.3 (limits)
- **What it does:** Keeps an empty filtered list from looking like an empty marketplace.
- **Rules and edge cases:**
  - 1. An empty result states which filters produced it and offers one action to clear them all.
  - 2. The line names each active filter, so a reader can see which one is doing the work.
  - 3. The empty state never suggests an item the reader might like instead.
  - 4. Clearing returns to the list as it was before the filters, with the search term still applied.
  - 5. The empty state never says the marketplace has nothing, since the filters did that.
  - 6. A test asserts the line names the active filters and that clearing keeps the search term.
  - 7. A test asserts no suggestion appears.
- **Data:** active filters.
- **API and events:** none.
- **UI:** an empty state with a clear action.
- **Repo placement:** marketplace pages, search.
- **Dependencies:** MKT-5900.
- **Acceptance:**
  - [ ] Filters named.
  - [ ] Clear all action.
  - [ ] Search term kept.
  - [ ] No suggestion.
- **Test plan:** unit (empty state), integration (filter to nothing).
- **Sources:** our design.
- **Baseline:** `[ ]` no filtered empty state.
- **Arabic and RTL:** The line is translated.

### MKT-5902 The installed filter

- **Parent / sub-features:** child of MKT-5900, children MKT-5902.1 (meaning), MKT-5902.2 (privacy), MKT-5902.3 (limits)
- **What it does:** Defines what installed means, since the answer depends on the device and the account.
- **Rules and edge cases:**
  - 1. Installed means installed on the device the reader is using now, and the filter states that in one line.
  - 2. An item installed on another device of the same account is not counted, since the filter is about this device.
  - 3. The filter's results are computed on the device and are never sent to the server as a query.
  - 4. The filter never reveals what another account has installed, and no item page shows an install count.
  - 5. Where an installed item is unavailable, the filter still finds it and the row marks it (MKT-5802).
  - 6. A test asserts the filter is device scoped and that no install data leaves the device.
  - 7. A test asserts an unavailable installed item is found and marked.
- **Data:** local install state.
- **API and events:** none.
- **UI:** the filter row.
- **Repo placement:** marketplace pages, search.
- **Dependencies:** MKT-5900.
- **Acceptance:**
  - [ ] This device only, stated.
  - [ ] Computed locally.
  - [ ] No install count anywhere.
  - [ ] Unavailable installed items found and marked.
- **Test plan:** unit (filter scope), integration (two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no installed filter rule.
- **Arabic and RTL:** The line is translated.

### MKT-5903 The needs a newer app version filter

- **Parent / sub-features:** child of MKT-5900, children MKT-5903.1 (meaning), MKT-5903.2 (rows), MKT-5903.3 (limits)
- **What it does:** Lets a reader hide items their app cannot install, since a list of unusable items wastes their time.
- **Rules and edge cases:**
  - 1. The filter finds items whose stated minimum app version is above the one running.
  - 2. The filter is off by default, so a reader sees everything and decides.
  - 3. A row for such an item states the version it needs, in one line, and offers no install control.
  - 4. The filter never hides an item silently when it is off, and the row still shows the version line.
  - 5. Where the app cannot read an item's minimum version, the item is treated as installable and the row says the version is not stated.
  - 6. A test asserts the filter is off by default and that a row states the needed version.
  - 7. A test asserts an unstated version is treated as installable.
- **Data:** minimum app version per item.
- **API and events:** none.
- **UI:** the filter row and item rows.
- **Repo placement:** marketplace pages, search.
- **Dependencies:** MKT-5900.
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Needed version stated per row.
  - [ ] Unstated treated as installable.
  - [ ] No install control on unusable items.
- **Test plan:** unit (version compare), integration (filter on).
- **Sources:** our design.
- **Baseline:** `[ ]` no version filter.
- **Arabic and RTL:** Version numbers stay left to right.

### MKT-5904 What filters never do

- **Parent / sub-features:** child of MKT-5900, children MKT-5904.1 (no personalisation), MKT-5904.2 (wording), MKT-5904.3 (limits)
- **What it does:** Keeps a filtered list from becoming a personalised feed or a place to sell a position.
- **Rules and edge cases:**
  - 1. Filters never reorder results and never change what an order means (MKT-5400).
  - 2. No filter is applied automatically from a reader's history, language or installs, beyond the script grouping in name order.
  - 3. No filter position is sold, sponsored or promoted.
  - 4. There is no saved filter set, no saved search and no alert for a filter.
  - 5. No copy calls a filtered list recommended, tailored or for you.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts filters do not reorder and that no saved filter route exists.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the search help.
- **Repo placement:** strings.
- **Dependencies:** MKT-5900.
- **Acceptance:**
  - [ ] No reordering.
  - [ ] No automatic filter.
  - [ ] No saved filter or alert.
  - [ ] No personalised wording.
- **Test plan:** copy review, unit (no saved route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
