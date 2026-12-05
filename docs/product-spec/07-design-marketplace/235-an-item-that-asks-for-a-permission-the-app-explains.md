# 07.235 Design marketplace: an item that asks for a permission the app explains

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Installing an item into a page is MKT-9300, an item's own licence line is MKT-9100, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-23500 An item that asks for a permission the app explains

- **Parent / sub-features:** child of MKT-9300, children MKT-23500.1 (the permission), MKT-23500.2 (the reader), MKT-23500.3 (limits)
- **What it does:** Shows a reader what an item will be able to reach before they install it, in words they can read.
- **Rules and edge cases:**
  - 1. A permission shows before the install control and the app never shows it after the install only, on the rule in MKT-9300.
  - 2. The app never words a permission as something the reader has to accept to browse.
  - 3. A reader sees each permission in plain words and the app never shows only the code's own name, on the rule in MKT-23504.
  - 4. The app never grants a permission the item did not ask for.
  - 5. A reader who installs sees the same permissions they read, on the rule in MKT-9100.
  - 6. The app never counts a permission as a licence term, on the rule in MKT-9100.
  - 7. An item that asks for nothing says so plainly, on the rule in MKT-23503.
- **Data:** the item's own permissions.
- **API and events:** none.
- **UI:** the listing; states: permissions listed.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own permissions.
- **Dependencies:** MKT-9300.
- **Acceptance:**
  - [ ] Before the install control.
  - [ ] Plain words.
  - [ ] Only what is asked.
  - [ ] Same after installing.
  - [ ] None stated plainly.
- **Test plan:** unit (permission list), manual script (open a listing whose item asks for one).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's own surface at commit 37105ab and no rule covers a permission.
- **Arabic and RTL:** The words follow the page's own direction.

### MKT-23501 A permission the reader refuses

- **Parent / sub-features:** child of MKT-23500, children MKT-23501.1 (the refusal), MKT-23501.2 (the reader), MKT-23501.3 (limits)
- **What it does:** Keeps an item from installing when a reader refuses a permission it needs, and never installs it in a state that would fail later.
- **Rules and edge cases:**
  - 1. An item that needs a permission the reader refused is not installed, on the rule in MKT-23500.
  - 2. The app never installs the item with the permission quietly off.
  - 3. A reader sees which permission stopped it, in the same plain words.
  - 4. The app never tells the publisher which reader refused, on the rule in MKT-23504.
  - 5. A reader who changes their mind installs the item with every permission it needs.
  - 6. The app never keeps a refusal for another item.
  - 7. An item that only prefers a permission installs without it, on the rule in MKT-23503.
- **Data:** the item's own permissions and the reader's own answer.
- **API and events:** none.
- **UI:** the listing; states: refused.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own permissions.
- **Dependencies:** MKT-23500.
- **Acceptance:**
  - [ ] Not installed.
  - [ ] Nothing quietly off.
  - [ ] Permission named.
  - [ ] Publisher not told.
  - [ ] Mind changed works.
- **Test plan:** unit (refusal blocks install), manual script (refuse a needed permission).
- **Sources:** our design.
- **Baseline:** no rule covers a permission the reader refuses at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23502 A permission the item asks for again

- **Parent / sub-features:** child of MKT-23500, children MKT-23502.1 (the ask), MKT-23502.2 (the reader), MKT-23502.3 (limits)
- **What it does:** Asks a reader again when a new version needs a permission it did not need before, and never grants it on the old answer.
- **Rules and edge cases:**
  - 1. A new version that needs a new permission asks the reader before it updates, on the rule in MKT-23500.
  - 2. The app never grants a new permission on an answer the reader gave for the old version.
  - 3. A reader who refuses keeps the version they have, on the rule in MKT-11000.
  - 4. The app never updates the item and leaves the new permission off.
  - 5. A reader who accepts gets the new version with the permission.
  - 6. The app never asks again for a permission the reader already gave.
  - 7. The app never shows the ask on a page the item is installed into, on the rule in MKT-9300.
- **Data:** the item's own permissions and the reader's own answers.
- **API and events:** none.
- **UI:** the listing; states: new permission asked.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own permissions.
- **Dependencies:** MKT-23500.
- **Acceptance:**
  - [ ] Asked before the update.
  - [ ] Nothing granted on an old answer.
  - [ ] Old version kept on refusal.
  - [ ] No half update.
  - [ ] No repeat ask.
- **Test plan:** unit (new permission), manual script (update an item that added a permission).
- **Sources:** our design.
- **Baseline:** no rule covers a permission asked again at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23503 A permission an item no longer needs

- **Parent / sub-features:** child of MKT-23500, children MKT-23503.1 (the drop), MKT-23503.2 (the reader), MKT-23503.3 (limits)
- **What it does:** Takes away a permission an item stops asking for, and never keeps it because it was given once.
- **Rules and edge cases:**
  - 1. A version that stops asking for a permission leaves the item without it, on the rule in MKT-23500.
  - 2. The app never keeps a permission the item no longer asks for.
  - 3. A reader is not asked anything when a permission goes away.
  - 4. The app never shows a dropped permission on the listing, on the rule in MKT-23504.
  - 5. A reader who looks at the item's own permissions sees the current ones, on the rule in MKT-23500.
  - 6. The app never drops a permission the item still asks for, on the rule in MKT-23502.
  - 7. An item that stops asking for everything shows none, on the rule in MKT-23500.
- **Data:** the item's own permissions.
- **API and events:** none.
- **UI:** the listing; states: permission dropped.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own permissions.
- **Dependencies:** MKT-23500.
- **Acceptance:**
  - [ ] Dropped with the version.
  - [ ] Nothing kept.
  - [ ] No question.
  - [ ] Not shown.
  - [ ] Current ones shown.
- **Test plan:** unit (permission removed), manual script (update an item that dropped a permission).
- **Sources:** our design.
- **Baseline:** no rule covers a permission an item no longer needs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23504 What a permission never changes

- **Parent / sub-features:** child of MKT-23500, children MKT-23504.1 (the limits), MKT-23504.2 (the reader), MKT-23504.3 (limits)
- **What it does:** Keeps a permission a limit on what an item may reach, and never a change to the item, the price, or a reader's own page.
- **Rules and edge cases:**
  - 1. A permission never changes the item's own price or version, on the rule in MKT-11000.
  - 2. A permission never changes the licence line, on the rule in MKT-9100.
  - 3. A permission never changes the blocks on a page the item is installed into, on the rule in MKT-9300.
  - 4. A permission never changes the item's own reviews or rating, on the rule in MKT-17600.
  - 5. A permission never reaches another reader, on the rule in MKT-23500.
  - 6. A permission never appears in the item's own figure, on the rule in MKT-17600.
  - 7. A permission never changes what a search result shows, on the rule in MKT-19900.
- **Data:** the item's own permissions.
- **API and events:** none.
- **UI:** the listing; states: any permission.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own permissions.
- **Dependencies:** MKT-23500.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Licence untouched.
  - [ ] Page blocks untouched.
  - [ ] Nothing shared.
  - [ ] Search unchanged.
- **Test plan:** unit (permission has no other effect), manual script (install an item with a permission and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a permission never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
