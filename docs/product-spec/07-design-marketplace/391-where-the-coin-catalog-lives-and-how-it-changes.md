# 07.391 Design marketplace: where the coin catalog lives and how it changes

**Status:** reachable - `packages/core/src/world/catalog.ts` exists and the import graph reaches it; `packages/db/tests/world-ledger-integrity.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The catalog is `DEFAULT_MARKET_CATALOG` in `packages/core/src/world/catalog.ts`, checked by `marketItemSchema` in `packages/core/src/world/types.ts`, copied into the `market_items` table by migrations 016 and 017 under `packages/db/src/migrations/`, and read by `getMarketCatalog` in `packages/db/src/repos/world.ts`. The purchase is MKT-38700, and the world page that shows it is MKT-38900.

### MKT-39100 A price change that never reaches an existing install

- **Parent / sub-features:** child of MKT-38700, children MKT-39100.1 (the seed), MKT-39100.2 (the change), MKT-39100.3 (limits)
- **What it does:** Records that migrations 016 and 017 copy the catalog with `INSERT OR IGNORE`, so an edit to a name, price or rarity in the code reaches only new installs, and sets how a change is carried.
- **Rules and edge cases:**
  - 1. A change to an existing item's price, name, description or rarity is carried by a new numbered migration that updates the row.
  - 2. A new item is carried by a migration that inserts it, as migration 017 did for companions and decor.
  - 3. The app never edits an earlier migration to change a catalog row, since installs have already run it.
  - 4. A price change never changes what a reader already paid, since the ledger row holds its own amount.
  - 5. A change that lowers a price does not refund anyone, and the spec says so in plain words.
  - 6. The code catalog and the table are compared by a test that lists ids present in one and not the other.
  - 7. The test also lists rows whose price, category or rarity differ.
- **Data:** the `market_items` rows.
- **API and events:** none.
- **UI:** none; this is a data rule.
- **Repo placement:** `packages/db/src/migrations/` and `packages/core/src/world/catalog.ts`.
- **Dependencies:** MKT-38700.
- **Acceptance:**
  - [ ] Changes by new migration.
  - [ ] Earlier migrations untouched.
  - [ ] Past payments kept.
  - [ ] No refund said plainly.
  - [ ] Code and table compared.
- **Test plan:** migration test (change a price in a copy and run the new migration), unit (diff the catalog against the table after all migrations).
- **Sources:** `packages/db/src/migrations/016-forest-world-economy.ts`, `packages/db/src/migrations/017-companion-decor.ts`.
- **Baseline:** `[x]` both migrations run `INSERT OR IGNORE INTO "market_items"` for each catalog item, and migration 017 adds `equipped_companion` to `user_avatars`; `[ ]` no later migration or test compares the table with the code at commit 37105ab.
- **Arabic and RTL:** Item names and descriptions are in English in the catalog, and a translation is a separate rule.

### MKT-39101 A catalog table that is not empty but not whole

- **Parent / sub-features:** child of MKT-39100, children MKT-39101.1 (the read), MKT-39101.2 (the gap), MKT-39101.3 (limits)
- **What it does:** Records that `getMarketCatalog` returns the code catalog only when the table has no rows at all, and sets what a table with some rows shows.
- **Rules and edge cases:**
  - 1. A table that lacks an item the code lists still shows that item, read from the code, marked as coming from the code.
  - 2. A table row wins over the code row for the same id.
  - 3. The app never hides an item because one other item was removed from the table.
  - 4. The merged list is ordered by category and then price, the same on every read.
  - 5. A purchase of an item that exists only in the code is allowed and writes the row first.
  - 6. The merge is made once per request and not once per item.
  - 7. A test deletes one row and finds the item still listed.
- **Data:** the table and the code catalog.
- **API and events:** `GET /api/world/market`.
- **UI:** the market list.
- **Repo placement:** `packages/db/src/repos/world.ts` for `getMarketCatalog`.
- **Dependencies:** MKT-39100.
- **Acceptance:**
  - [ ] Missing item still shown.
  - [ ] Row wins over code.
  - [ ] No hiding.
  - [ ] Stable order.
  - [ ] Purchase writes the row.
- **Test plan:** unit (delete a row, read the catalog), manual script (empty the table and read it).
- **Sources:** `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` the function returns `DEFAULT_MARKET_CATALOG.map(...)` when `rows.length === 0`; `[ ]` with any row present it returns the rows alone, in the order the table gives, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39102 A catalog row that changes on another device

- **Parent / sub-features:** child of MKT-39100, children MKT-39102.1 (the sync), MKT-39102.2 (the price), MKT-39102.3 (limits)
- **What it does:** Records that `market_items` has a sync key of `id:` plus the item id, and sets what a changed row from another device may do.
- **Rules and edge cases:**
  - 1. A row that arrives from another device is checked against the item schema before it is kept.
  - 2. A price that is negative or not whole is refused and the local row stays.
  - 3. A category outside the known list is kept but not shown for purchase, on the rule in MKT-38700.
  - 4. The app never lets a synced row make an item cost less than its current price without the same row in the code catalog.
  - 5. The spec leaves open whether the catalog should sync at all, since the code carries it, and records it as the owner's decision.
  - 6. A reader's purchases sync through the ledger, and the ledger's signatures are checked there.
  - 7. A test brings in a row with a negative price and finds it refused.
- **Data:** the synced rows and their keys.
- **API and events:** the sync exchange.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts` and `packages/db/src/repos/world.ts`.
- **Dependencies:** MKT-39100.
- **Acceptance:**
  - [ ] Schema checked.
  - [ ] Bad price refused.
  - [ ] Unknown category not sold.
  - [ ] No silent price drop.
  - [ ] Owner decision recorded.
