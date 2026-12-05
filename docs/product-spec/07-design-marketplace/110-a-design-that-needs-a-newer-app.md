# 07.110 Design marketplace: a design that needs a newer app

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Plugin loading is `apps/web/src/lib/plugins.ts` and the plugin contract is `packages/core/src/plugin.ts`. Installed designs are listed per the rule in MKT-10700.

### MKT-11000 A design built for a later app version

- **Parent / sub-features:** child of MKT-2000, children MKT-11000.1 (the page), MKT-11000.2 (the install), MKT-11000.3 (limits)
- **What it does:** Says plainly that a design needs a newer app and never installs a part of it.
- **Rules and edge cases:**
  - 1. A design that names a later app version shows one line saying so and the app never installs it.
  - 2. The install action is not shown for that design and the app never offers a partial install.
  - 3. The app never installs the parts of a design it can read and never says it installed the rest later.
  - 4. The line names the app version the design needs in the app's own words and never shows a version number the app cannot check.
  - 5. The app never downloads a design's files before it has read the version it needs.
  - 6. A design with no stated version installs on the rule in MKT-4000 and the app never treats a missing version as too new.
  - 7. The app never checks for an app update on its own from this page and never sends the user to a store.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-2000.
- **Acceptance:**
  - [ ] One line about the version.
  - [ ] No install action.
  - [ ] No partial install.
  - [ ] No download before the check.
  - [ ] No update prompt.
- **Test plan:** unit (version gate), visual check of the listing page.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/plugins.ts` loads plugins and nothing compares a design's needed version with the app's at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-11001 A design that already sits on the device

- **Parent / sub-features:** child of MKT-11000, children MKT-11001.1 (the installed copy), MKT-11001.2 (the update), MKT-11001.3 (limits)
- **What it does:** Keeps a design that works from being replaced by one the app cannot read.
- **Rules and edge cases:**
  - 1. An installed design keeps working when its listing changes to need a newer app, and the app never replaces it.
  - 2. The app never updates an installed design to a version it cannot read and never removes the old one.
  - 3. The installed list shows the design as it was and the app says nothing about the newer listing.
  - 4. The app never marks an installed design as broken because its listing changed.
  - 5. A user who opens the listing sees the version line and the app never offers the update there.
  - 6. The app never keeps a second copy of the design while it waits for an app update.
  - 7. The app never counts designs held back by a version and never reports one.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11000.
- **Acceptance:**
  - [ ] Installed design keeps working.
  - [ ] No bad update.
  - [ ] List unchanged.
  - [ ] Not marked broken.
  - [ ] No report.
- **Test plan:** unit (installed design after a listing change), check the installed list.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` defines the plugin contract and carries no app version field at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11002 A design whose version cannot be read

- **Parent / sub-features:** child of MKT-11000, children MKT-11002.1 (the listing), MKT-11002.2 (the install), MKT-11002.3 (limits)
- **What it does:** Treats an unreadable version as a reason not to install, and says so without detail.
- **Rules and edge cases:**
  - 1. A design whose version field the app cannot read shows one line saying it cannot be installed on this app.
  - 2. The app never installs a design whose version it could not read and never guesses the version.
  - 3. The line never shows the field's raw text and never shows a code.
  - 4. The app never shows an install action for that design.
  - 5. A design that names no version at all is not this case and installs on the rule in MKT-4000.
  - 6. The app never asks the publisher a question from the listing page.
  - 7. The app never retries a version read on its own and never asks the user to try again.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11000.
- **Acceptance:**
  - [ ] One line, no detail.
  - [ ] Never installed.
  - [ ] No install action.
  - [ ] No publisher question.
  - [ ] No retry.
- **Test plan:** unit (unreadable version field), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no version check exists in `apps/web/src/lib/plugins.ts` at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-11003 What the version line says

- **Parent / sub-features:** child of MKT-11000, children MKT-11003.1 (the words), MKT-11003.2 (what it leaves out), MKT-11003.3 (limits)
- **What it does:** Keeps the version line short, in the app's own words, and free of advice.
- **Rules and edge cases:**
  - 1. The line says the design needs a newer app in one sentence and the app never adds a second.
  - 2. The line never names a store and never gives a link.
  - 3. The line never tells the user to update and never says the design is broken.
  - 4. The line never blames the publisher.
  - 5. The line sits where the install action would be and the app never puts it in a banner over the page.
  - 6. The app never shows the line twice on one listing.
  - 7. The app never shows the line on a design that installs.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** strings.
- **Dependencies:** MKT-11000.
- **Acceptance:**
  - [ ] One sentence.
  - [ ] No store or link.
  - [ ] No advice.
  - [ ] No blame.
  - [ ] In place of the action.
- **Test plan:** copy review of every state of the listing page.
- **Sources:** our design.
- **Baseline:** `[ ]` no version line exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.

### MKT-11004 A design that needs an older app

- **Parent / sub-features:** child of MKT-11000, children MKT-11004.1 (the install), MKT-11004.2 (the record), MKT-11004.3 (limits)
- **What it does:** Installs a design built for an older app when the app can still read it, and never hides that it is old.
- **Rules and edge cases:**
  - 1. A design built for an older app installs when the app reads its format, and the app never refuses it for being old.
  - 2. The listing shows the design's own version in the app's own words and the app never hides it.
  - 3. The app never says the design is up to date and never claims support.
  - 4. The app never changes an old design's stored settings to match the app's own and never rewrites its values.
  - 5. An old design that will not load shows the installed list's failure line, on the rule in MKT-10700.
  - 6. The app never offers to find a newer version of the design.
  - 7. The app never marks an old design differently in search results and never pushes it down.
- **Data:** listings, installed designs.
- **API and events:** none.
- **UI:** the listing page, the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11000.
- **Acceptance:**
  - [ ] Old designs install when readable.
  - [ ] Version shown.
  - [ ] No support claim.
  - [ ] Values untouched.
  - [ ] Not pushed down in search.
- **Test plan:** unit (install of an old format), check search order.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` carries a plugin contract with no version comparison at commit 37105ab.
- **Arabic and RTL:** Direction independent.
