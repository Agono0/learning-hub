# 07.116 Design marketplace: a design whose files will not load

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Plugin loading is `apps/web/src/lib/plugins.ts` with `ensurePluginsLoaded()`, and the plugin contract is `packages/core/src/plugin.ts`. The installed list is MKT-10700.

### MKT-11600 An installed design that will not load

- **Parent / sub-features:** child of MKT-10700, children MKT-11600.1 (the row), MKT-11600.2 (the pages), MKT-11600.3 (limits)
- **What it does:** Keeps a design that fails to load from breaking the pages that use it.
- **Rules and edge cases:**
  - 1. A design that fails to load shows one line in the installed list saying it could not be loaded and the app never hides it.
  - 2. A page that used the design stays readable in the app's own look, on the rule in MKT-11100.
  - 3. The app never blanks a page and never shows a broken frame in place of a block.
  - 4. The line says what happened in the app's own words and never shows an error code or a file name.
  - 5. The app never retries on its own and never asks the user to reload.
  - 6. The app never removes the design for failing and never marks it for removal.
  - 7. The app never sends a report about the failure to anyone.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-10700.
- **Acceptance:**
  - [ ] One line, app's words.
  - [ ] Pages readable.
  - [ ] No error code.
  - [ ] No retry.
  - [ ] Design kept.
- **Test plan:** unit (load failure), visual check of the installed list.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/plugins.ts` loads plugins through `ensurePluginsLoaded()` at commit 37105ab and carries no failure line for the installed list.
- **Arabic and RTL:** The line is translated.

### MKT-11601 A design that fails part way through loading

- **Parent / sub-features:** child of MKT-11600, children MKT-11601.1 (what loads), MKT-11601.2 (the page), MKT-11601.3 (limits)
- **What it does:** Keeps a half loaded design from showing part of itself on a page.
- **Rules and edge cases:**
  - 1. A design that fails part way through is treated as not loaded and the app never shows the parts that did load.
  - 2. The app never mixes a design's own look with the app's look in one page.
  - 3. A page keeps the app's own look until the design loads whole.
  - 4. The app never shows a design's block in one place and the app's own in another.
  - 5. The app never keeps the parts that loaded for the next open.
  - 6. The app never asks the user to reload to finish loading.
  - 7. A design that loads on the next open shows whole and the app says nothing about the earlier failure.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list, the page view.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11600.
- **Acceptance:**
  - [ ] Treated as not loaded.
  - [ ] No mixing of looks.
  - [ ] App's look until it loads whole.
  - [ ] Nothing kept from a failure.
  - [ ] No reload asked.
- **Test plan:** unit (partial load), visual check of a page.
- **Sources:** our design.
- **Baseline:** `[ ]` `ensurePluginsLoaded()` in `apps/web/src/lib/plugins.ts` returns a promise at commit 37105ab and nothing rules on a partial load.
- **Arabic and RTL:** Direction independent.

### MKT-11602 A design that will not load after an update

- **Parent / sub-features:** child of MKT-11600, children MKT-11602.1 (the old copy), MKT-11602.2 (the listing), MKT-11602.3 (limits)
- **What it does:** Keeps a user working after an update breaks a design, without keeping a second copy around.
- **Rules and edge cases:**
  - 1. A design that fails after an update shows the failure line and the app never goes back to the copy it replaced.
  - 2. The app never keeps the old copy on the device after an update.
  - 3. A page that used the design stays readable in the app's own look.
  - 4. The listing still offers the install and the app never marks it as broken there.
  - 5. Installing it again adds it at the end of the installed list, on the rule in MKT-11103.
  - 6. The app never tells a user that an update broke the design.
  - 7. The app never rolls a design back on its own.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list, the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11600.
- **Acceptance:**
  - [ ] Failure line shown.
  - [ ] No old copy kept.
  - [ ] Pages readable.
  - [ ] Listing unchanged.
  - [ ] No rollback.
- **Test plan:** unit (update then failure), check the installed list.
- **Sources:** our design.
- **Baseline:** `[ ]` no rollback path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11603 A design that fails on one device only

- **Parent / sub-features:** child of MKT-11600, children MKT-11603.1 (the device), MKT-11603.2 (the listing), MKT-11603.3 (limits)
- **What it does:** Keeps a failure local to the device where it happened.
- **Rules and edge cases:**
  - 1. A failure shows on the device where it happened and the app never changes the listing for anyone.
  - 2. The app never marks a listing as broken for other readers.
  - 3. A second device with the same design loads it and the app says nothing about the first device.
  - 4. The app never sends a failure from one device to another.
  - 5. The app never keeps a count of failures per design.
  - 6. A user who removes the design on the failing device follows MKT-11100.
  - 7. The app never asks the user to report a failure.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11600.
- **Acceptance:**
  - [ ] Failure stays on its device.
  - [ ] Listing unchanged.
  - [ ] No count.
  - [ ] Removal is separate.
  - [ ] Nothing asked.
- **Test plan:** unit (failure state per device).
- **Sources:** our design.
- **Baseline:** `[ ]` no failure state is kept at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11604 What a failure never does

- **Parent / sub-features:** child of MKT-11600, children MKT-11604.1 (no data loss), MKT-11604.2 (no report), MKT-11604.3 (limits)
- **What it does:** Keeps a failed design from taking a user's pages or their work with it.
- **Rules and edge cases:**
  - 1. A failure never deletes a page, a block or a note.
  - 2. A failure never changes a page's stored values.
  - 3. The app never reports a failure to the app's own makers and never sends a log.
  - 4. The app never asks a user to send details about a failure.
  - 5. The app never shows a failure inside a page and never shows one twice.
  - 6. The app never blocks the installed list while a design fails.
  - 7. The help states in one sentence that a design that will not load leaves a page in the app's own look.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-11600.
- **Acceptance:**
  - [ ] No data lost.
  - [ ] Values unchanged.
  - [ ] Nothing sent.
  - [ ] No details asked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (page values after a failure).
- **Sources:** our design.
- **Baseline:** `[ ]` no failure report path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
