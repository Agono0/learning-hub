# 07.126 Design marketplace: a design a page cannot use

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The plugin contract is `packages/core/src/plugin.ts`. An install is MKT-4000, a load failure is MKT-11600 and a design's settings are MKT-11900.

### MKT-12600 A design that names a block the app does not carry

- **Parent / sub-features:** child of MKT-4000, children MKT-12600.1 (the listing), MKT-12600.2 (the install), MKT-12600.3 (limits)
- **What it does:** Installs a design that names a block the app does not carry and shows the app's own look for that block.
- **Rules and edge cases:**
  - 1. A design that names a block the app does not carry installs and the app never blocks it.
  - 2. A page that uses the design shows the app's own look where that block would be, on the rule in MKT-11601.
  - 3. The app never shows a broken frame and never shows a line inside a page about the block.
  - 4. The app never drops the design for the block it cannot read.
  - 5. The listing never says which block the app does not carry.
  - 6. The app never asks the user to update for the block, on the rule in MKT-11000.
  - 7. The app never counts designs with an unreadable block.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list, the page view.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-4000.
- **Acceptance:**
  - [ ] Installs.
  - [ ] App's own look for the block.
  - [ ] No broken frame.
  - [ ] Design kept.
  - [ ] Nothing said about the block.
- **Test plan:** unit (design with an unknown block), visual check of a page.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` defines the plugin contract at commit 37105ab and carries no block list.
- **Arabic and RTL:** Direction independent.

### MKT-12601 A design that only styles one kind of block

- **Parent / sub-features:** child of MKT-12600, children MKT-12601.1 (the page), MKT-12601.2 (the blocks), MKT-12601.3 (limits)
- **What it does:** Keeps a page's other blocks in the app's own look when a design styles only one kind.
- **Rules and edge cases:**
  - 1. A design that styles one kind of block leaves the other blocks in the app's own look and the app never applies it to them.
  - 2. The app never mixes a design's look and the app's look inside one block.
  - 3. A block the design does not style keeps its own stored values.
  - 4. The app never shows a line about which blocks a design styles.
  - 5. The app never asks the design to style more blocks.
  - 6. A page with only unstyled blocks shows the app's own look throughout.
  - 7. The app never counts styled blocks.
- **Data:** installed designs, pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12600.
- **Acceptance:**
  - [ ] Other blocks unstyled.
  - [ ] No mixing inside a block.
  - [ ] Stored values kept.
  - [ ] No line about it.
  - [ ] Nothing asked.
- **Test plan:** unit (design styling one block kind), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no block styling contract exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12602 A design that asks for a setting the app cannot give

- **Parent / sub-features:** child of MKT-12600, children MKT-12602.1 (the setting), MKT-12602.2 (the page), MKT-12602.3 (limits)
- **What it does:** Keeps a design from taking a setting the app does not offer it.
- **Rules and edge cases:**
  - 1. A design that asks for a setting outside the app's own contract keeps the app's own value and the app never passes the setting.
  - 2. The design's page shows no field for that setting, on the rule in MKT-11900.
  - 3. The app never shows a line about a setting it could not give.
  - 4. The app never blocks the install for the setting.
  - 5. The app never asks the user to choose a value for it.
  - 6. The app never keeps the request for a later version.
  - 7. The app never counts designs asking for a setting outside the contract.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the design's page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12600.
- **Acceptance:**
  - [ ] App's own value used.
  - [ ] No field shown.
  - [ ] No line about it.
  - [ ] Install not blocked.
  - [ ] Nothing asked.
- **Test plan:** unit (design asking for an outside setting).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings shape exists in `packages/core/src/plugin.ts` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12603 A design a page cannot use at all

- **Parent / sub-features:** child of MKT-12600, children MKT-12603.1 (the design), MKT-12603.2 (the pages), MKT-12603.3 (limits)
- **What it does:** Keeps a design that fits no page of the user's installed and idle rather than broken.
- **Rules and edge cases:**
  - 1. A design that fits no page the user has stays installed and the app never removes it.
  - 2. The installed list shows it like any other and the app never marks it as unusable.
  - 3. The app never shows a line asking the user to make a page for it.
  - 4. The app never hides it from the installed list.
  - 5. A user who makes a page that fits it uses it, on the rule in MKT-4000.
  - 6. The app never counts pages a design fits.
  - 7. The app never suggests a page for a design.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12600.
- **Acceptance:**
  - [ ] Stays installed.
  - [ ] Not marked unusable.
  - [ ] Nothing asked.
  - [ ] Never hidden.
  - [ ] No counts.
- **Test plan:** unit (design with no matching page).
- **Sources:** our design.
- **Baseline:** `[ ]` no design to page fit rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12604 What an unusable design never does

- **Parent / sub-features:** child of MKT-12600, children MKT-12604.1 (no blame), MKT-12604.2 (no report), MKT-12604.3 (limits)
- **What it does:** Keeps a design that does not fit from turning into a message about the publisher.
- **Rules and edge cases:**
  - 1. The app never tells a user that a design is broken.
  - 2. The app never blames a publisher for a block the app does not carry.
  - 3. The app never reports a design to anyone.
  - 4. The app never asks the user to send details about a design.
  - 5. The app never marks a listing as broken for other readers, on the rule in MKT-11603.
  - 6. The app never counts designs that fit nothing.
  - 7. The help states in one sentence that a design may style only part of a page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-12600.
- **Acceptance:**
  - [ ] No blame.
  - [ ] Nothing reported.
  - [ ] No details asked.
  - [ ] Listing unchanged.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the report path.
- **Sources:** our design.
- **Baseline:** `[ ]` no design report path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
