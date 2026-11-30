# 06.38 Page designer: page data sources and bindings

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts`, `apps/web/src/components/dashboard/widgets.tsx` and the page settings code. Everything below is our design unless a Sources line says otherwise.

### DSG-3800 A page can read from one source

- **Parent / sub-features:** child of DSG-501, children DSG-3800.1 (source kinds), DSG-3800.2 (limits), DSG-3800.3 (state)
- **What it does:** Lets a designer point a page at a single source of data so blocks on it can show the same numbers without repeating the setup.
- **Rules and edge cases:**
  - 1. A page has at most one source, chosen from the four the app already owns: habits, focus sessions, study room sessions and journal entries.
  - 2. The source is chosen in page settings and stored with the page, not with each block.
  - 3. Blocks read from the page source by default, and a block that needs a different source declares its own, overriding the page.
  - 4. A page with no source shows static blocks only, and binding blocks are unavailable rather than empty.
  - 5. Changing the page source never rewrites block settings; a block whose binding no longer fits shows an unbound state with one line naming the field it lost.
  - 6. The source choice is per page, so two pages on the same board can read different sources.
  - 7. A test asserts a page source change leaves every block's stored settings byte for byte identical.
- **Data:** page source reference, per-block overrides.
- **API and events:** none.
- **UI:** a source picker in page settings.
- **Repo placement:** page settings, block binding.
- **Dependencies:** DSG-501, DSG-1200.
- **Acceptance:**
  - [ ] One source per page, four kinds.
  - [ ] Block override wins over the page source.
  - [ ] No source means binding blocks unavailable.
  - [ ] Source change never rewrites block settings.
- **Test plan:** integration (switch source on a page with bindings), unit (settings untouched test).
- **Sources:** our design.
- **Baseline:** `[ ]` no page level source.
- **Arabic and RTL:** Picker labels translated; source names keep their product names.

### DSG-3801 Binding a block field to a source field

- **Parent / sub-features:** child of DSG-3800, children DSG-3801.1 (mapping), DSG-3801.2 (mismatch), DSG-3801.3 (limits)
- **What it does:** Connects one field in a block to one field in the page source, with the connection visible in the block settings.
- **Rules and edge cases:**
  - 1. A binding names a source field and a block field, and only compatible pairs are offered: number to number, text to text, date to date.
  - 2. Each block can bind at most three fields, because a block that binds everything is a report, not a block.
  - 3. The binding list shows each pair in one line with the source field first, so the direction is never ambiguous.
  - 4. Removing a binding restores the block's own value, and that value is kept while the binding is active so removal is not destructive.
  - 5. A binding to a field the source no longer provides shows an unbound state and keeps the last value marked as stale with the time it was read.
  - 6. Binding is refused on blocks that hold user text (DSG-3400), because overwriting typed text silently is not acceptable.
  - 7. A test asserts a removed binding restores the exact previous value.
- **Data:** binding pairs per block.
- **API and events:** none.
- **UI:** a binding list in block settings.
- **Repo placement:** block binding, block settings.
- **Dependencies:** DSG-3800.
- **Acceptance:**
  - [ ] Compatible pairs only.
  - [ ] Three bindings per block at most.
  - [ ] Removal restores the previous value.
  - [ ] Text blocks cannot be bound.
- **Test plan:** unit (pair compatibility, restore), integration (stale binding).
- **Sources:** our design.
- **Baseline:** `[ ]` no field bindings.
- **Arabic and RTL:** The list is mirrored; source and block field names are translated consistently.

### DSG-3802 When a page source has no data

- **Parent / sub-features:** child of DSG-3800, children DSG-3802.1 (empty), DSG-3802.2 (partial), DSG-3802.3 (limits)
- **What it does:** Decides what a bound block shows when the source has nothing, so an empty state is never mistaken for a zero.
- **Rules and edge cases:**
  - 1. An empty source shows a plain empty line, never a zero, a dash or a fabricated value.
  - 2. A source with data for some periods and not others shows a gap, not a zero, in charts.
  - 3. The empty line names the source and offers one action to open it, so a designer can see why it is empty.
  - 4. A block with two or more bound fields where only some are empty shows the empty line for the whole block, not a mixed figure.
  - 5. No copy says the user has no activity, only that the source has nothing for the period.
  - 6. A test asserts zero never renders where the source reported nothing.
- **Data:** empty and partial states.
- **API and events:** none.
- **UI:** an empty line with one action.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-3801.
- **Acceptance:**
  - [ ] Empty renders as empty, never zero.
  - [ ] Gaps in charts, not zeros.
  - [ ] One action to open the source.
  - [ ] Wording avoids claims about the user.
- **Test plan:** unit (empty rendering), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no empty handling for bindings.
- **Arabic and RTL:** The line is translated; it mirrors with the layout.

### DSG-3803 How often a bound value refreshes

- **Parent / sub-features:** child of DSG-3800, children DSG-3803.1 (cadence), DSG-3803.2 (manual), DSG-3803.3 (limits)
- **What it does:** Sets when a bound value is re-read, so a page is current without polling the app's data on every keystroke.
- **Rules and edge cases:**
  - 1. Bound values refresh when the page is opened and when the source records a change while the page is open.
  - 2. There is no timed polling; a page left open shows values from its last read with the read time in the block's details.
  - 3. A manual refresh action re-reads every bound block on the page and states when it last ran.
  - 4. A refresh never interrupts editing and never moves the designer's scroll position.
  - 5. A source change while the page is closed is picked up on the next open, not pushed to a closed page.
  - 6. A value older than the session is marked with its read time in the block details, not on the face of the block.
  - 7. A test asserts no network or data read happens on a timer while a page is idle.
- **Data:** last read time per binding.
- **API and events:** none.
- **UI:** a refresh action and a read time in details.
- **Repo placement:** block binding, page shell.
- **Dependencies:** DSG-3801.
- **Acceptance:**
  - [ ] Read on open and on source change.
  - [ ] No timed polling.
  - [ ] Manual refresh with a stated last run.
  - [ ] Scroll position preserved.
- **Test plan:** unit (no timer reads), integration (edit while refresh runs).
- **Sources:** our design.
- **Baseline:** `[ ]` no refresh policy.
- **Arabic and RTL:** Times and dates use locale formats.

### DSG-3804 Sharing a page that reads the user's data

- **Parent / sub-features:** child of DSG-3800, children DSG-3804.1 (share), DSG-3804.2 (guest view), DSG-3804.3 (limits)
- **What it does:** Handles the case where a bound page is shared, so the user's own numbers are not handed to someone else by accident.
- **Rules and edge cases:**
  - 1. A page with bindings cannot be shared until the user chooses one of two options: share with values frozen at the time of sharing, or share with bindings removed.
  - 2. Frozen values carry the read time in the guest view, so a reader knows they are a snapshot.
  - 3. A guest view never re-reads the source and never shows a value that changed after sharing.
  - 4. Bindings removed means the blocks show their static values, and the guest sees no empty lines that hint at hidden data.
  - 5. The share screen states which option was chosen, and changing it later produces a new link rather than changing what an existing reader sees.
  - 6. Sharing a bound page is refused for guest links set to live view (DSG-2900), because live plus bound is the accidental disclosure case.
  - 7. A test asserts a guest view of a frozen page makes no source read.
- **Data:** share mode, snapshot time.
- **API and events:** none.
- **UI:** a two option choice on the share screen.
- **Repo placement:** sharing, guest view.
- **Dependencies:** DSG-2900, DSG-3801.
- **Acceptance:**
  - [ ] Two options required before sharing.
  - [ ] Frozen values show the read time.
  - [ ] Guest view never re-reads.
  - [ ] Live guest view refused for bound pages.
- **Test plan:** integration (share each way, open as guest), unit (no read on guest view).
- **Sources:** our design.
- **Baseline:** `[ ]` no bound page sharing rules.
- **Arabic and RTL:** The choice screen is translated; snapshot times use locale formats.

### DSG-3805 Exporting a page that reads the user's data

- **Parent / sub-features:** child of DSG-3800, children DSG-3805.1 (export), DSG-3805.2 (contents), DSG-3805.3 (limits)
- **What it does:** Decides what an exported page contains when blocks are bound, since an export is a file that outlives the app.
- **Rules and edge cases:**
  - 1. An export always writes the values as they were at export time and never a live reference.
  - 2. The export states the read time for each bound block in a single line under the block.
  - 3. Bindings themselves are not exported; a re-imported page has static values and says so.
  - 4. A block with no value at export time is written as empty, never as zero (DSG-3802).
  - 5. Export is refused while a page is being edited, with one line asking the designer to finish the edit.
  - 6. The export file never contains raw source records, only the values the blocks show.
  - 7. A test asserts the export has no source identifiers and no more fields than the blocks display.
- **Data:** export payload with read times.
- **API and events:** none.
- **UI:** the export action in the page menu.
- **Repo placement:** export.
- **Dependencies:** DSG-3801, DSG-2800.
- **Acceptance:**
  - [ ] Values frozen at export.
  - [ ] Read time per bound block.
  - [ ] No bindings in the file.
  - [ ] No raw records exported.
- **Test plan:** unit (export payload shape), integration (export during edit refused).
- **Sources:** our design.
- **Baseline:** `[ ]` no bound export rules.
- **Arabic and RTL:** Exported files follow the page's own direction; numbers use locale digits.

### DSG-3806 What page sources do not promise

- **Parent / sub-features:** child of DSG-3800, children DSG-3806.1 (no joins), DSG-3806.2 (no formulas), DSG-3806.3 (limits)
- **What it does:** States the limits of page sources plainly, so a designer does not expect a spreadsheet.
- **Rules and edge cases:**
  - 1. A page reads one source and there is no way to combine two sources in one page.
  - 2. There are no formulas, no calculated fields and no aggregates beyond the ones a block already computes.
  - 3. A source field is read only; a page never writes back to the source.
  - 4. No copy calls the feature a data connection, a query or a report builder.
  - 5. The page settings state the one source limit in one sentence next to the picker.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no block renders a value computed from two sources.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one sentence beside the source picker.
- **Repo placement:** page settings, strings.
- **Dependencies:** DSG-3800.
- **Acceptance:**
  - [ ] One source, stated.
  - [ ] No formulas or aggregates beyond block defaults.
  - [ ] Read only, never writes back.
  - [ ] No query or report builder wording.
- **Test plan:** copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated with the same limits.
