# 07.389 Design marketplace: buying and equipping on the world page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The cards and handlers are in `apps/web/app/world/page.tsx` (`handlePurchase`, `handleEquipItem`, `isItemUnlocked`, `isItemEquipped`). The charge is MKT-38700 and the preview window is MKT-38800.

### MKT-38900 An Equip button that does nothing

- **Parent / sub-features:** child of MKT-38802, children MKT-38900.1 (the card), MKT-38900.2 (the window), MKT-38900.3 (limits)
- **What it does:** Records that the card shows Owned for a tree, decor or timer theme while the preview window shows Equip for any owned item, and sets one rule for both.
- **Rules and edge cases:**
  - 1. A tree, decor or timer theme that is owned shows Owned on the card and in the window, as the card does now.
  - 2. The window never shows Equip for a category `handleEquipItem` does not handle.
  - 3. The category list that decides Equip is held once and read by the card and the window.
  - 4. A reader who presses Equip always sees the avatar change or a plain message that it could not.
  - 5. Trees are chosen through the world settings and not through this button, and the window says so in one line.
  - 6. A decor item that is owned is placed by the world view, and the window says so in one line.
  - 7. A test renders the window for a tree and finds no Equip button.
- **Data:** the item's category and the avatar's unlocked lists.
- **API and events:** none.
- **UI:** the card and the preview window; states: owned, equipped.
- **Repo placement:** `apps/web/app/world/page.tsx` and `apps/web/src/ui/ItemPreviewModal.tsx`.
- **Dependencies:** MKT-38802.
- **Acceptance:**
  - [ ] Same label in both places.
  - [ ] No dead Equip.
  - [ ] One category list.
  - [ ] Result always shown.
  - [ ] Where to use it said.
- **Test plan:** component test (window for a tree, a decor item and a character), manual script (open an owned tree from the card and the window).
- **Sources:** `apps/web/app/world/page.tsx`, `apps/web/src/ui/ItemPreviewModal.tsx`.
- **Baseline:** `[x]` the card hides Equip for `tree`, `decor` and `timer_theme`; `[ ]` the window shows Equip whenever `isUnlocked` is true and `handleEquipItem` returns with no action for those three categories, at commit 37105ab.
- **Arabic and RTL:** The one-line notes are translated.

### MKT-38901 An equip that fails with no message

- **Parent / sub-features:** child of MKT-38900, children MKT-38901.1 (the failure), MKT-38901.2 (the reader), MKT-38901.3 (limits)
- **What it does:** Records that a failed purchase shows a toast while a failed equip only writes to the console, and sets one rule for both.
- **Rules and edge cases:**
  - 1. A failed equip of a character, companion or accessory shows a toast with the item name and a plain reason.
  - 2. The toast uses the same words and tone as the Purchase failed toast.
  - 3. The avatar on screen is never changed before the server answers ok.
  - 4. A failed equip leaves the old item shown as equipped.
  - 5. The server's message is shown only when it is plain, and a raw error line becomes Try again in a moment.
  - 6. A successful purchase shows a short confirmation with the new balance.
  - 7. Equip is off for the item while its request is in flight.
- **Data:** none stored.
- **API and events:** `POST /api/world/avatar` and `POST /api/world/market`.
- **UI:** the card and the window; states: failed, bought.
- **Repo placement:** `apps/web/app/world/page.tsx` for the three equip handlers and `handlePurchase`.
- **Dependencies:** MKT-38900.
- **Acceptance:**
  - [ ] Failure shown.
  - [ ] Same words as purchase.
  - [ ] No early change.
  - [ ] Old item stays.
  - [ ] Purchase confirmed.
- **Test plan:** component test (mock a failing equip), manual script (stop the server and press Equip).
- **Sources:** `apps/web/app/world/page.tsx`.
- **Baseline:** `[x]` `handlePurchase` calls `toast` with `Purchase failed` and tone `danger`; `[ ]` the three equip handlers call only `console.error`, and `handlePurchase` shows nothing on success, at commit 37105ab.
- **Arabic and RTL:** The toast words are translated.

### MKT-38902 A screen that spreads old state over new

- **Parent / sub-features:** child of MKT-38900, children MKT-38902.1 (the state), MKT-38902.2 (two actions), MKT-38902.3 (limits)
- **What it does:** Records that each handler writes `{ ...worldState, avatar, balance }` from the state it captured when the handler began, and sets the rule that a late answer does not undo a newer one.
- **Rules and edge cases:**
  - 1. Two fast actions, such as a buy and an equip, leave the screen with both results.
  - 2. The state update merges into the latest state, not into the one the handler captured.
  - 3. The server's avatar in each answer is the whole avatar, so the last answer to arrive is the newest by the server's own order.
  - 4. The balance shown always comes from the latest purchase answer.
  - 5. A reload shows the same state as the screen did before it.
  - 6. The app never shows a balance that the ledger does not hold.
  - 7. A test starts a buy and an equip together and finds both applied.
