# 07.404 Design marketplace: the low poly character, two paid accessories that draw nothing and hands that hold nothing

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The builder is `createLowPolyCharacter` in `apps/web/src/lib/three/LowPolyCharacter.ts` (240 lines). Its callers are `SceneManager.setCharacter` (line 279) and `buildPreviewItem` in `ItemPreview.ts` (lines 48 to 92). The catalog rows are in `packages/core/src/world/catalog.ts` (characters at lines 9 to 66, accessories at lines 70 to 160). The decor builder is `403`, the terrain is `401`, and the library files are listed in lane 25 (`262-web-lib-tail-3d-a.md`). All claims about looks are a reading of numbers. Nothing was rendered.

### MKT-40400 Two accessories on sale that the builder cannot draw

- **Parent / sub-features:** child of MKT-40300, children MKT-40400.1 (the catalog), MKT-40400.2 (the builder), MKT-40400.3 (the check)
- **What it does:** Makes every accessory that the shop sells appear on the character.
- **Rules and edge cases:**
  - 1. The catalog has eight accessories with a head or hand slot besides the two below: the straw hat, glasses, mage hood and crown on the head, and the quill, book, lantern and staff in the hand. The builder has a branch for each of these eight.
  - 2. The catalog also sells `head_headphones` (Focus Headphones, 220 coins, rare) and `hand_mug` (Cocoa Mug, 140 coins, common). The builder has no branch for either id. An unknown head or hand id passes the checks, adds no mesh and raises no error.
  - 3. A learner can buy and equip either one and the character looks the same. The shop preview (`ItemPreview`) builds the apprentice with the id as the accessory, so the preview shows a plain apprentice too. The page that shows the price therefore shows no product.
  - 4. A search of the product spec and the source finds the two ids only in the catalog. No other file refers to them.
  - 5. Money is involved: 360 coins for two items with no visible effect. The fix is either to draw them, or to remove the rows from the shop until they can be drawn (the owner decides, a proposal).
  - 6. The proposal for drawing: headphones are a torus band over the head with two flattened cylinders at the sides, in `previewProps.color` (`#1e293b`). The mug is a short cylinder with a small torus handle in `#b45309`, held at the hand position.
  - 7. A test lists every `head_` and `hand_` catalog id, builds a character with each, and expects at least one more mesh than the bare character.
- **Data:** none.
- **API and events:** none.
- **UI:** the character in the world and in the shop preview.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCharacter.ts`, `packages/core/src/world/catalog.ts`.
- **Dependencies:** MKT-40300.
- **Acceptance:**
  - [ ] Each sold accessory draws a mesh.
  - [ ] A test covers all catalog ids.
  - [ ] Unknown ids log in development.
  - [ ] The shop shows the item in the preview.
  - [ ] Unbuilt rows are hidden from the shop until drawn.
- **Test plan:** unit (the mesh count with each accessory id), manual script (buy the mug in a test account and look at the world and the preview).
- **Sources:** `apps/web/src/lib/three/LowPolyCharacter.ts`, `apps/web/src/lib/three/ItemPreview.ts`, `packages/core/src/world/catalog.ts`.
- **Baseline:** `[x]` the eight branches, the two catalog rows with no branch and the silent fall through as read; `[ ]` meshes for the two rows and the test. The empty look is a reading of the branches.
- **Arabic and RTL:** None. The character does not mirror. The item names are translated in the shop.

### MKT-40401 Hands that hold nothing while the arms swing

- **Parent / sub-features:** child of MKT-40400, children MKT-40401.1 (the position), MKT-40401.2 (the swing), MKT-40401.3 (the hand)
- **What it does:** Ties a hand item to the arm that carries it.
- **Rules and edge cases:**
  - 1. The arms are cylinders at x of plus and minus 0.48, y 1.18, with a length of 0.62, so the lower end is near y 0.87 and x 0.52. Each hand item is added to the root group at its own fixed spot, and not to an arm: the lantern at (0.65, 0.8, 0.25), the staff at (0.65, 0.9, 0.2), the quill at (0.6, 0.9, 0.2) and the book at (-0.6, 0.9, 0.2).
  - 2. While the character walks, the arms swing by up to 0.6 radians around x (`update`). The items do not move, so the arm moves past a staff that stands still, and the lantern hangs in the air to the side.
  - 3. The distance between the arm end and the item is about 0.13 on x for the lantern and 0.08 for the staff, so at rest they look near the hand and during the swing they do not.
  - 4. The item is parented to the root, so changing the arm geometry later leaves the items behind.
  - 5. The proposal: a hand anchor group at the end of the right arm (and the left for the book), the item is added to the anchor, and the swing rotates the arm and carries the item. The staff and the lantern use a smaller swing so they do not clip the robe.
  - 6. The root also moves up and down while walking (`position.y` from a sine). The items follow the root, which is right.
  - 7. A test reads an item's world position at two arm angles and expects it to change.
- **Data:** none.
- **API and events:** none.
- **UI:** the character in the third person view.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCharacter.ts`.
- **Dependencies:** MKT-40400.
- **Acceptance:**
  - [ ] Items sit on an arm anchor.
  - [ ] Items move with the swing.
  - [ ] The robe is not clipped.
  - [ ] The book uses the left arm.
  - [ ] A test reads two positions.
