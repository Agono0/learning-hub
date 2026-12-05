# 31.05 Market catalogue and purchases

**Status:** reachable - `packages/core/src/world/catalog.ts` exists and the import graph reaches it; `packages/db/tests/world-ledger-integrity.test.ts` imports it; not driven in a browser.

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/world/catalog.ts` (479 lines), `types.ts`, `packages/db/src/repos/world.ts` and the market route.

### ECO-501 The catalogue is data: forty-five items in one constant

- **Parent / sub-features:** area 31. Children ECO-502 (categories and rarities), ECO-503 (prices).
- **What it does:** AS-BUILT: The marketplace is a frozen array of forty-five item records. There is no admin surface and no database table for items; the shop is the constant. PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. Each record carries an id, a category, a name, a description, a coin price, a rarity, optional preview properties and a default flag.
  - 2. The array is declared read-only, so a caller cannot add an item at runtime.
  - 3. The repository reads the catalogue and maps it into rows for the interface, which is why the shop and the purchase check always agree.
  - 4. Because items are code, changing a price is a deploy rather than an edit.
  - 5. A purchase references an item id, and an id that is not in the constant is refused.
  - 6. There is no second-hand market, no auction and no trading between learners.
- **Data:** the catalogue constant.
- **API and events:** the market read route.
- **UI:** the shop grid.
- **Repo placement:** the catalogue module.
- **Dependencies:** ECO-505.
- **Acceptance:**
  - [ ] The catalogue holds forty-five items.
  - [ ] The array is immutable.
  - [ ] An unknown id is refused at purchase.
- **Test plan:** a count test and a purchase test with an unknown id.
- **Sources:** repo verified at bc8b076: the catalogue constant and the purchase function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** names and descriptions render as text; the layout mirrors.

### ECO-502 Six categories and four rarities

- **Parent / sub-features:** ECO-501.
- **What it does:** AS-BUILT: Items fall into six categories (character, accessory, companion, decor, tree, timer theme) and four rarities (common, rare, epic, legendary). PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The catalogue holds six characters, ten accessories, eight companions, eight decor pieces, eight tree species and five timer themes.
  - 2. By rarity it holds seventeen common, thirteen rare, nine epic and six legendary items.
  - 3. Category decides where an unlocked item is stored: characters and trees have their own arrays, while accessories, companions and decor share one.
  - 4. Rarity is a label and a display cue; it does not change a price by a rule, only by how each item was authored.
  - 5. Timer themes are free defaults and are never purchased, even though they sit in the same catalogue.
  - 6. The rarity ordering in the type is common, rare, epic, legendary, so a display sort can rely on it.
- **Data:** the catalogue.
- **API and events:** the market read.
- **UI:** category tabs and rarity styling.
- **Repo placement:** the catalogue and the category type.
- **Dependencies:** ECO-501.
- **Acceptance:**
  - [ ] Six categories exist and every item belongs to one.
  - [ ] Rarity counts match the catalogue.
  - [ ] A timer theme cannot be purchased.
- **Test plan:** count tests per category and rarity; a purchase test on a timer theme.
- **Sources:** repo verified at bc8b076: the catalogue and the purchase guard.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the grid mirrors; rarity words are translated text.

### ECO-503 Prices run from free to sixteen hundred coins

- **Parent / sub-features:** ECO-501.
- **What it does:** AS-BUILT: Prices are whole coins, non-negative, and range from zero for eight starter items to sixteen hundred for the most expensive legendary piece. PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. Eight items cost nothing and carry the default flag; they are the starting wardrobe and tree species.
  - 2. The schema forbids a negative or fractional price.
  - 3. Nothing ties a price to a rarity tier, so a rare item can cost more than an epic one.
  - 4. At one coin per focused minute plus bonuses, the most expensive item is roughly a month of steady focus, which is the pacing the numbers imply.
  - 5. Prices are in the catalogue only, so a ledger row records what was actually charged, not what the item costs today.
  - 6. No item is priced in experience, and no item can be bought with anything but coins.
- **Data:** the catalogue.
- **API and events:** the purchase.
- **UI:** the price tag.
- **Repo placement:** the catalogue.
- **Dependencies:** ECO-502, ECO-405.
- **Acceptance:**
  - [ ] Every price is a non-negative integer.
  - [ ] Eight items are free.
  - [ ] No item is priced in experience.
- **Test plan:** a schema test over the catalogue; a check that no experience price field exists.
- **Sources:** repo verified at bc8b076: the catalogue and the item schema.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** numbers render in the reader's convention.

### ECO-504 The starting wardrobe is granted, not bought

- **Parent / sub-features:** ECO-503.
- **What it does:** AS-BUILT: A new learner's avatar starts with one character, two tree species and an empty item list, and the catalogue marks those items as defaults. PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The avatar's unlocked lists default to the apprentice character and the oak and pine trees.
  - 2. The equipped character, skin and empty slots have defaults, so the world renders before any choice is made.
  - 3. The default flag on a catalogue item is what tells the interface it is already owned.
  - 4. A free item that is not in the default lists still has to be "purchased" at zero coins, which writes a ledger row of zero. That row is harmless but it is a row.
  - 5. Nothing grants the remaining free items automatically.
  - 6. So "free" and "owned at start" are two different states, and the spec should keep them apart.
- **Data:** the avatar row and the catalogue.
- **API and events:** the avatar read.
- **UI:** the wardrobe.
- **Repo placement:** the avatar defaults and the catalogue.
- **Dependencies:** ECO-601.
- **Acceptance:**
  - [ ] A new avatar owns the apprentice and two tree species.
  - [ ] A free non-default item requires a zero-coin purchase.
  - [ ] The default flag is present on the starter items.
- **Test plan:** an avatar-defaults test and a zero-price purchase test.
- **Sources:** repo verified at bc8b076: the avatar schema defaults and the catalogue.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-505 A purchase deducts coins and unlocks in one transaction

- **Parent / sub-features:** ECO-501, ECO-301.
- **What it does:** AS-BUILT: Buying an item looks it up, checks it is purchasable and not owned, writes a negative ledger row with the item id as reference, then adds the item to the right unlock list, all inside one transaction. PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The lookup runs against the catalogue; an unknown id throws before any write.
  - 2. A timer theme is refused with a message saying it cannot be purchased.
  - 3. An already-owned item is refused with a message naming it.
  - 4. The deduction is the item's price as a negative amount under the purchase reason.
  - 5. Characters and trees go to their own arrays; accessories, companions and decor go to the shared item list.
  - 6. The transaction returns the updated avatar and the ledger row, so the interface can show both.
- **Data:** the ledger and the avatar row.
- **API and events:** the market purchase route.
- **UI:** the shop confirmation.
- **Repo placement:** the purchase function.
- **Dependencies:** ECO-306.
- **Acceptance:**
  - [ ] A purchase writes one negative row and one unlock.
  - [ ] An unknown id throws before writing.
  - [ ] An owned item is refused.
- **Test plan:** purchase tests per category and for both refusals.
- **Sources:** repo verified at bc8b076: the purchase function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-506 An unaffordable purchase is refused by the ledger, not the shop

- **Parent / sub-features:** ECO-505.
- **What it does:** AS-BUILT: The market has no balance check of its own. The ledger writer refuses a negative result, and that refusal aborts the transaction so the unlock never happens. PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The refusal message names the current balance and the amount required.
  - 2. Because the write happens inside the transaction, a refused purchase leaves the avatar untouched.
  - 3. The shop does not pre-check affordability, so the interface learns the outcome from the error.
  - 4. The route surfaces the error as a failed response rather than a typed business result.
  - 5. A zero-price item never trips the check, which is how free items are bought.
  - 6. The single guard means there is exactly one place where an overdraft is possible to reason about.
- **Data:** the ledger and the avatar.
- **API and events:** the purchase route.
- **UI:** the error message.
- **Repo placement:** the ledger writer and the purchase function.
- **Dependencies:** ECO-306.
- **Acceptance:**
  - [ ] A purchase beyond the balance is refused.
  - [ ] The avatar is unchanged after a refusal.
  - [ ] A zero-price item succeeds.
- **Test plan:** a purchase test at one coin short and one at exactly the balance.
- **Sources:** repo verified at bc8b076: the ledger guard and the purchase transaction.
- **Baseline:** `[x]` implemented; the error-shaped response is a stated limit.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-507 The purchase response returns the avatar, the row and the new balance

- **Parent / sub-features:** ECO-505.
- **What it does:** AS-BUILT: The route answers a successful purchase with the updated avatar, the ledger row it wrote and a fresh balance read. PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The balance in the response is re-read after the write rather than computed from the row.
  - 2. The ledger row carries the amount, the balance after, the reason, the item reference and the signature.
  - 3. The avatar in the response is the row as stored, so the interface can replace its copy rather than patch it.
  - 4. The route takes only an item id, so the client cannot propose a price.
  - 5. There is no receipt object beyond the ledger row, so an interface that wants a human-readable receipt builds it.
  - 6. The route is a single-user route: the learner identity is the placeholder default.
- **Data:** the ledger and the avatar.
- **API and events:** the market purchase route.
- **UI:** the confirmation panel.
- **Repo placement:** the market route.
- **Dependencies:** ECO-505.
- **Acceptance:**
  - [ ] The response carries the avatar, the row and the balance.
  - [ ] The client cannot send a price.
  - [ ] The balance matches the newest ledger row.
- **Test plan:** route test asserting the three response fields.
- **Sources:** repo verified at bc8b076: the market route.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-508 A purchase is signed like any other movement

- **Parent / sub-features:** ECO-505, ECO-303.
- **What it does:** AS-BUILT: The purchase row is signed against the previous row, so a deletion of the purchase or an edit to its amount breaks the chain. PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The amount is signed as a negative decimal string.
  - 2. The reference is the item id, so the signature binds the purchase to the item.
  - 3. The creation time is signed, so re-dating a purchase is detectable.
  - 4. Because the chain is per learner, a purchase inherits the integrity of everything before it.
  - 5. The signature proves the row was written by the writer, not that the item was delivered; delivery is the unlock write in the same transaction.
  - 6. A rolled-back transaction leaves no row and therefore no gap.
- **Data:** the ledger.
- **API and events:** the purchase.
- **UI:** none.
- **Repo placement:** the ledger module and the purchase.
- **Dependencies:** ECO-303.
- **Acceptance:**
  - [ ] A purchase row's signature covers the item reference.
  - [ ] Editing the amount breaks the chain.
  - [ ] A rolled-back purchase leaves no row.
- **Test plan:** a chain test over earn, spend, earn.
- **Sources:** repo verified at bc8b076: the signature function and the purchase write.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-509 Nothing in the shop can be undone

- **Parent / sub-features:** ECO-505.
- **What it does:** AS-BUILT: There is no refund, no resale, no un-buy and no gifting. A purchase is final in the product surface. PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. No reason exists for a refund or a sale, so a reversal would have to borrow an existing reason and mislabel itself.
  - 2. An item already owned cannot be bought again, so there is no duplicate spend.
  - 3. Nothing lets a learner remove an item from the unlocked list, so a purchase permanently enlarges the wardrobe.
  - 4. There is no transfer action between learners, and the ledger has no counterparty field.
  - 5. Because prices live in code, a later price change does not refund the difference.
  - 6. The honest gap is that a mistaken purchase cannot be corrected by the learner at all; only a database change could, and that would break the chain.
- **Data:** the ledger and the avatar.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the purchase function.
- **Dependencies:** ECO-309.
- **Acceptance:**
  - [ ] No refund reason exists.
  - [ ] No transfer action exists.
  - [ ] An owned item cannot be bought twice.
- **Test plan:** static check of the reason set and the routes.
- **Sources:** repo verified at bc8b076: the reason enum, the purchase guard and the route list.
- **Baseline:** `[ ]` no reversal path exists.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-510 The shop sells appearance and nothing else

- **Parent / sub-features:** ECO-502.
- **What it does:** AS-BUILT: Every item is a character, an accessory, a companion, a decor piece, a tree species or a timer theme. Nothing sold changes learning, scheduling or scoring. PLN-244 states that no reward has a price, a balance or a purchase; the repository has a priced catalogue and a purchase path. This entry records the shipped behaviour, and the divergence stays open.
- **Rules and edge cases:**
  - 1. No item grants experience, coins, streak protection or extra reviews.
  - 2. No item changes a quest, a review interval or an arena rule.
  - 3. A tree species changes what can be planted, which is cosmetic world state rather than an advantage.
  - 4. A timer theme changes the focus display, not the focus rules.
  - 5. A companion walks beside the scholar; it carries no bonus.
  - 6. This is the fairness statement of the economy: coins buy looks, and the only way to earn coins is verified study.
- **Data:** the catalogue.
- **API and events:** the market read.
- **UI:** the shop.
- **Repo placement:** the catalogue.
- **Dependencies:** ECO-502.
- **Acceptance:**
  - [ ] No catalogue item carries an effect field.
  - [ ] No item modifies a review, quest or arena rule.
  - [ ] Companions grant no bonus.
- **Test plan:** schema inspection of the item record.
- **Sources:** repo verified at bc8b076: the item schema and the catalogue.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.
