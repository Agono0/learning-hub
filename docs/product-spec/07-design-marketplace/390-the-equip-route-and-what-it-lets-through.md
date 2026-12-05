# 07.390 Design marketplace: the equip route and what it lets through

**Status:** reachable - `apps/web/src/server/handlers/world/avatar/route.ts` exists and the import graph reaches it; `packages/db/tests/world-ledger-integrity.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The route is `apps/web/src/server/handlers/world/avatar/route.ts`, over `getUserAvatar` and `updateUserAvatar` in `packages/db/src/repos/world.ts`. The buy side is MKT-38700, the page that calls this route is MKT-38900 to MKT-38904, and the slot rule for accessories is MKT-38903.

### MKT-39000 An accessory put in the wrong slot

- **Parent / sub-features:** child of MKT-38903, children MKT-39000.1 (the check), MKT-39000.2 (the reply), MKT-39000.3 (limits)
- **What it does:** Records that the route checks an equipped item is unlocked and checks nothing about its slot, and sets the rule that the slot must match.
- **Rules and edge cases:**
  - 1. A head item sent as the hand slot, or the reverse, is refused with a plain message naming the item and the slot.
  - 2. A companion id sent as an accessory slot, or an accessory sent as the companion, is refused the same way.
  - 3. The check uses the catalog slot and category, not the id text.
  - 4. The app never stores an item in a slot it does not fit.
  - 5. A refusal changes nothing, including the other fields in the same request.
  - 6. Sending null empties the slot, as the route allows now.
  - 7. A test sends each unlocked item to each slot and finds only the fitting pairs accepted.
- **Data:** the avatar's three equipped fields and the catalog row.
- **API and events:** `POST /api/world/avatar` returns 400 with the refusal.
- **UI:** the card; states: could not equip.
- **Repo placement:** `apps/web/src/server/handlers/world/avatar/route.ts`.
- **Dependencies:** MKT-38903.
- **Acceptance:**
  - [ ] Wrong slot refused.
  - [ ] Wrong category refused.
  - [ ] Catalog decides.
  - [ ] Nothing stored on refusal.
  - [ ] Null still empties.
- **Test plan:** route test (every unlocked id into every slot), manual script (post a hand item as `equippedHead`).
- **Sources:** `apps/web/src/server/handlers/world/avatar/route.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` the route returns 400 `... is not unlocked` when an id is not in `unlockedItems` or `unlockedCharacters`; `[ ]` `equippedHead`, `equippedHand` and `equippedCompanion` are each tested only against `current.unlockedItems`, so any owned accessory or companion passes for any of the three, at commit 37105ab.
- **Arabic and RTL:** The message is translated and the item name keeps its script.

### MKT-39001 A skin that nobody checks

- **Parent / sub-features:** child of MKT-39000, children MKT-39001.1 (the skin), MKT-39001.2 (the reader), MKT-39001.3 (limits)
- **What it does:** Records that `equippedSkin` is any string and is stored with no check, and sets the rule that a skin is a known one the person owns.
- **Rules and edge cases:**
  - 1. A skin id the catalog does not list is refused.
  - 2. The default skin, named `default` when an avatar is made, is always allowed.
  - 3. The app never stores a skin the person does not own.
  - 4. A skin that is not a catalog category today is refused until the catalog has one, and the spec says so in plain words.
  - 5. An empty string is refused, and the field left out means no change.
  - 6. The avatar the page draws falls back to the default look for a skin it does not know.
  - 7. A test posts a made-up skin and finds it refused.
- **Data:** the avatar's skin.
- **API and events:** `POST /api/world/avatar`.
- **UI:** none yet, since no card sets a skin.
- **Repo placement:** `apps/web/src/server/handlers/world/avatar/route.ts`.
- **Dependencies:** MKT-39000.
- **Acceptance:**
  - [ ] Unknown skin refused.
  - [ ] Default always allowed.
  - [ ] Owned only.
  - [ ] No skin items yet, said plainly.
  - [ ] Fallback look drawn.
- **Test plan:** route test (post `skin_x`, post `default`, post an empty string), manual script (post a made-up skin and reload).
- **Sources:** `apps/web/src/server/handlers/world/avatar/route.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` `getUserAvatar` creates the row with `equippedSkin: 'default'`; `[ ]` the schema has `equippedSkin: z.string().optional()` and the handler writes any truthy value with no check, and the catalog categories in `DEFAULT_MARKET_CATALOG` seen in this pass have no skin, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39002 An empty string sent for a slot

- **Parent / sub-features:** child of MKT-39000, children MKT-39002.1 (the empty value), MKT-39002.2 (the caller), MKT-39002.3 (limits)
- **What it does:** Records that an empty string skips the unlock check because it is falsy and is still written because it is not `undefined`, and sets how it is treated.
- **Rules and edge cases:**
  - 1. An empty string for a slot is refused, since the way to empty a slot is null.
  - 2. A slot left out of the request is left as it was.
  - 3. The app never stores an empty string as an equipped id.
  - 4. A page that sends null for Unequip sees the slot empty after the reply.
  - 5. The same rule applies to `characterId`, where an empty string is ignored today and is refused instead.
  - 6. The reply carries the whole avatar either way.
  - 7. A test sends an empty string for each field and finds the same refusal.
- **Data:** the avatar's equipped fields.
- **API and events:** `POST /api/world/avatar`.
- **UI:** none; this is a route rule.
- **Repo placement:** `apps/web/src/server/handlers/world/avatar/route.ts`.
- **Dependencies:** MKT-39000.
- **Acceptance:**
  - [ ] Empty string refused.
  - [ ] Missing slot untouched.
  - [ ] No empty id stored.
  - [ ] Null empties.
  - [ ] Same rule for characters.
- **Test plan:** route test (post an empty string for each field), manual script (post an empty head and read the avatar).
- **Sources:** `apps/web/src/server/handlers/world/avatar/route.ts`.
- **Baseline:** `[ ]` the checks read `if (body.equippedHead && ...)`, so `""` skips them, and the update uses `body.equippedHead !== undefined`, so `""` is written; `characterId` is spread only when truthy, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39003 Two equips at the same moment

- **Parent / sub-features:** child of MKT-39000, children MKT-39003.1 (the race), MKT-39003.2 (the write), MKT-39003.3 (limits)
- **What it does:** Records that the route reads the avatar, checks it, and writes in separate steps with no transaction, and sets the rule for a purchase and an equip that arrive together.
- **Rules and edge cases:**
  - 1. The check and the write run in one transaction, so the unlock lists cannot change between them.
  - 2. An equip never uses an unlock list that a purchase is rewriting at the same time.
  - 3. The purchase writes the three unlocked lists and the equip writes the equipped fields, and neither overwrites the other's columns.
  - 4. The update writes only the fields the person sent and the timestamp.
  - 5. A refused equip leaves the timestamp as it was.
  - 6. Two equips in a row end with the later one stored.
  - 7. A test runs a buy and an equip together and finds both stored.
- **Data:** the avatar row.
- **API and events:** both routes.
- **UI:** none; this is a repo rule.
- **Repo placement:** `apps/web/src/server/handlers/world/avatar/route.ts` and `packages/db/src/repos/world.ts` for `updateUserAvatar`.
- **Dependencies:** MKT-39000.
- **Acceptance:**
  - [ ] One transaction.
  - [ ] No stale list.
  - [ ] Columns kept apart.
  - [ ] Only sent fields written.
  - [ ] Both results stored.
- **Test plan:** unit (interleave a buy and an equip), manual script (two posts at once).
- **Sources:** `apps/web/src/server/handlers/world/avatar/route.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` `updateUserAvatar` sets only the keys in the patch plus `updatedAt`, and the route builds the patch from sent fields; `[ ]` `getUserAvatar`, the checks and `updateUserAvatar` use `getDb()` with no `withTransaction`, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39004 Limits of the equip route

- **Parent / sub-features:** child of MKT-39000, children MKT-39004.1 (the limits), MKT-39004.2 (the reader), MKT-39004.3 (checks)
- **What it does:** Holds the limits for the equip route, and the starting avatar.
- **Rules and edge cases:**
  - 1. A new avatar starts with the apprentice character, no accessories, the default skin, and the oak and pine trees.
  - 2. The first read makes the row, so a read can write, and a test settles that a read twice makes one row.
  - 3. The route serves the user `default` only, and more users are out of scope.
  - 4. A refusal is a 400 with `ok: false` and an error line, and the page shows the line in a message, which it does not do today.
  - 5. The route never changes what is unlocked.
  - 6. Trees are not equipped here, and the choice of tree is made elsewhere.
  - 7. A reader who reports a missing item finds it by id in the unlocked lists.
- **Data:** the avatar row.
- **API and events:** none.
- **UI:** none; this is a route rule.
- **Repo placement:** `apps/web/src/server/handlers/world/avatar/route.ts` and `packages/db/src/repos/world.ts`.
- **Dependencies:** MKT-39000.
- **Acceptance:**
  - [ ] Starting avatar fixed.
  - [ ] One row on repeat reads.
  - [ ] Default user only.
  - [ ] Plain refusal.
  - [ ] Unlocks untouched.
- **Test plan:** unit (read twice and count rows), manual script (post an item the person does not own).
- **Sources:** `apps/web/src/server/handlers/world/avatar/route.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` `getUserAvatar` inserts `char_apprentice`, empty `unlockedItems`, `equippedSkin: 'default'` and `['tree_oak', 'tree_pine']` when no row exists, and the equip handlers on the page only `console.error` on failure at commit 37105ab.
- **Arabic and RTL:** The toast is translated.