- **Test plan:** unit (the world position of the lantern at two swing angles), manual script (walk with the staff and the lantern in the third person view).
- **Sources:** `apps/web/src/lib/three/LowPolyCharacter.ts`.
- **Baseline:** `[x]` the fixed item positions, the arm swing in `update` and the root parent as read; `[ ]` the anchor. The gap sizes are a calculation from the numbers, not seen.
- **Arabic and RTL:** None.

### MKT-40402 Colours that the catalog sends and the builder never reads

- **Parent / sub-features:** child of MKT-40400, children MKT-40402.1 (the keys), MKT-40402.2 (the hair), MKT-40402.3 (the accessories)
- **What it does:** Sets which catalog colours reach the mesh.
- **Rules and edge cases:**
  - 1. Each character row carries `previewProps` with `robeColor`, `accentColor` and `hairColor` (for the apprentice `#4f46e5`, `#e0e7ff` and `#78350f`). The builder reads none of them. It picks the robe and hair from a switch on the id, with the same numbers written again in the code, and `accentColor` is not used anywhere.
  - 2. The only colour that comes in is the optional `robeColor` option from the world canvas (through `SceneManager.setCharacter`). It is parsed by `parseHexColor` with the switch colour as the fallback, so a bad string falls back silently.
  - 3. The apprentice case keeps the default hair, and the other five set it. The sage's hair is white and the mage's is near white, so against the pale skin and a light sky the cap can look lost (a reading).
  - 4. The accessories carry fixed colours (the hood `#312e81`, the hat `#eab308`). The catalog rows for accessories have `color` values such as `#1e293b` for the headphones, and for the others also, and these are not read either.
  - 5. Two tables of one colour list must be edited together, and no test compares them.
  - 6. The proposal: the builder takes a palette (as the decor builder does in MKT-40300) with the keys `robeColor`, `hairColor`, `accentColor`, and `color` for accessories, and the switch is the fallback when the key is absent.
  - 7. A test compares each catalog colour with the colour used on the mesh.
- **Data:** none.
- **API and events:** none.
- **UI:** the shop preview and the world.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCharacter.ts`, `packages/core/src/world/catalog.ts`.
- **Dependencies:** MKT-40401.
- **Acceptance:**
  - [ ] The builder reads the catalog colours.
  - [ ] The switch values are the fallback only.
  - [ ] Accessory colours are read.
  - [ ] A test compares the two tables.
  - [ ] A bad colour logs in development.
- **Test plan:** unit (the material colour for each character against its row), manual script (change a hair colour in the catalog and look at the preview).
- **Sources:** `apps/web/src/lib/three/LowPolyCharacter.ts`, `packages/core/src/world/catalog.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the duplicate colour numbers, the unused `accentColor` and the single `robeColor` option as read; `[ ]` a palette in the builder. The look of the white hair is a reading.
- **Arabic and RTL:** None.

### MKT-40403 A character that is removed and never freed

