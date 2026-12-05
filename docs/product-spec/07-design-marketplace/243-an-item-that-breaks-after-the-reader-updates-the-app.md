# 07.243 Design marketplace: an item that breaks after the reader updates the app

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What an installed item contains is MKT-3000, an item's own version is MKT-6400, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24300 An item that breaks after the reader updates the app

- **Parent / sub-features:** child of MKT-3000, children MKT-24300.1 (the break), MKT-24300.2 (the reader), MKT-24300.3 (limits)
- **What it does:** Tells a reader when an item they installed no longer works after an app update, and never leaves the page wearing a broken item without a word.
- **Rules and edge cases:**
  - 1. An item that no longer loads after an update shows as broken on the reader's own list, on the rule in MKT-3000.
  - 2. The app never hides a broken item from the reader's own list, on the rule in MKT-14400.
  - 3. A broken item never stops the rest of the page from working, on the rule in MKT-24304.
  - 4. The app never tells the reader the item is gone when it is only broken, on the rule in MKT-24302.
  - 5. A reader who opens a broken item sees which version of the app it last worked on, on the rule in MKT-6400.
  - 6. The app never turns a broken item back on by itself, on the rule in MKT-24301.
  - 7. A broken item stays on the reader's own list until they remove it, on the rule in MKT-14400.
- **Data:** the item's own record and the reader's own install.
- **API and events:** none.
- **UI:** the reader's list; states: broken.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-3000.
- **Acceptance:**
  - [ ] Shown as broken.
  - [ ] Still listed.
  - [ ] Page keeps working.
  - [ ] Not called gone.
  - [ ] Stays until removed.
- **Test plan:** unit (broken state), manual script (update the app with an old item installed).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's own record at commit 37105ab and no rule covers an item that breaks.
- **Arabic and RTL:** Direction independent.

### MKT-24301 A publisher who fixes a broken item

- **Parent / sub-features:** child of MKT-24300, children MKT-24301.1 (the fix), MKT-24301.2 (the reader), MKT-24301.3 (limits)
- **What it does:** Puts a fixed item back to work for the readers who have it, and never makes them install it again.
- **Rules and edge cases:**
  - 1. A fixed item works again for a reader who has it, on the rule in MKT-24300.
  - 2. The app never asks a reader to install an item they already have, on the rule in MKT-3000.
  - 3. A reader whose item works again sees no line about the fix, on the rule in MKT-24304.
  - 4. The app never counts the fix as a new install in the item's own count, on the rule in MKT-13200.
  - 5. A fixed item keeps the reader's own settings, on the rule in MKT-3000.
  - 6. The app never applies a fix while the reader is mid session, on the rule in MKT-24303.
  - 7. A fix that arrives while the reader is away applies on their next visit, on the rule in MKT-24303.
- **Data:** the item's own record.
- **API and events:** none.
- **UI:** the reader's list; states: fixed.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24300.
- **Acceptance:**
  - [ ] Works again.
  - [ ] No reinstall.
  - [ ] No line.
  - [ ] Not counted.
  - [ ] Settings kept.
- **Test plan:** unit (fix applied), manual script (fix a broken item and read the list).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who fixes a broken item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24302 A broken item the publisher never fixes

- **Parent / sub-features:** child of MKT-24300, children MKT-24302.1 (the silence), MKT-24302.2 (the reader), MKT-24302.3 (limits)
- **What it does:** Lets a reader remove a broken item they cannot use, and never takes their own work with it.
- **Rules and edge cases:**
  - 1. A reader removes a broken item the same way they remove any item, on the rule in MKT-14400.
  - 2. The app never removes the reader's own content an item made, on the rule in MKT-3000.
  - 3. A removed broken item leaves the reader's own list at once, on the rule in MKT-14400.
  - 4. The app never tells the publisher which reader removed the item.
  - 5. A reader who removes a broken item keeps any purchase of it, on the rule in MKT-9300.
  - 6. The app never warns the reader that the item may come back.
  - 7. A removed item that the publisher later fixes shows again only if the reader installs it, on the rule in MKT-5700.
- **Data:** the item's own record and the reader's own install.
- **API and events:** none.
- **UI:** the reader's list; states: removed.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24300.
- **Acceptance:**
  - [ ] Removed as usual.
  - [ ] Content kept.
  - [ ] Gone at once.
  - [ ] Purchase kept.
  - [ ] No return on its own.
- **Test plan:** unit (removal of a broken item), manual script (remove a broken item and read the list).
- **Sources:** our design.
- **Baseline:** no rule covers a broken item the publisher never fixes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24303 A break that lands mid session

- **Parent / sub-features:** child of MKT-24300, children MKT-24303.1 (the moment), MKT-24303.2 (the reader), MKT-24303.3 (limits)
- **What it does:** Keeps a break from landing while a reader is working, and never throws away what they were doing.
- **Rules and edge cases:**
  - 1. An app update waits while a reader has an item in use, on the rule in MKT-24301.
  - 2. The app never throws away unsaved work to apply an update, on the rule in MKT-4300.
  - 3. A reader who is working sees the update offered and never forced, on the rule in MKT-24300.
  - 4. The app never restarts the reader's page on its own.
  - 5. A break that lands after the reader saved keeps their work, on the rule in MKT-4300.
  - 6. The app never counts a deferred update as a failure, on the rule in MKT-24300.
  - 7. A reader who declines an update keeps working on the app they have, on the rule in MKT-24301.
- **Data:** the item's own record.
- **API and events:** none.
- **UI:** the reader's list; states: update waiting.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24300.
- **Acceptance:**
  - [ ] Update waits.
  - [ ] Work kept.
  - [ ] Offered, not forced.
  - [ ] No restart.
  - [ ] Decline keeps working.
- **Test plan:** unit (deferred update), manual script (update the app while an item is in use).
- **Sources:** our design.
- **Baseline:** no rule covers a break that lands mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24304 What a broken item never changes

- **Parent / sub-features:** child of MKT-24300, children MKT-24304.1 (the limits), MKT-24304.2 (the reader), MKT-24304.3 (limits)
- **What it does:** Keeps a broken item a fact about one item on one reader's list, and never a change to the page, the purchase, or the publisher's own record.
- **Rules and edge cases:**
  - 1. A broken item never changes the page's own blocks, on the rule in DSG-9200.
  - 2. A broken item never changes the reader's own purchase, on the rule in MKT-9300.
  - 3. A broken item never changes the publisher's own record or their mark, on the rule in MKT-24100.
  - 4. A broken item never changes another reader's own list, on the rule in MKT-24300.
  - 5. A broken item never changes an item's own count of installs, on the rule in MKT-13200.
  - 6. A broken item never changes what a search finds, on the rule in MKT-19900.
  - 7. A broken item never changes the app's own settings, on the rule in MKT-24303.
- **Data:** none.
- **API and events:** none.
- **UI:** the reader's list; states: any break.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24300.
- **Acceptance:**
  - [ ] Page untouched.
  - [ ] Purchase untouched.
  - [ ] Mark untouched.
  - [ ] Other lists untouched.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the item), manual script (break an item and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a broken item never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