- **Test plan:** unit (a synced row with a price of minus ten), manual script (change a price on one copy and sync).
- **Sources:** `packages/db/src/sync.ts`.
- **Baseline:** `[x]` `sync.ts` returns `id:${str(row['id'])}` as the natural key for `market_items`; `[ ]` I did not read the merge step, so whether an incoming row is validated is unverified, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39103 A schema that only the tests use

- **Parent / sub-features:** child of MKT-39100, children MKT-39103.1 (the schema), MKT-39103.2 (the rows), MKT-39103.3 (limits)
- **What it does:** Records that `marketItemSchema` checks the code catalog in a test and is not applied to table rows or purchases, and sets where it is applied.
- **Rules and edge cases:**
  - 1. The schema is applied to each row `getMarketCatalog` returns, and a row that fails is left out with a log line.
  - 2. The schema says a price is a whole number of zero or more, and a purchase of a zero price item is refused by MKT-38703.
  - 3. The category and rarity lists in the schema are the ones the page and the purchase read.
  - 4. The app never lets a row with an unknown rarity reach a card, on the rule in MKT-38904.
  - 5. The existing test of the code catalog stays, and it also checks that every id begins with its category's prefix.
  - 6. The test that decor and companions are priced above zero and not default stays.
  - 7. A test adds a row that fails the schema and finds it left out.
- **Data:** none stored.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/world/types.ts` and `packages/db/src/repos/world.ts`.
- **Dependencies:** MKT-39100.
- **Acceptance:**
  - [ ] Applied to rows.
  - [ ] Failing row left out.
  - [ ] One list of categories.
  - [ ] Prefix test.
  - [ ] Existing tests kept.
- **Test plan:** unit (a bad row in the table), existing test in `packages/core/tests/world.test.ts`.
- **Sources:** `packages/core/src/world/types.ts`, `packages/core/tests/world.test.ts`.
- **Baseline:** `[x]` the test parses each `DEFAULT_MARKET_CATALOG` item with `marketItemSchema` and checks decor and companion prices and the default flag; `[ ]` a search of `packages` and `apps` found `marketItemSchema` only in `types.ts` and that test file, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39104 Limits of the catalog store

- **Parent / sub-features:** child of MKT-39100, children MKT-39104.1 (the limits), MKT-39104.2 (the reader), MKT-39104.3 (checks)
- **What it does:** Holds the limits for the catalog store, and the seed's own risks.
- **Rules and edge cases:**
  - 1. The seed builds its SQL as a string, doubling single quotes in the name, description and preview text, and does not do so for the id, the category or the rarity.
  - 2. The seed's ids, categories and rarities are fixed words in the code, and a test checks none holds a quote mark.
  - 3. A new seed uses bound values and not a string, when the migration tool allows it.
  - 4. The catalog has no more than a few dozen items, and a screen that lists all needs no paging yet.
  - 5. A reader never sees an item whose description is empty.
  - 6. The catalog is the same on every device the reader uses, after sync.
  - 7. A reader who reports a missing item finds its id in the code and in the table.
- **Data:** the `market_items` rows.
- **API and events:** none.
- **UI:** none; this is a data rule.
- **Repo placement:** `packages/db/src/migrations/` and `packages/core/src/world/catalog.ts`.
- **Dependencies:** MKT-39100.
- **Acceptance:**
  - [ ] Quoting rule stated.
  - [ ] No quote in fixed words.
  - [ ] Bound values for new seeds.
  - [ ] No paging needed yet.
  - [ ] Same on all devices.
- **Test plan:** unit (scan the catalog ids for quote marks), manual script (read the table after a fresh install).
- **Sources:** `packages/db/src/migrations/016-forest-world-economy.ts`, `packages/db/src/migrations/017-companion-decor.ts`.
- **Baseline:** `[x]` both seeds call `.replace(/'/g, "''")` on `description` and `name` and on the preview JSON, and put `item.id`, `item.category` and `item.rarity` into the string as they are, at commit 37105ab.
- **Arabic and RTL:** Direction independent.