- **Parent / sub-features:** child of MKT-40400, children MKT-40403.1 (the interface), MKT-40403.2 (the swap), MKT-40403.3 (the light)
- **What it does:** Frees a character's geometry, materials and light.
- **Rules and edge cases:**
  - 1. `CharacterInstance` has `group`, `update` and `setMoving`. It has no `dispose`, unlike the decor and the companion. The builder creates about 15 geometries and 4 base materials, and each accessory adds more with their own new materials.
  - 2. `setCharacter` removes the old group from the scene and sets the field to null. It does not free anything. Each change of outfit or robe colour leaves the old geometry and materials to the garbage collector, and they hold GPU buffers until then.
  - 3. The scene's own `dispose` (line 636) frees the timer, the decor, the atmosphere and the companion, and does not touch the character. A world view that opens and closes many times leaves characters behind.
  - 4. The lantern accessory adds a `PointLight`. The old character's light leaves with its group, so the light count is right, and the count changes on each swap (a shader rebuild, to confirm by running).
  - 5. `setMoving` is a hook that does nothing. The scene calls it each frame while in the third person view (line 586), and the call has no effect, so it is dead code, and the `update` argument already carries the same flag.
  - 6. The proposal: `dispose` on the instance that walks the group and frees each geometry and material once; `setCharacter` and the scene's `dispose` call it; `setMoving` is removed from the interface.
  - 7. A test builds and disposes a character with each accessory and counts the freed objects.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/three/LowPolyCharacter.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Dependencies:** MKT-40402.
- **Acceptance:**
  - [ ] The instance has `dispose`.
  - [ ] A swap frees the old character.
  - [ ] The scene's `dispose` frees it.
  - [ ] The empty hook is removed.
  - [ ] A test counts resources.
- **Test plan:** unit (build and dispose with each accessory), manual script (change the outfit twenty times and read the renderer's memory counters).
- **Sources:** `apps/web/src/lib/three/LowPolyCharacter.ts`, `apps/web/src/lib/three/SceneManager.ts`.
- **Baseline:** `[x]` the interface without `dispose`, the swap that only removes, the scene `dispose` without the character and the no-op hook as read; `[ ]` the disposal. The size of the leak is not measured.
- **Arabic and RTL:** None.

### MKT-40404 One head slot with two items that stack and a preview that wears the wrong robe

- **Parent / sub-features:** child of MKT-40400, children MKT-40404.1 (the slot), MKT-40404.2 (the preview), MKT-40404.3 (the height)
- **What it does:** Sets what the preview shows and what happens with items that overlap.
- **Rules and edge cases:**
  - 1. A character has one head accessory id and one hand accessory id, so two hats never stack. The straw hat, hood and crown are built over the same hair cap and the head, and none of them hides the hair, so hair shows through the hood's open cone at the back (a reading).
  - 2. The hat's brim (radius 0.85 at y 1.95) is wider than the shoulders (the arms are at 0.48), and sits 0.2 above the head centre line of the hair at 1.9. The glasses and the eyes both sit at z about 0.35 to 0.39, so the frames sit on the face, which is right.
  - 3. The shop preview of a head or hand item always uses the apprentice (`char_apprentice`) with no `robeColor`. A person who owns the mage sees the hood on an indigo apprentice, and not on their own character. The preview is called more informative in its comment, but it is not the person's own look.
  - 4. The preview camera height is a fixed 2.4 for characters and accessories. The straw hat's crown reaches about 2.33 and the staff's gem about 1.9 plus its offset, so the hat fits and the staff fits with little margin. The mage hood tip reaches about 2.4 (centre 2.05, half height 0.35).
  - 5. The proposal: the preview takes the equipped character id and robe colour as inputs, so a person sees an item on their own character, and the frame height is computed from the bounding box of the built group and not from a constant.
  - 6. The preview for a character row (`char_`) uses no accessory, which is right.
  - 7. A test builds the preview for the hood with the mage equipped and expects the mage's robe colour.
- **Data:** none.
- **API and events:** none.
- **UI:** the shop item preview.
- **Repo placement:** `apps/web/src/lib/three/ItemPreview.ts`, `apps/web/src/lib/three/LowPolyCharacter.ts`.
- **Dependencies:** MKT-40403.
- **Acceptance:**
  - [ ] The preview wears the equipped character.
  - [ ] The frame comes from the bounding box.
  - [ ] The hood shows hair correctly.
  - [ ] No item is cut by the frame.
  - [ ] A test checks the robe colour.
- **Test plan:** unit (the preview robe for an equipped mage), manual script (open each head item with two different characters equipped).
- **Sources:** `apps/web/src/lib/three/ItemPreview.ts`, `apps/web/src/lib/three/LowPolyCharacter.ts`.
- **Baseline:** `[x]` the fixed apprentice, the constant 2.4 height and the single slots as read; `[ ]` the equipped character and a measured frame. The clipping and hair claims are readings of the numbers, not seen.
- **Arabic and RTL:** None. The preview does not mirror.
