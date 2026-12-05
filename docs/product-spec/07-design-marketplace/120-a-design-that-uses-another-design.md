# 07.120 Design marketplace: a design that uses another design

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The plugin contract is `packages/core/src/plugin.ts` and loading is `apps/web/src/lib/plugins.ts`. An install is MKT-4000, the installed list is MKT-10700 and a load failure is MKT-11600.

### MKT-12000 A design that needs another design to work

- **Parent / sub-features:** child of MKT-4000, children MKT-12000.1 (the listing), MKT-12000.2 (the install), MKT-12000.3 (limits)
- **What it does:** Says on a listing that it needs another design, and installs nothing the user did not ask for.
- **Rules and edge cases:**
  - 1. A listing that needs another design shows one line naming it and the app never installs that other design.
  - 2. The install action installs only the design the user opened.
  - 3. The app never shows a combined install and never asks the user to install both.
  - 4. The line names the other design in the app's own words and the app never shows its address.
  - 5. A user who installs the design without the other one sees the load failure line, on the rule in MKT-11600.
  - 6. The app never checks whether the other design is on the device before installing.
  - 7. The app never blocks the install because the other design is missing.
- **Data:** listings, installed designs.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-4000.
- **Acceptance:**
  - [ ] One line naming the other design.
  - [ ] Only the opened design installed.
  - [ ] No combined install.
  - [ ] No address shown.
  - [ ] Install never blocked.
- **Test plan:** unit (install of a design with a dependency), visual check of the listing.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` defines the plugin contract at commit 37105ab and carries no dependency field.
- **Arabic and RTL:** The line is translated.

### MKT-12001 A design that needs a design the app does not carry

- **Parent / sub-features:** child of MKT-12000, children MKT-12001.1 (the listing), MKT-12001.2 (the words), MKT-12001.3 (limits)
- **What it does:** Keeps a listing whose dependency is gone readable, without a broken install.
- **Rules and edge cases:**
  - 1. A listing whose needed design is no longer on the marketplace shows the same one line and the app never offers a link to it.
  - 2. The app never hides the listing and never removes it.
  - 3. The install still works and the design still shows the failure line when it cannot load, on the rule in MKT-11600.
  - 4. The app never says the other design is gone.
  - 5. The app never suggests a design with a similar name.
  - 6. The app never asks the publisher which design was meant.
  - 7. The app never counts listings with a missing dependency.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12000.
- **Acceptance:**
  - [ ] Listing still shown.
  - [ ] No link offered.
  - [ ] Install still works.
  - [ ] Nothing said about the other design.
  - [ ] No counts.
- **Test plan:** unit (listing with a missing dependency).
- **Sources:** our design.
- **Baseline:** `[ ]` no dependency field exists in `packages/core/src/plugin.ts` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12002 Two designs that need each other

- **Parent / sub-features:** child of MKT-12000, children MKT-12002.1 (the install), MKT-12002.2 (the load), MKT-12002.3 (limits)
- **What it does:** Keeps two designs that name each other from looping when a user installs them.
- **Rules and edge cases:**
  - 1. Two designs that name each other install one at a time and the app never installs either twice.
  - 2. A load that would go round in a circle stops after the first pass and the app never loops.
  - 3. The app never shows a line about a circle and never names either design.
  - 4. The page using them shows the app's own look, on the rule in MKT-11601.
  - 5. The app never removes either design for the circle.
  - 6. A user who removes one of the two sees the other's failure line, on the rule in MKT-11600.
  - 7. The app never counts how many passes a load took.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12000.
- **Acceptance:**
  - [ ] Installed once each.
  - [ ] Load stops.
  - [ ] No line about a circle.
  - [ ] App's own look used.
  - [ ] Neither removed.
- **Test plan:** unit (two designs naming each other).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/plugins.ts` loads plugins at commit 37105ab with no guard against a design naming another in a circle.
- **Arabic and RTL:** Direction independent.

### MKT-12003 A dependency removed after an install

- **Parent / sub-features:** child of MKT-12000, children MKT-12003.1 (the design), MKT-12003.2 (the pages), MKT-12003.3 (limits)
- **What it does:** Keeps a design that loses the design it needed from breaking a page.
- **Rules and edge cases:**
  - 1. A design whose needed design was removed shows the load failure line, on the rule in MKT-11600.
  - 2. A page that used it stays readable in the app's own look, on the rule in MKT-11100.
  - 3. The app never removes the dependent design on its own.
  - 4. The app never asks the user to remove it.
  - 5. The app never reinstalls the needed design to fix it.
  - 6. The listing still offers the install and the app never marks it as broken there.
  - 7. The app never tells the user which design was removed.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12000.
- **Acceptance:**
  - [ ] Failure line shown.
  - [ ] Pages readable.
  - [ ] Dependent design kept.
  - [ ] Nothing reinstalled.
  - [ ] Listing unchanged.
- **Test plan:** unit (dependent design after a removal).
- **Sources:** our design.
- **Baseline:** `[ ]` no dependency field exists in `packages/core/src/plugin.ts` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12004 What a dependency never does

- **Parent / sub-features:** child of MKT-12000, children MKT-12004.1 (no auto install), MKT-12004.2 (no counts), MKT-12004.3 (limits)
- **What it does:** Keeps a design's dependency a note on the listing and never a purchase or an automatic install.
- **Rules and edge cases:**
  - 1. The app never installs a needed design without the user asking for it.
  - 2. The app never charges for a needed design, since no design is sold.
  - 3. The app never counts how many designs need others.
  - 4. The app never shows a chain of needed designs on a listing.
  - 5. The app never sends the list of a user's installed designs anywhere.
  - 6. The app never asks the user to install a design's needs before opening a page.
  - 7. The help states in one sentence that a design may need another and that the app installs only what a user asks for.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-12000.
- **Acceptance:**
  - [ ] No automatic install.
  - [ ] No charge.
  - [ ] No counts.
  - [ ] No chain shown.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the install path's requests.
- **Sources:** our design.
- **Baseline:** `[ ]` no dependency field exists in `packages/core/src/plugin.ts` at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
