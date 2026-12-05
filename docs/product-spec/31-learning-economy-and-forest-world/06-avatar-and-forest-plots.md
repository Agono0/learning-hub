# 31.06 Avatar, forest plots and world state

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/world/types.ts` (114 lines), `world/procedural.ts` (163 lines), the avatar, plot, settings and state routes, and the avatar and plot functions in the world repository.

### ECO-601 The avatar is one row of lists and slots

- **Parent / sub-features:** area 31. Children ECO-602 (equipping), ECO-606 (settings).
- **What it does:** A learner's avatar is a single row holding the equipped character, head, hand, companion and skin, plus three unlock lists.
- **Rules and edge cases:**
  - 1. The equipped character defaults to the apprentice; the head, hand and companion slots default to empty.
  - 2. The skin defaults to a plain value, and nothing validates it against a list, so any string is stored.
  - 3. The unlocked character list starts with the apprentice alone.
  - 4. The unlocked tree list starts with oak and pine.
  - 5. The unlocked item list starts empty and holds accessories, companions and decor together.
  - 6. There is one row per learner and the route reads it with the placeholder identity, which is the product's single-user assumption again.
- **Data:** the avatar row.
- **API and events:** the avatar read route.
- **UI:** the wardrobe panel.
- **Repo placement:** the avatar schema and repository.
- **Dependencies:** ECO-504.
- **Acceptance:**
  - [ ] A new avatar row has the stated defaults.
  - [ ] Three unlock lists exist.
  - [ ] The skin is stored without validation.
- **Test plan:** a defaults test on a fresh row.
- **Sources:** repo verified at bc8b076: the avatar schema and the read function.
- **Baseline:** `[x]` implemented; the unvalidated skin is a stated gap.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-602 Equipping checks the unlock lists before writing

- **Parent / sub-features:** ECO-601.
- **What it does:** An equip request is refused unless the character is in the character list and each accessory or companion is in the shared item list.
- **Rules and edge cases:**
  - 1. Each refusal names the item and the reason, with a bad-request status.
  - 2. The character check reads the character list, and the head, hand and companion checks read the shared list.
  - 3. The skin is written without a check, so a client can set any skin string.
  - 4. Only the fields present in the request are written, so a partial update leaves the rest alone.
  - 5. Clearing a slot is allowed by sending a null, because the checks only run for a truthy value.
  - 6. Nothing checks that an equipped item still exists in the catalogue, so a removed item stays equipped.
- **Data:** the avatar row.
- **API and events:** the avatar update route.
- **UI:** the wardrobe.
- **Repo placement:** the avatar route.
- **Dependencies:** ECO-601.
- **Acceptance:**
  - [ ] Equipping a locked character is refused.
  - [ ] Equipping a locked accessory is refused.
  - [ ] Sending a null clears a slot.
- **Test plan:** route tests for each refusal and for clearing.
- **Sources:** repo verified at bc8b076: the avatar route's validations.
- **Baseline:** `[x]` implemented; the unchecked skin is stated.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-603 A forest plot is one planted tree with a stage and a position

- **Parent / sub-features:** area 31. Children ECO-604 (planting), ECO-605 (placement).
- **What it does:** Each planted tree is a row with a species, a growth stage, three coordinates, an optional focus session, a duration and a creation time.
- **Rules and edge cases:**
  - 1. The growth stages are sapling, growing, mature and withered.
  - 2. The duration is a positive whole number of minutes.
  - 3. The focus session reference is optional and nullable, so a tree can exist without a session.
  - 4. The stage is not advanced by any job in this area; a tree's stage is whatever was written.
  - 5. A withered stage exists in the type, and this area found no path that writes it, which makes withering a capacity rather than a working rule.
  - 6. Coordinates are stored as decimals, so a tree can sit anywhere in the diorama rather than on a grid.
- **Data:** the forest plot table.
- **API and events:** the plot read route.
- **UI:** the forest.
- **Repo placement:** the plot schema and repository.
- **Dependencies:** ECO-605.
- **Acceptance:**
  - [ ] Four growth stages are declared.
  - [ ] The duration is positive and whole.
  - [ ] No job advances a stage.
- **Test plan:** schema tests and a static search for a stage writer.
- **Sources:** repo verified at bc8b076: the plot schema and the migration.
- **Baseline:** `[~]` the withered stage is declared but unwritten.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-604 Planting is refused for a locked species

- **Parent / sub-features:** ECO-603, ECO-602.
- **What it does:** A plant request names a species, and the route refuses it unless that species is in the avatar's unlocked tree list.
- **Rules and edge cases:**
  - 1. The refusal names the species and returns a bad-request status.
  - 2. The request may carry a stage, a position, a session reference and a duration; every one of them is optional.
  - 3. A missing stage defaults to mature, so a planted tree appears grown rather than as a sapling.
  - 4. A missing duration defaults to twenty-five minutes.
  - 5. Nothing checks the focus session reference against a real session, so a client can cite any string.
  - 6. Nothing caps the number of plots a learner may plant.
- **Data:** the plot table.
- **API and events:** the plot create route.
- **UI:** the plant action.
- **Repo placement:** the plot route.
- **Dependencies:** ECO-603.
- **Acceptance:**
  - [ ] A locked species is refused.
  - [ ] A missing stage defaults to mature.
  - [ ] A missing duration defaults to twenty-five.
- **Test plan:** route tests for the refusal and both defaults.
- **Sources:** repo verified at bc8b076: the plot route.
- **Baseline:** `[x]` implemented; the unchecked session reference is stated.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-605 Unplaced trees are laid out on a golden-angle spiral

- **Parent / sub-features:** ECO-604.
- **What it does:** When a plant request carries no coordinates, the route computes a position from the number of existing plots, placing each tree on a spiral around the diorama centre.
- **Rules and edge cases:**
  - 1. The angle advances by the golden angle of about 137.5 degrees per tree, which spreads points without overlap.
  - 2. The radius grows with the square root of the index, which keeps the density even as the circle widens.
  - 3. The height defaults to zero, so every unplaced tree sits on the ground plane.
  - 4. The index comes from a read capped at fifty plots, so the fifty-first and later trees reuse earlier indices and can overlap them.
  - 5. A client-supplied position is trusted without a bounds check, so a tree can be placed outside the visible area.
  - 6. The layout is deterministic given the plot count, which is what makes it testable.
- **Data:** the plot table.
- **API and events:** the plot create route.
- **UI:** the forest.
- **Repo placement:** the plot route.
- **Dependencies:** ECO-604.
- **Acceptance:**
  - [ ] A first unplaced tree sits on the spiral's first point.
  - [ ] A supplied position is stored unchanged.
  - [ ] Beyond fifty plots, indices repeat.
- **Test plan:** route tests at zero, one and fifty-one existing plots.
- **Sources:** repo verified at bc8b076: the placement arithmetic in the plot route.
- **Baseline:** `[~]` the fifty-plot index cap causes overlaps.
- **Arabic and RTL:** the layout is mirrored with the scene, not the text.

### ECO-606 World settings are five knobs with defaults

- **Parent / sub-features:** ECO-601.
- **What it does:** A settings row holds the camera mode, the timer theme, the integration mode, the soundscape and the render quality, each with a default.
- **Rules and edge cases:**
  - 1. The camera modes are diorama, third person and hybrid, defaulting to hybrid.
  - 2. The timer themes are tree, hourglass, campfire, clockwork and crystal, defaulting to tree.
  - 3. The integration modes are dedicated, focus-embedded and heads-up modal, defaulting to dedicated.
  - 4. The soundscapes are none, birds, rain, fire and wind, defaulting to none.
  - 5. The quality levels are high, medium and low, defaulting to high.
  - 6. The update route accepts any subset of the five and validates each against its set, so an unknown value is refused.
- **Data:** the settings row.
- **API and events:** the settings read and update routes.
- **UI:** the world settings panel.
- **Repo placement:** the settings schema and routes.
- **Dependencies:** ECO-601.
- **Acceptance:**
  - [ ] Five settings exist with the stated defaults.
  - [ ] A partial update leaves the other four alone.
  - [ ] An unknown value is refused.
- **Test plan:** route tests for defaults, a partial update and a bad value.
- **Sources:** repo verified at bc8b076: the settings schema and routes.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-607 The procedural layer supplies palettes, growth and props

- **Parent / sub-features:** ECO-603.
- **What it does:** A pure module turns settings and item properties into scene parameters: colour palettes, tree geometry by stage, an hourglass for the timer and decor placements.
- **Rules and edge cases:**
  - 1. Palettes are chosen from a fixed set so the low-poly look stays consistent.
  - 2. Tree geometry varies by growth stage, so a sapling and a mature tree of the same species look different.
  - 3. The hourglass is the visual for the focus timer under one theme; the other themes have their own props.
  - 4. Decor placement is computed rather than stored, so decor is not a plot row.
  - 5. The module is pure, so a render can be reproduced from the same inputs.
  - 6. Nothing in it writes to the database, which keeps the world state small.
- **Data:** none.
- **API and events:** none.
- **UI:** the three-dimensional scene.
- **Repo placement:** the procedural module.
- **Dependencies:** ECO-603.
- **Acceptance:**
  - [ ] The module is pure and imports no database code.
  - [ ] Geometry differs by stage.
  - [ ] Decor is computed rather than stored.
- **Test plan:** unit tests on the palette and geometry functions.
- **Sources:** repo verified at bc8b076: the procedural module.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-608 One state route assembles the whole world

- **Parent / sub-features:** ECO-601, ECO-603, ECO-606.
- **What it does:** The world state route returns the avatar, the coin balance, up to a hundred plots and the settings in one response.
- **Rules and edge cases:**
  - 1. The plot read is capped at a hundred for this route.
  - 2. The balance is the ledger's newest balance-after value.
  - 3. The response carries no level, no streak and no quest state, so the world view asks for those separately.
  - 4. It performs four reads and no writes, so it is safe to poll.
  - 5. There is no caching layer in the route.
  - 6. Because the plot read is capped, a learner with more than a hundred trees sees a truncated forest in this response.
- **Data:** the avatar, the ledger, the plots and the settings.
- **API and events:** the state route.
- **UI:** the world screen's first paint.
- **Repo placement:** the state route.
- **Dependencies:** ECO-603, ECO-606.
- **Acceptance:**
  - [ ] The response carries the four parts.
  - [ ] The plot list is capped at a hundred.
  - [ ] The route writes nothing.
- **Test plan:** route test asserting the four fields and the cap.
- **Sources:** repo verified at bc8b076: the state route.
- **Baseline:** `[x]` implemented; the cap is stated.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-609 The world stores appearance, not learning

- **Parent / sub-features:** ECO-608.
- **What it does:** The five world tables hold the avatar, the plots, the ledger, the settings and the catalogue's rows. No review, card, lesson or quest lives in them.
- **Rules and edge cases:**
  - 1. A plot may cite a focus session, but the session itself is stored elsewhere.
  - 2. The ledger records coin movements, not study events.
  - 3. Settings are preferences and carry no history.
  - 4. The catalogue is code, so the fifth table is only a read-through mapping.
  - 5. Deleting a learner's world rows would leave their learning history intact, which is the intended separation.
  - 6. Because the world cites learning only by reference, a plot can outlive the session it cites.
- **Data:** the five world tables.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** migration 016 and the world repository.
- **Dependencies:** ECO-603.
- **Acceptance:**
  - [ ] No review or card table is written by a world route.
  - [ ] A plot's session reference is optional.
  - [ ] The world rows can be removed without touching learning rows.
- **Test plan:** schema inspection of migration 016.
- **Sources:** repo verified at bc8b076: migration 016 and the world repository.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.