- **Data:** the world state held on the page.
- **API and events:** both calls above.
- **UI:** the world page; states: two requests in flight.
- **Repo placement:** `apps/web/app/world/page.tsx` for the handlers.
- **Dependencies:** MKT-38900.
- **Acceptance:**
  - [ ] Both results kept.
  - [ ] Merge into latest.
  - [ ] Server avatar trusted.
  - [ ] Balance from the ledger.
  - [ ] Reload agrees.
- **Test plan:** component test (resolve two mocked calls in the reverse order), manual script (press Buy and Equip on two cards at once).
- **Sources:** `apps/web/app/world/page.tsx`.
- **Baseline:** `[ ]` each handler tests `res.ok && worldState` and calls `setWorldState({ ...worldState, ... })` with the value captured at call time, not a functional update, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38903 Which slot an accessory goes to

- **Parent / sub-features:** child of MKT-38900, children MKT-38903.1 (the slot), MKT-38903.2 (the catalog), MKT-38903.3 (limits)
- **What it does:** Records that the slot is taken from the item id, `head_` for the head and any other id for the hand, and sets that the slot is a catalog field.
- **Rules and edge cases:**
  - 1. An accessory has a slot field in the catalog with the values head and hand.
  - 2. The page reads the slot field and never the id prefix.
  - 3. A new accessory with an id that does not start with `head_` or `hand_` still goes to its declared slot.
  - 4. An accessory with no slot is refused when it is added to the catalog.
  - 5. Equipping a second item in a slot replaces the first and the first shows Equip again.
  - 6. The catalog today has four head items and four hand items by prefix, and a test counts them.
  - 7. A reader who removes an accessory sees the slot empty.
- **Data:** the item's slot and the avatar's two slot ids.
- **API and events:** `POST /api/world/avatar` with `equippedHead` or `equippedHand`.
- **UI:** the card; states: equipped in a slot.
- **Repo placement:** `packages/core/src/world/catalog.ts` and `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-38900.
- **Acceptance:**
  - [ ] Slot is a field.
  - [ ] Prefix not read.
  - [ ] Declared slot used.
  - [ ] No slot refused.
  - [ ] Replace works.
- **Test plan:** unit (walk the accessory rows), manual script (equip two head items in turn).
- **Sources:** `apps/web/app/world/page.tsx`, `packages/core/src/world/catalog.ts`.
- **Baseline:** `[ ]` `handleEquipItem` runs `item.id.startsWith('head_') ? 'head' : 'hand'`, and the catalog ids `head_straw_hat`, `head_glasses`, `head_mage_hood`, `head_crown`, `hand_quill`, `hand_book`, `hand_lantern` and `hand_staff` happen to follow it, at commit 37105ab.
- **Arabic and RTL:** The slot words are translated.

### MKT-38904 Limits of buying and equipping

- **Parent / sub-features:** child of MKT-38900, children MKT-38904.1 (the limits), MKT-38904.2 (the reader), MKT-38904.3 (checks)
- **What it does:** Holds the limits for the cards, and the rarity classes they look up.
- **Rules and edge cases:**
  - 1. A card for an unknown rarity uses the common styles, since `RARITY_CARD[item.rarity]` has no fallback on the card today.
  - 2. The card list filters by category and an empty category shows the empty line, as it does now.
  - 3. A default item counts as unlocked, so a default timer theme shows Owned.
  - 4. Buy is off while the balance is below the price, and the price shortfall is shown, on the rule in MKT-38702.
  - 5. A reader's purchase never changes the catalog.
  - 6. The balance count-up on load stops at once for a reader who prefers reduced motion.
  - 7. A reader who reports a wrong card finds the item id on the card's label.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the world page marketplace.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-38900.
- **Acceptance:**
  - [ ] Unknown rarity styled.
  - [ ] Empty line kept.
  - [ ] Defaults owned.
  - [ ] Buy off when short.
  - [ ] Catalog untouched.
- **Test plan:** component test (a card with rarity `mythic`), manual script (filter to an empty category).
- **Sources:** `apps/web/app/world/page.tsx`.
- **Baseline:** `[x]` the empty category shows `Nothing in this aisle` and `isItemUnlocked` returns true for `item.isDefault`; `[ ]` the card class is built from `RARITY_CARD[item.rarity]` with no `??` fallback at commit 37105ab.
- **Arabic and RTL:** The empty line is translated.
