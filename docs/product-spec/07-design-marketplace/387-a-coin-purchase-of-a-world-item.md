# 07.387 Design marketplace: a coin purchase of a world item

**Status:** reachable - `apps/web/src/server/handlers/world/market/route.ts` exists and the import graph reaches it; `apps/web/tests/world-market-route-errors.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The coin market sells avatar items for study coins, through `purchaseMarketItem` in `packages/db/src/repos/world.ts` and `apps/web/src/server/handlers/world/market/route.ts`. A reader's receipt is MKT-34500, and the ledger balance check is `recordCoinTransactionInTx`.

### MKT-38700 A purchase in a category that unlocks nothing

- **Parent / sub-features:** child of MKT-34500, children MKT-38700.1 (the category), MKT-38700.2 (the reader), MKT-38700.3 (limits)
- **What it does:** Records that `purchaseMarketItem` charges the coins before it picks which unlocked list to extend, and sets the rule that a category with no list is refused before any charge.
- **Rules and edge cases:**
  - 1. An item whose category is not character, tree, accessory, companion or decor is refused before the ledger is touched.
  - 2. The app never writes a `market_purchase` row for an item that unlocks nothing.
  - 3. A reader who meets the refusal sees the item name and that it cannot be bought yet.
  - 4. The app never refunds by writing a second row, since the first row should not exist.
  - 5. A catalog row with a new category is tested against the five known ones when it is added.
  - 6. The list of known categories lives in one place that both the check and the unlock step read.
  - 7. A reader's balance after a refused purchase equals the balance before it.
- **Data:** the item's category and the ledger row.
- **API and events:** `POST /api/world/market`; the error body carries the item name.
- **UI:** the market card; states: cannot be bought.
- **Repo placement:** `packages/db/src/repos/world.ts` for `purchaseMarketItem`.
- **Dependencies:** MKT-34500.
- **Acceptance:**
  - [ ] Refused before charge.
  - [ ] No ledger row.
  - [ ] Name shown.
  - [ ] No refund row needed.
  - [ ] One category list.
- **Test plan:** unit (a catalog row with an unknown category, then read the balance), manual script (post that item id).
- **Sources:** `packages/db/src/repos/world.ts`.
- **Baseline:** `[ ]` the function calls `recordCoinTransaction` first and then falls through all three `if` branches for an unknown category, so coins would be spent and the avatar row rewritten unchanged; `timer_theme` is the only category refused up front at commit 37105ab.
- **Arabic and RTL:** The item name is shown in its own script.

### MKT-38701 Pressing buy twice on one item

- **Parent / sub-features:** child of MKT-38700, children MKT-38701.1 (the second press), MKT-38701.2 (the reader), MKT-38701.3 (limits)
- **What it does:** Records that the already-unlocked check reads the avatar before the transaction opens, and sets the rule that the check runs inside the same transaction as the charge.
- **Rules and edge cases:**
  - 1. The check for an owned item runs after the write lock is taken, not before.
  - 2. Two presses in two tabs charge once and the second gets the already-unlocked message.
  - 3. The app never charges for an item the reader owns, whatever the order of the calls.
  - 4. The message names the item and says it is already unlocked.
  - 5. A reader who sees the message has their balance unchanged.
  - 6. The buy button turns off while a purchase is in flight.
  - 7. The unlocked arrays never hold one id twice.
- **Data:** the avatar's three unlocked arrays.
- **API and events:** `POST /api/world/market`.
- **UI:** the market card; states: buying, owned.
- **Repo placement:** `packages/db/src/repos/world.ts` for `purchaseMarketItem` and `getUserAvatar`.
- **Dependencies:** MKT-38700.
- **Acceptance:**
  - [ ] Check inside the lock.
  - [ ] One charge for two presses.
  - [ ] Name in message.
  - [ ] Balance unchanged.
  - [ ] No repeated id.
- **Test plan:** unit (two calls in a row), manual script (two posts started together).
- **Sources:** `packages/db/src/repos/world.ts`, `packages/db/src/transaction.ts`.
- **Baseline:** `[ ]` `getUserAvatar(userId)` and the `includes` checks run before `withTransaction`, which uses `BEGIN IMMEDIATE`; the `includes` guards inside the unlock step stop a repeated id but not a repeated charge at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38702 Not enough coins

- **Parent / sub-features:** child of MKT-38700, children MKT-38702.1 (the shortfall), MKT-38702.2 (the reader), MKT-38702.3 (limits)
- **What it does:** Records that the ledger refuses a spend that would take the balance below zero with a message naming the balance and the price, and sets how the market shows it.
- **Rules and edge cases:**
  - 1. A reader short of coins sees how many they have and how many the item needs.
  - 2. The refusal rolls the whole purchase back, so no unlock is written.
  - 3. The app never lets a balance fall below zero by any route.
  - 4. The market shows the shortfall as a number, not as a raw error line.
  - 5. A reader who earns more coins and presses again succeeds with no stale state.
  - 6. The message text is parsed by no screen, since the numbers come from the data instead.
  - 7. The balance on the market page comes from `getCoinBalance` in the same response as the catalog.
- **Data:** the balance and the item's price.
- **API and events:** `POST /api/world/market` returns an error; `GET` returns `balance`.
- **UI:** the market card; states: short of coins.
- **Repo placement:** `packages/db/src/repos/world.ts` for `recordCoinTransactionInTx`.
- **Dependencies:** MKT-38700.
- **Acceptance:**
  - [ ] Both numbers shown.
  - [ ] Full rollback.
  - [ ] Never below zero.
  - [ ] No raw error line.
  - [ ] Works after earning.
- **Test plan:** unit (price above balance), manual script (spend down to one coin and buy).
- **Sources:** `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` the ledger throws `Insufficient study coins (balance: N, required: M)` when `newBalance < 0` at commit 37105ab; `[ ]` the route returns it through `withRoute` with no structured numbers, which is unverified here.
- **Arabic and RTL:** Numbers use the reader's digits.

### MKT-38703 A price that is zero or negative

- **Parent / sub-features:** child of MKT-38700, children MKT-38703.1 (the price), MKT-38703.2 (the catalog), MKT-38703.3 (limits)
- **What it does:** Records that the amount written is `-item.priceCoins` with no check on the price, and sets the rule that a price must be a whole number above zero.
- **Rules and edge cases:**
  - 1. A catalog row with a negative price is rejected when it is added, since a purchase would then add coins.
  - 2. A price of zero is refused for purchase, because free items are defaults and are not sold.
  - 3. The app never writes a positive `market_purchase` amount.
  - 4. A price that is not a whole number is rejected, since the ledger holds whole coins.
  - 5. The default catalog in `DEFAULT_MARKET_CATALOG` is tested against these rules.
  - 6. A reader never sees a card with a zero or negative price.
  - 7. An item flagged `isDefault` is never offered for purchase.
- **Data:** the item's price and default flag.
- **API and events:** none.
- **UI:** the market card.
- **Repo placement:** `packages/core/src/world/catalog.ts` and `packages/db/src/repos/world.ts`.
- **Dependencies:** MKT-38700.
- **Acceptance:**
  - [ ] Negative rejected.
  - [ ] Zero refused.
  - [ ] No positive purchase row.
  - [ ] Whole numbers only.
  - [ ] Defaults not sold.
- **Test plan:** unit (walk the default catalog), unit (a row priced at minus ten).
- **Sources:** `packages/db/src/repos/world.ts`, `packages/core/src/world/catalog.ts`.
- **Baseline:** `[ ]` `purchaseMarketItem` passes `-item.priceCoins` straight to `recordCoinTransaction`, and only the `timer_theme` category is blocked; the `isDefault` flag is read into the row but not used by the purchase at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38704 Limits of the coin purchase

- **Parent / sub-features:** child of MKT-38700, children MKT-38704.1 (the limits), MKT-38704.2 (the reader), MKT-38704.3 (checks)
- **What it does:** Holds the limits for coin purchases, and flags the one open question about nested transactions.
- **Rules and edge cases:**
  - 1. A purchase either charges and unlocks together or does neither.
  - 2. The app never sells an item to a user other than the one named by the route.
  - 3. Whether `recordCoinTransaction` can open its own transaction inside the one `purchaseMarketItem` holds is unverified, and a test settles it.
  - 4. If it cannot nest, the purchase calls `recordCoinTransactionInTx` with the open transaction instead.
  - 5. The route uses the user `default`, and a second user is out of scope for now.
  - 6. A reader's purchase list is the ledger rows with reason `market_purchase`.
  - 7. The app never edits a ledger row after it is written, since each signature depends on the one before.
- **Data:** the ledger and the avatar row.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/world.ts` and `packages/db/src/transaction.ts`.
- **Dependencies:** MKT-38700.
- **Acceptance:**
  - [ ] Charge and unlock together.
  - [ ] Named user only.
  - [ ] Nesting settled by a test.
  - [ ] In-transaction call if needed.
  - [ ] Ledger rows never edited.
- **Test plan:** unit (a purchase that fails at the avatar update, then read the balance), manual script (read the signature chain after two buys).
- **Sources:** `packages/db/src/repos/world.ts`, `packages/db/src/transaction.ts`.
- **Baseline:** `[ ]` `purchaseMarketItem` calls `recordCoinTransaction`, which calls `withTransaction` again inside the outer `withTransaction`, while `recordCoinTransactionInTx` exists for this case; the behavior was not run here and is unverified at commit 37105ab.
- **Arabic and RTL:** Direction independent.
