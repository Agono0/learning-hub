# 31.03 The coin ledger and its hash chain

**Status:** reachable - `packages/core/src/world/ledger.ts` exists and the import graph reaches it; `packages/core/tests/ledger-chain-acceptance.test.ts` imports it; not driven in a browser.

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/world/ledger.ts` (164 lines), the coin functions in `packages/db/src/repos/world.ts`, and `packages/db/src/migrations/016-forest-world-economy.ts`.

### ECO-301 Coins are a ledger, and the balance is the last row

- **Parent / sub-features:** area 31. Children ECO-302 (reasons), ECO-303 (the chain), ECO-306 (balance reads).
- **What it does:** AS-BUILT: Every coin movement is one append-only row carrying the amount, the balance after it, a reason, an optional reference and a signature. There is no balance column to update. PLN-244 in area 19 states that no reward has a price, a wallet or a balance that can be spent; the repository has all three. This entry records the shipped behaviour, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The balance is read by taking the newest row and returning its balance-after value; an empty ledger reads zero.
  - 2. Each row stores the balance it produced, so the history is self-describing.
  - 3. Rows are never updated or deleted by any product path.
  - 4. The amount is signed: earning is positive, a purchase is negative.
  - 5. Because the balance comes from the last row, a gap in the chain would show up as a wrong balance rather than a missing total.
  - 6. The table is one of five created for the world economy in migration 016.
- **Data:** the coin ledger table: id, user, amount, balance after, reason, reference, signature, created at.
- **API and events:** the ledger writer.
- **UI:** the coin balance in the world header.
- **Repo placement:** the ledger repository and the schema.
- **Dependencies:** ECO-306.
- **Acceptance:**
  - [ ] An empty ledger reports a balance of zero.
  - [ ] The balance equals the newest row's balance-after value.
  - [ ] No product path updates or deletes a ledger row.
- **Test plan:** repository tests on an empty ledger and after two writes.
- **Sources:** repo verified at bc8b076: the balance function and the migration.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** numerals render in the reader's convention.

### ECO-302 Five reasons, and two of them have no caller yet

- **Parent / sub-features:** ECO-301.
- **What it does:** AS-BUILT: The ledger's reason is a closed set of five: verified review, verified focus block, market purchase, daily study goal and welcome bonus. PLN-244 in area 19 states that no reward has a price, a wallet or a balance that can be spent; the repository has all three. This entry records the shipped behaviour, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The review and focus reasons are written by the two verification routes.
  - 2. The purchase reason is written by the market purchase with the item id as the reference.
  - 3. The daily study goal reason and the welcome bonus reason are declared in the schema, and this area found no handler writing either of them. They are an unused capacity, not a working feature.
  - 4. The five-minute rate-limit read filters on the verified-review reason only, so focus earnings do not count against it.
  - 5. The reason is part of the signature payload, so changing a row's reason breaks the chain.
  - 6. A new reason needs a schema change and a migration.
- **Data:** the reason column.
- **API and events:** the two verify routes and the purchase path.
- **UI:** the transaction list.
- **Repo placement:** the schema enum and the writers.
- **Dependencies:** ECO-402, ECO-505.
- **Acceptance:**
  - [ ] The reason set holds exactly five values.
  - [ ] A purchase row carries the purchase reason and the item id.
  - [ ] The rate-limit read counts review earnings only.
- **Test plan:** a schema test on the enum; a purchase test on the reason and reference.
- **Sources:** repo verified at bc8b076: the reason enum and the call sites. The unused goal and welcome reasons are stated as a gap.
- **Baseline:** `[~]` two reasons are declared but unwired.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-303 Each row signs the previous signature plus seven fields

- **Parent / sub-features:** ECO-301.
- **What it does:** AS-BUILT: A row's signature is a hash over the previous row's signature and the row's own user, amount, balance after, reason, reference and creation time, joined by a vertical bar. PLN-244 in area 19 states that no reward has a price, a wallet or a balance that can be spent; the repository has all three. This entry records the shipped behaviour, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The first row signs against a genesis value of sixty-four zeros.
  - 2. The previous signature is substituted with the genesis value when it is empty, so a missing predecessor cannot silently shorten the payload.
  - 3. A null reference is signed as an empty string.
  - 4. The hash is a portable SHA-256 written in TypeScript, with no dependency on a platform crypto module, so the same code runs in the web app and in a test.
  - 5. Amounts and balances are signed as decimal strings, so a numeric change of one digit changes the signature.
  - 6. The creation time is part of the payload, so re-dating a row breaks the chain.
- **Data:** the signature column.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the ledger module.
- **Dependencies:** ECO-305.
- **Acceptance:**
  - [ ] The first row signs against the genesis value.
  - [ ] A null reference signs as an empty string.
  - [ ] Changing any signed field changes the signature.
- **Test plan:** unit tests on the payload and one test per mutated field.
- **Sources:** repo verified at bc8b076: the signature function and the genesis constant.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-304 The verifier reports the first broken index and the expected hash

- **Parent / sub-features:** ECO-303.
- **What it does:** AS-BUILT: A chain check walks the rows in order, recomputes each signature and stops at the first mismatch, returning the index and a message with the expected and actual values. PLN-244 in area 19 states that no reward has a price, a wallet or a balance that can be spent; the repository has all three. This entry records the shipped behaviour, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The result is either valid or invalid with an index and a reason.
  - 2. The index is a zero-based position in the array passed in, not the database id, even though the field is named as an id. A caller reporting a break to a person must translate it.
  - 3. The check is a pure function over an array; it does not read the database itself.
  - 4. A truncated chain still verifies, because each row only binds to its predecessor. Deleting the newest rows is not detected by this function alone.
  - 5. Reordering two rows breaks the chain at the earlier of the two positions.
  - 6. An empty array verifies as valid.
- **Data:** none.
- **API and events:** none found calling the verifier in the product surface.
- **UI:** none.
- **Repo placement:** the ledger module.
- **Dependencies:** ECO-303.
- **Acceptance:**
  - [ ] A tampered amount returns invalid with an index.
  - [ ] A reordered pair returns invalid at the earlier index.
  - [ ] An empty array returns valid.
- **Test plan:** unit tests for tamper, reorder, truncation and empty.
- **Sources:** repo verified at bc8b076: the verifier.
- **Baseline:** `[~]` the verifier exists; this area found no scheduled or on-demand caller.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-305 The signature is integrity, not authorisation

- **Parent / sub-features:** ECO-304.
- **What it does:** AS-BUILT: The chain makes silent edits to stored rows detectable. It does not stop a writer from appending a valid row, and it does not authenticate a learner. PLN-244 in area 19 states that no reward has a price, a wallet or a balance that can be spent; the repository has all three. This entry records the shipped behaviour, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The hash is unkeyed: anyone who can compute the payload can compute a valid signature.
  - 2. Its value is that a database edit which skips the writer breaks the chain, so an auditor can tell an edited row from a written one.
  - 3. It says nothing about whether the earning event happened; that is the verification layer's job.
  - 4. It does not prevent a duplicate award for the same event, because the signature covers the reference but nothing enforces uniqueness.
  - 5. The chain is per learner, so a learner's rows form one sequence.
  - 6. The module's own comment states the intent as making coin minting and purchases tamper-evident.
- **Data:** the signature column.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the ledger module.
- **Dependencies:** ECO-304, ECO-308.
- **Acceptance:**
  - [ ] The signature is computed without a secret key.
  - [ ] A duplicate award for one reference still verifies.
  - [ ] The chain is scoped per learner.
- **Test plan:** a duplicate-award test showing two valid rows; a review of the payload for keyed material.
- **Sources:** repo verified at bc8b076: the ledger module's comment and payload.
- **Baseline:** `[x]` as an integrity mechanism; its limits are stated here.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-306 Writing a row reads the balance, refuses negatives and signs

- **Parent / sub-features:** ECO-301.
- **What it does:** AS-BUILT: The writer reads the newest row, adds the amount, refuses a result below zero, signs the new row against the previous signature and inserts it. PLN-244 in area 19 states that no reward has a price, a wallet or a balance that can be spent; the repository has all three. This entry records the shipped behaviour, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. A negative result throws with a message naming the balance and the required amount, which is the only overdraft guard in the economy.
  - 2. The writer stamps the creation time itself, so a caller cannot backdate a row through this path.
  - 3. There is a plain form and a transaction-handle form; the handle form exists so a mint can commit or roll back with its caller's other writes.
  - 4. The user defaults to a single placeholder identity when the caller passes none, which is the product's single-user assumption showing in the repository layer.
  - 5. The insert returns the row, which the purchase path hands back to the interface.
  - 6. Reading and inserting are two statements, not one, so two concurrent writers could in principle read the same predecessor; the chain would then have two rows claiming one parent.
- **Data:** the ledger table.
- **API and events:** the writer.
- **UI:** the transaction list.
- **Repo placement:** the ledger repository.
- **Dependencies:** ECO-303.
- **Acceptance:**
  - [ ] An amount that would go below zero throws.
  - [ ] The creation time is stamped by the writer.
  - [ ] A transaction-handle form exists and is used by a caller.
- **Test plan:** repository tests on the overdraft throw and on the transactional form.
- **Sources:** repo verified at bc8b076: both writer forms.
- **Baseline:** `[x]` implemented; the concurrent-writer note is a stated limit.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-307 The five-minute earnings read is scoped to reviews

- **Parent / sub-features:** ECO-306, ECO-403.
- **What it does:** AS-BUILT: A read sums the positive verified-review amounts written in the last five minutes for one learner, and that sum feeds the review rate limit. PLN-244 in area 19 states that no reward has a price, a wallet or a balance that can be spent; the repository has all three. This entry records the shipped behaviour, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The window is computed from the current time minus five minutes, compared against the row's stored creation time.
  - 2. It filters to the review reason and to positive amounts, so a purchase in the window is not counted.
  - 3. It returns a number, and zero when there are no rows.
  - 4. The read is per learner, matching the chain.
  - 5. Because the window slides, a burst just before the boundary can pass the limit and then be counted on the next check.
  - 6. The threshold itself lives in the verification module, not here.
- **Data:** the ledger table.
- **API and events:** the review verify route.
- **UI:** none.
- **Repo placement:** the ledger repository.
- **Dependencies:** ECO-403.
- **Acceptance:**
  - [ ] Purchases in the window are excluded from the sum.
  - [ ] An empty window returns zero.
  - [ ] The read is scoped to one learner.
- **Test plan:** repository test with a purchase and an earning inside one window.
- **Sources:** repo verified at bc8b076: the windowed read.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-308 The reference field records what caused the row

- **Parent / sub-features:** ECO-306.
- **What it does:** AS-BUILT: A row may carry a reference: the item id for a purchase, or whatever the caller supplies for an earning. PLN-244 in area 19 states that no reward has a price, a wallet or a balance that can be spent; the repository has all three. This entry records the shipped behaviour, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The purchase path passes the market item id.
  - 2. The review route's choice of reference is described in ECO-406, where the asymmetry between the two verify routes matters.
  - 3. The field is nullable and is signed as an empty string when absent.
  - 4. Nothing in the schema makes it unique, so two rows may cite the same reference.
  - 5. Nothing joins the reference to a foreign table, so a reference can point at an item that later leaves the catalogue.
  - 6. It is the only link from a ledger row back to its cause, which is why an audit depends on it.
- **Data:** the reference column.
- **API and events:** the writers.
- **UI:** the transaction list.
- **Repo placement:** the schema and the writers.
- **Dependencies:** ECO-406.
- **Acceptance:**
  - [ ] A purchase row's reference is the item id.
  - [ ] A null reference is accepted and signed as empty.
  - [ ] No uniqueness constraint exists on the reference.
- **Test plan:** schema inspection and a duplicate-reference test.
- **Sources:** repo verified at bc8b076: the column and the purchase writer.
- **Baseline:** `[x]` implemented; the lack of uniqueness is a stated limit.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-309 What the ledger does not do

- **Parent / sub-features:** ECO-305, ECO-308.
- **What it does:** AS-BUILT: The ledger records movements. It does not price anything, decide who may earn, or reconcile itself against the events that caused the rows. PLN-244 in area 19 states that no reward has a price, a wallet or a balance that can be spent; the repository has all three. This entry records the shipped behaviour, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. It holds no item prices; the catalogue does.
  - 2. It holds no verification rules; the verification module does.
  - 3. There is no periodic reconciliation job in this area.
  - 4. There is no reversal entry type: a refund would have to be written as a positive amount under an existing reason, and no such path exists.
  - 5. There is no export action, so a person cannot download their transaction history from the product surface.
  - 6. The transaction list is capped at a caller-supplied limit, defaulting to twenty rows, and has no paging.
- **Data:** the ledger table.
- **API and events:** the transaction list read.
- **UI:** the transaction list.
- **Repo placement:** the ledger repository.
- **Dependencies:** ECO-301, ECO-505.
- **Acceptance:**
  - [ ] No price appears in the ledger module.
  - [ ] No reversal reason exists.
  - [ ] The list read has no paging.
- **Test plan:** static check of the ledger module and the list read's signature.
- **Sources:** repo verified at bc8b076: the ledger repository's exported functions.
- **Baseline:** `[ ]` no reversal and no export exist.
- **Arabic and RTL:** no direction-specific behaviour.
