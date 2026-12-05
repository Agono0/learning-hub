# 07.385 Design marketplace: a marketplace item that is a plugin

**Status:** reachable - `packages/core/src/plugin-loader.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A buyer's own library is MKT-31000, an item installed twice on one device is 07.179, and the plugin contract lives in `packages/core/src/plugin.ts` and `packages/core/src/plugin-loader.ts`.

### MKT-38500 A plugin whose name is already registered

- **Parent / sub-features:** child of MKT-31000, children MKT-38500.1 (the name), MKT-38500.2 (the reader), MKT-38500.3 (limits)
- **What it does:** Records that the loader keys plugins by `name` and skips a second plugin under a name that is already registered, with only a console warning, and sets the rule that an install of such an item says so in the app.
- **Rules and edge cases:**
  - 1. An item whose plugin name is already registered is shown as already installed, on the rule in MKT-31000.
  - 2. The app never reports a skipped duplicate as a finished install, on the rule in MKT-38504.
  - 3. A reader who installs it is told which installed plugin holds the name, on the rule in MKT-38500.
  - 4. The app never replaces the registered plugin with the new one, on the rule in MKT-38500.
  - 5. A reader who wants the new one is told to remove the old one first, on the rule in MKT-38502.
  - 6. The app never hides the skip in the console only, on the rule in MKT-38504.
  - 7. A test loads two plugins with one name and finds the second reported, on the rule in MKT-38501.
- **Data:** the plugin's own name.
- **API and events:** none.
- **UI:** the item page; states: name taken.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for the registry.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] Shown as installed.
  - [ ] Not a finished install.
  - [ ] Holder named.
  - [ ] First plugin kept.
  - [ ] Skip visible in the app.
- **Test plan:** unit (two plugins one name), manual script (install an item whose name is taken).
- **Sources:** `packages/core/src/plugin-loader.ts`.
- **Baseline:** `[x]` `packages/core/src/plugin-loader.ts` skips a duplicate name with `console.warn` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38501 A version that is only a non-empty string

- **Parent / sub-features:** child of MKT-38500, children MKT-38501.1 (the version), MKT-38501.2 (the reader), MKT-38501.3 (limits)
- **What it does:** Records that the contract only requires `version` to be a non-empty string and calls it semver-ish, and sets the rule that the marketplace never orders two versions by comparing the strings.
- **Rules and edge cases:**
  - 1. The marketplace orders versions by numbers split at the dots, on the rule in MKT-31000.
  - 2. The app never orders versions by comparing the strings, on the rule in MKT-38504.
  - 3. A reader sees 1.10.0 as newer than 1.9.0, on the rule in MKT-38501.
  - 4. The app never offers an update for a version it cannot read as numbers, on the rule in MKT-38501.
  - 5. A publisher whose version has text such as beta is shown as written, on the rule in MKT-38502.
  - 6. The app never rewrites a publisher's version string, on the rule in MKT-38504.
  - 7. A test compares 1.9.0 and 1.10.0 and finds the second newer, on the rule in MKT-38500.
- **Data:** the plugin's own version string.
- **API and events:** none.
- **UI:** the item page; states: version shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the contract.
- **Dependencies:** MKT-38500.
- **Acceptance:**
  - [ ] Numeric order.
  - [ ] No string compare.
  - [ ] 1.10.0 above 1.9.0.
  - [ ] No update for odd versions.
  - [ ] String shown as written.
- **Test plan:** unit (compare 1.9.0 and 1.10.0), manual script (list an item with a beta version).
- **Sources:** `packages/core/src/plugin.ts`.
- **Baseline:** `[x]` `packages/core/src/plugin.ts` checks only `z.string().min(1)` for version at commit 37105ab.
- **Arabic and RTL:** The version stays left to right.

### MKT-38502 A setup that throws on load

- **Parent / sub-features:** child of MKT-38500, children MKT-38502.1 (the failure), MKT-38502.2 (the reader), MKT-38502.3 (limits)
- **What it does:** Records that a plugin whose `setup` throws is logged and skipped, and `loadPlugins` never rejects, and sets the rule that the install is shown as failed with the plugin left unregistered.
- **Rules and edge cases:**
  - 1. An item whose setup throws is shown as failed to start, on the rule in MKT-31000.
  - 2. The app never lists a failed plugin as running, on the rule in MKT-38504.
  - 3. A reader who sees the failure can remove the item, on the rule in MKT-38502.
  - 4. The app never shows the thrown error text from third-party code as a button or link, on the rule in MKT-38502.
  - 5. A reader whose other plugins loaded still has them, on the rule in MKT-38503.
  - 6. The app never retries the setup in a loop, on the rule in MKT-38504.
  - 7. A test loads one good and one throwing plugin and finds one registered, on the rule in MKT-38501.
- **Data:** the plugin's own load result.
- **API and events:** none.
- **UI:** the library item; states: failed to start.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for the registry.
- **Dependencies:** MKT-38500.
- **Acceptance:**
  - [ ] Shown as failed.
  - [ ] Never running.
  - [ ] Removal offered.
  - [ ] Error as plain text.
  - [ ] Others kept.
- **Test plan:** unit (one good, one throwing), manual script (install a plugin whose setup throws).
- **Sources:** `packages/core/src/plugin-loader.ts`.
- **Baseline:** `[x]` `packages/core/src/plugin-loader.ts` catches a setup error and skips the plugin at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38503 An update that shares the name of the old version

- **Parent / sub-features:** child of MKT-38500, children MKT-38503.1 (the update), MKT-38503.2 (the reader), MKT-38503.3 (limits)
- **What it does:** Records that an updated plugin has the same name as the old one, so the loader would skip it as a duplicate until the old one is dropped, and sets the rule that an update replaces the old entry in one step.
- **Rules and edge cases:**
  - 1. An update removes the old registration and then loads the new one, on the rule in MKT-31000.
  - 2. The app never leaves the old version running after an update, on the rule in MKT-38504.
  - 3. A reader who updates sees the new version named, on the rule in MKT-38503.
  - 4. The app never ends with neither version registered, on the rule in MKT-38503.
  - 5. A failed update restores the old registration, on the rule in MKT-38502.
  - 6. The app never reports success before the new setup returns, on the rule in MKT-38504.
  - 7. A test updates one plugin and finds the new version registered once, on the rule in MKT-38501.
- **Data:** the plugin's own old and new versions.
- **API and events:** none.
- **UI:** the library item; states: updating.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for the registry.
- **Dependencies:** MKT-38500.
- **Acceptance:**
  - [ ] Old dropped first.
  - [ ] Never both.
  - [ ] New version named.
  - [ ] Never neither.
  - [ ] Failure restores.
- **Test plan:** unit (update path with a failing new setup), manual script (update an installed plugin).
- **Sources:** `packages/core/src/plugin-loader.ts`.
- **Baseline:** `[ ]` `packages/core/src/plugin-loader.ts` skips a registered name and has no update path at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38504 Limits of a plugin item

- **Parent / sub-features:** child of MKT-38500, children MKT-38504.1 (the limits), MKT-38504.2 (the reader), MKT-38504.3 (checks)
- **What it does:** Holds the limits for plugin items, and never lets one case widen what a plugin may do.
- **Rules and edge cases:**
  - 1. A plugin item follows the limits here, on the rule in MKT-31000.
  - 2. The app never renders a widget's text as HTML, on the rule in MKT-38504.
  - 3. A reader of the spec finds the limits in plain words, on the rule in MKT-38504.
  - 4. The app never changes a limit for one publisher, on the rule in MKT-38500.
  - 5. A reader who hits a limit sees which one, on the rule in MKT-38501.
  - 6. The app never counts a limit hit as a fault, on the rule in MKT-38503.
  - 7. A reader who reports a limit finds it logged, on the rule in MKT-38502.
- **Data:** the plugin's own limits.
- **API and events:** none.
- **UI:** the item page; states: limit shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the contribution types.
- **Dependencies:** MKT-38500.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No HTML from widgets.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (install a widget with markup in its text).
- **Sources:** `packages/core/src/plugin.ts`.
- **Baseline:** `[x]` `packages/core/src/plugin.ts` says widget content never renders as HTML at commit 37105ab.
- **Arabic and RTL:** Direction independent.
