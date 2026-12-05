# 07.388 Design marketplace: the preview window for a coin item

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The window is `ItemPreviewModal` in `apps/web/src/ui/ItemPreviewModal.tsx`, which draws a 3D stage from `ItemPreviewStage` in `apps/web/src/lib/three/ItemPreview.ts`, and the world page opens it at `apps/web/app/world/page.tsx`. The charge behind the buy button is MKT-38700, and the general preview rules are 07.24.

### MKT-38800 A preview that is rebuilt on every page update

- **Parent / sub-features:** child of MKT-38700, children MKT-38800.1 (the effect), MKT-38800.2 (the page), MKT-38800.3 (limits)
- **What it does:** Records that the stage effect lists `onClose` as a dependency and the world page passes a new arrow each render, and sets the rule that an open preview keeps one stage until its item changes.
- **Rules and edge cases:**
  - 1. A balance refresh or any parent update while the window is open does not rebuild the stage.
  - 2. The stage is rebuilt only when the item id changes or the window closes.
  - 3. The app never creates a second WebGL renderer for an item that is already on screen.
  - 4. The close handler is held in a ref or is stable, so the effect does not depend on it.
  - 5. A reader who has spun the item keeps its angle through a balance update.
  - 6. Closing the window disposes the stage once, and a reopen builds a fresh one.
  - 7. A test counts stage constructions across three parent renders and finds one.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the preview window; states: open, spun.
- **Repo placement:** `apps/web/src/ui/ItemPreviewModal.tsx` for the `useEffect` dependency list.
- **Dependencies:** MKT-38700.
- **Acceptance:**
  - [ ] No rebuild on update.
  - [ ] Rebuild on item change only.
  - [ ] One renderer per view.
  - [ ] Stable close handler.
  - [ ] Angle kept.
- **Test plan:** component test (render the modal three times with new handlers and count constructions), manual script (open an item and buy another while it spins).
- **Sources:** `apps/web/src/ui/ItemPreviewModal.tsx`, `apps/web/app/world/page.tsx`.
- **Baseline:** `[ ]` the effect depends on `[item, onClose]` and the page passes `onClose={() => setPreviewItem(null)}`, a new function each render, so each parent render disposes and rebuilds the stage at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38801 A device with no 3D support

- **Parent / sub-features:** child of MKT-38800, children MKT-38801.1 (the fallback), MKT-38801.2 (the reader), MKT-38801.3 (limits)
- **What it does:** Records that the stage constructor creates a `THREE.WebGLRenderer` with no guard, and sets what the window shows when that fails.
- **Rules and edge cases:**
  - 1. A failed renderer shows a flat picture area with the item name and a line that 3D is not available.
  - 2. The buy and equip buttons and the price stay usable with no 3D.
  - 3. The app never lets a failed stage close the whole world page.
  - 4. The failure is caught where the stage is made, in the effect.
  - 5. The line is shown once and is not an error banner.
  - 6. A reader on a device without 3D can still read the rarity and the description.
  - 7. A test makes the constructor throw and finds the window still open.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the preview window; states: no 3D.
- **Repo placement:** `apps/web/src/ui/ItemPreviewModal.tsx` and `apps/web/src/lib/three/ItemPreview.ts`.
- **Dependencies:** MKT-38800.
- **Acceptance:**
  - [ ] Flat area shown.
  - [ ] Buttons work.
  - [ ] Page survives.
  - [ ] Caught in the effect.
  - [ ] One quiet line.
- **Test plan:** component test (mock a throwing constructor), manual script (open the window with 3D switched off in the browser).
- **Sources:** `apps/web/src/lib/three/ItemPreview.ts`, `apps/web/src/ui/ItemPreviewModal.tsx`.
- **Baseline:** `[ ]` `new ItemPreviewStage(...)` runs inside the effect with no `try` or `catch`, and whether an error boundary above the world page catches the throw was not checked and is unverified at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-38802 The buy button for a free item

- **Parent / sub-features:** child of MKT-38700, children MKT-38802.1 (the label), MKT-38802.2 (the state), MKT-38802.3 (limits)
- **What it does:** Records that the price line shows Free for zero while the button would read Buy for 0, and sets one rule for what a zero-price item offers.
- **Rules and edge cases:**
  - 1. An item priced at zero is not shown with a buy button, on the rule in MKT-38703.
  - 2. A free item that is not unlocked is shown as included, with equip if the category allows it.
  - 3. The price line and the button never disagree about whether the item costs coins.
  - 4. An unaffordable item shows Not enough coins, and the number short is shown beside it, on the rule in MKT-38702.
  - 5. A bought item turns the button into Equip without closing the window.
  - 6. The category word has its underscore replaced by a space and is translated.
  - 7. A test renders a zero-price item and finds no Buy label.
- **Data:** the item's price and the avatar's unlocked lists.
- **API and events:** none.
- **UI:** the preview window; states: free, can buy, cannot afford, owned, equipped.
- **Repo placement:** `apps/web/src/ui/ItemPreviewModal.tsx` for the button block.
- **Dependencies:** MKT-38800.
- **Acceptance:**
  - [ ] No Buy for zero.
  - [ ] Included shown.
  - [ ] Price and button agree.
  - [ ] Shortfall shown.
  - [ ] Turns to Equip.
- **Test plan:** component test (price 0, price above balance, owned, equipped), manual script (open one item of each state).
- **Sources:** `apps/web/src/ui/ItemPreviewModal.tsx`, `apps/web/app/world/page.tsx`.
- **Baseline:** `[x]` the price line shows `Free` when `priceCoins === 0` and the button reads Not enough coins when `canAfford` is false; `[ ]` an unlocked-false zero-price item would still get `Buy for 0` at commit 37105ab.
- **Arabic and RTL:** The coin count uses the reader's digits.

### MKT-38803 Closing, focus and the rarity cue

- **Parent / sub-features:** child of MKT-38800, children MKT-38803.1 (the keys), MKT-38803.2 (the focus), MKT-38803.3 (limits)
- **What it does:** Records what the window does for the keyboard and for color, and sets what is missing.
- **Rules and edge cases:**
  - 1. Escape and a press on the dim backdrop close the window, as they do now, and the close button has a label.
  - 2. Focus moves into the window when it opens, stays inside while it is open and returns to the card that opened it.
  - 3. The 3D view can be turned with the arrow keys as well as by dragging.
  - 4. The rarity is a word in the badge, never color alone, since rare and common share the neutral tone.
  - 5. The window's label names the item, and the label is translated.
  - 6. A reader who prefers reduced motion gets a still view with a turn button instead of the slow showroom spin.
  - 7. The line about the spin settling is hidden when the spin is off.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the preview window; states: focused, reduced motion.
- **Repo placement:** `apps/web/src/ui/ItemPreviewModal.tsx` and `apps/web/src/lib/three/ItemPreview.ts`.
- **Dependencies:** MKT-38800.
- **Acceptance:**
  - [ ] Escape and backdrop close.
  - [ ] Focus trapped and returned.
  - [ ] Arrow keys turn it.
  - [ ] Word as well as color.
  - [ ] Reduced motion honored.
- **Test plan:** component test (Escape, focus after open and close), manual script (tab through the window, then set reduced motion).
- **Sources:** `apps/web/src/ui/ItemPreviewModal.tsx`, `apps/web/src/lib/three/ItemPreview.ts`.
- **Baseline:** `[x]` Escape and the backdrop click call `onClose`, the dialog has `role="dialog"`, `aria-modal` and an item label, and the close button has a label; `[ ]` no focus move or trap is in the file, only a pointer drag is described, and no reduced-motion check was found in `ItemPreview.ts` at commit 37105ab.
- **Arabic and RTL:** The dialog label and the hints are translated; the 3D view is not mirrored.

### MKT-38804 Limits of the preview window

- **Parent / sub-features:** child of MKT-38800, children MKT-38804.1 (the limits), MKT-38804.2 (the reader), MKT-38804.3 (checks)
- **What it does:** Holds the limits for the preview window, and never lets a preview change what a reader owns.
- **Rules and edge cases:**
  - 1. Opening or spinning a preview writes nothing to the ledger or the avatar.
  - 2. An unknown rarity word falls back to the common glow, as the ring lookup does now.
  - 3. The window shows the item the page passed and never reloads the catalog itself.
  - 4. Only the buy and equip buttons change what the reader owns, and each calls the page.
  - 5. A second window never opens on top of the first.
  - 6. The stage uses a pixel ratio capped at 2, as the constructor sets, to protect small devices.
  - 7. A reader who reports a slow preview finds the pixel ratio and the shadow size in one place.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the preview window.
- **Repo placement:** `apps/web/src/ui/ItemPreviewModal.tsx` and `apps/web/src/lib/three/ItemPreview.ts`.
- **Dependencies:** MKT-38800.
- **Acceptance:**
  - [ ] No writes from a preview.
  - [ ] Unknown rarity falls back.
  - [ ] Page owns the data.
  - [ ] One window.
  - [ ] Settings in one place.
- **Test plan:** component test (open an item with rarity `mythic`), manual script (open, spin and close, then read the ledger).
- **Sources:** `apps/web/src/ui/ItemPreviewModal.tsx`, `apps/web/src/lib/three/ItemPreview.ts`.
- **Baseline:** `[x]` `RARITY_RING[item.rarity] ?? RARITY_RING.common` is the fallback and the constructor sets `Math.min(window.devicePixelRatio, 2)` with a 1024 shadow map at commit 37105ab.
- **Arabic and RTL:** Direction independent.
