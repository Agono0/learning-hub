# 07.399 Design marketplace: the item preview stage that rebuilds and leaks

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The stage is `ItemPreviewStage` and `buildPreviewItem` in `apps/web/src/lib/three/ItemPreview.ts` (330 lines). The modal is `apps/web/src/ui/ItemPreviewModal.tsx` (179 lines), opened from `apps/web/app/world/page.tsx` with `previewItem` state. The companion model is `397-eight-companions-that-share-one-brown-coat.md` (MKT-39702 covers its own dispose), the world page load is `398-the-world-page-load-the-ticker-and-a-heartbeat-count-frozen-at-start.md`, and the purchase and equip flows are MKT-38700 and MKT-39000. This file covers the preview itself. All claims are a reading of the code and nothing was run.

### MKT-39900 A modal that builds a new 3D stage whenever its parent redraws

- **Parent / sub-features:** child of MKT-38900, children MKT-39900.1 (the effect), MKT-39900.2 (the callback), MKT-39900.3 (the context)
- **What it does:** Sets when the preview stage is built, since the effect depends on the close callback.
- **Rules and edge cases:**
  - 1. The effect in `ItemPreviewModal` has the dependency list `[item, onClose]`. Its cleanup disposes the stage, and its body builds a new one on the canvas.
  - 2. The world page passes `onClose={() => setPreviewItem(null)}`, a new function on each render of the page. Any state change in the page (the timer tick each second while a block runs, a purchase, a toast) re-runs the effect, tears the stage down and builds another.
  - 3. Each rebuild creates a new WebGL renderer on the same canvas, and the item is built again. The person sees the turntable restart with the welcome spin, and a model that the person had turned snaps back.
  - 4. `renderer.dispose()` frees the renderer's own resources and does not release the browser's GPU context. Browsers keep a small number of live contexts (often 16) and warn and drop the oldest past that. Whether this app reaches it was not measured.
  - 5. The callback is held in a ref and read in the key handler, and the effect depends on `item` alone.
  - 6. The stage is built once per opened item. A test re-renders the parent five times with the modal open and counts renderers made.
  - 7. A timer that runs while the modal is open is allowed. The turntable is not rebuilt by it.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the preview modal on the world page.
- **Repo placement:** `apps/web/src/ui/ItemPreviewModal.tsx`, `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-38900.
- **Acceptance:**
  - [ ] A parent redraw does not rebuild the stage.
  - [ ] The close callback is read from a ref.
  - [ ] The turntable keeps its angle.
  - [ ] A test counts one renderer for five redraws.
  - [ ] The context is released on close.
- **Test plan:** component test (a counting stub for the stage, five parent renders), manual script (start a block, open a preview, watch it for ten seconds).
- **Sources:** `apps/web/src/ui/ItemPreviewModal.tsx`, `apps/web/src/lib/three/ItemPreview.ts`, `apps/web/app/world/page.tsx`.
- **Baseline:** `[x]` the dependency list, the inline close callback in the page and the dispose body as read; `[ ]` a ref for the callback, a context release (for example `forceContextLoss`) and any measure of live contexts.
- **Arabic and RTL:** None. The viewport has no text.

### MKT-39901 A dispose that leaves most of the stage behind

- **Parent / sub-features:** child of MKT-39900, children MKT-39901.1 (the stage), MKT-39901.2 (the items), MKT-39901.3 (the shadow)
- **What it does:** Sets what closing the stage must free.
- **Rules and edge cases:**
  - 1. `dispose` cancels the animation frame, removes the three input listeners, disposes the current item through its own function and disposes the renderer. It does not dispose the pedestal, the contact disc, the glow ring or their geometry and materials, and does not free the key light's shadow map.
  - 2. Each item kind returns its own dispose or none. Decor and timers return one. Characters (`char_`, `head_`, `hand_`), trees (`tree_`) and companions (`comp_`) return none, and the character instance type has no dispose at all.
  - 3. So closing a preview of a character, a tree or a companion leaves its meshes, geometry and materials for the garbage collector, which does not free the GPU copy until the context goes.
  - 4. `setItem` has the same gap when the item changes inside one stage, since it calls the old item's optional dispose.
  - 5. The fallback crystal (an unknown id) has no dispose either, and its geometry and material are built on every call.
  - 6. Every item kind returns a dispose, built by one helper that walks the object tree and frees geometry and materials.
  - 7. A test opens and closes twenty previews and compares the renderer's geometry and texture counts before and after.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/three/ItemPreview.ts`, `apps/web/src/lib/three/LowPolyCharacter.ts`.
- **Dependencies:** MKT-39900, MKT-39702.
- **Acceptance:**
  - [ ] The stage frees its own meshes.
  - [ ] Every item kind has a dispose.
  - [ ] A walk helper frees the tree of an object.
  - [ ] `setItem` frees the old item.
  - [ ] A test compares counts after twenty previews.
- **Test plan:** unit (spy on dispose for each item prefix), manual script (open twenty previews, read the renderer info).
- **Sources:** `apps/web/src/lib/three/ItemPreview.ts`, `apps/web/src/lib/three/LowPolyCharacter.ts`.
- **Baseline:** `[x]` the body of `dispose`, the optional dispose in the item type and the three kinds that return none as read; `[ ]` a walk helper and any count test.
- **Arabic and RTL:** None.

### MKT-39902 A drag that can get stuck on

- **Parent / sub-features:** child of MKT-39900, children MKT-39902.1 (the events), MKT-39902.2 (the spin), MKT-39902.3 (touch)
- **What it does:** Sets how the turntable reacts to a pointer, including when the pointer is taken away.
- **Rules and edge cases:**
  - 1. The stage listens for `pointerdown` on the canvas and for `pointermove` and `pointerup` on the window. It has no `pointercancel` listener.
  - 2. When the browser takes over a touch (a system gesture or a call), it sends a cancel and no up. The flag `dragging` stays true, the automatic spin stops, and the next move over the page turns the model without a press.
  - 3. The canvas has the `touch-none` class, so a drag on it does not scroll the page, and a swipe that begins elsewhere and moves over the canvas is not captured.
  - 4. Drag turns the model by 0.012 radians per pixel and sets the spin to 1.4 times the last step, so a hard flick spins fast and eases back to 0.45 radians per second at a rate of 1.8 per second.
  - 5. A cancel clears the flag, the same as an up.
  - 6. Keyboard users have no way to turn the model, and the label says "Drag to spin". Arrow keys turn it and the label says so (a spec rule).
  - 7. A reduced motion setting stops the automatic spin and the welcome flourish (the world scene rule is in MKT-39603).
- **Data:** none.
- **API and events:** none.
- **UI:** the viewport and the "Drag to spin" label.
- **Repo placement:** `apps/web/src/lib/three/ItemPreview.ts`.
- **Dependencies:** MKT-39900.
- **Acceptance:**
  - [ ] A cancel clears the drag.
  - [ ] Arrow keys turn the model.
  - [ ] Reduced motion stops the spin.
  - [ ] The flick numbers are stated.
  - [ ] The label names the keys.
- **Test plan:** unit (dispatch a down, a cancel and a move), manual script on a touch device (start a drag and trigger a system gesture).
- **Sources:** `apps/web/src/lib/three/ItemPreview.ts`, `apps/web/src/ui/ItemPreviewModal.tsx`.
- **Baseline:** `[x]` the three listeners, the missing cancel, the `touch-none` class and the spin numbers as read; `[ ]` a cancel handler, key control and a reduced motion rule.
- **Arabic and RTL:** None. The label is translated and the drag direction is not mirrored.

### MKT-39903 Framing that is a fixed number for each kind of item

- **Parent / sub-features:** child of MKT-39900, children MKT-39903.1 (the height), MKT-39903.2 (the camera), MKT-39903.3 (the fallback)
- **What it does:** Sets how the camera frames each item.
- **Rules and edge cases:**
  - 1. The stage reads one `height` per item and places the camera at a distance of 4.4 plus 0.85 times that height, at 0.42 of the height up, looking at 0.38 of the height. The numbers are fixed in the code.
  - 2. The heights are set by hand: characters and accessories 2.4, decor 4.2, timers 3.6, trees 4.6, companions 2.0 and the fallback 2. They are not measured from the model.
  - 3. A tall decor piece (a lantern post) or a wide one (a bridge) may leave the frame or look small. The wide ones were not viewed.
  - 4. A hand accessory is shown on the scholar at the same framing as a hat, so a small tool in the hand is a small detail in a 2.4 unit frame.
  - 5. The height comes from the bounding box of the built object, with a floor and a cap.
  - 6. The camera is set on every frame. It does not change after the first, so the cost is small and the code can set it once per item.
  - 7. An unknown id shows a spinning grey crystal and no message, so a catalog row with a wrong id looks like a placeholder (MKT-39701 covers the companion version of this).
- **Data:** the per kind heights.
- **API and events:** none.
- **UI:** the viewport.
- **Repo placement:** `apps/web/src/lib/three/ItemPreview.ts`.
- **Dependencies:** MKT-39902.
- **Acceptance:**
  - [ ] Height comes from the object's bounds.
  - [ ] A tall or wide item fits the frame.
  - [ ] A hand item is framed closer.
  - [ ] The camera is set once per item.
  - [ ] An unknown id shows a note.
- **Test plan:** unit (bounds of each catalog item), manual script (view each decor item and take a picture).
- **Sources:** `apps/web/src/lib/three/ItemPreview.ts`.
- **Baseline:** `[x]` the fixed heights, the camera formula, its per frame update and the crystal fallback as read; `[ ]` bounds based framing and an unknown id note. No render of any item was made.
- **Arabic and RTL:** None.

### MKT-39904 Limits of the preview modal

- **Parent / sub-features:** child of MKT-39903, children MKT-39904.1 (the dialog), MKT-39904.2 (the buttons), MKT-39904.3 (scope)
- **What it does:** Holds the limits of the modal around the viewport.
- **Rules and edge cases:**
  - 1. The modal is a `dialog` with `aria-modal` and an Escape key handler. It does not move focus into the dialog or hold it there, and does not give focus back on close (no code for it was found in the file).
  - 2. A click on the dark backdrop closes it, and a click inside does not.
  - 3. The buttons come from three flags the page passes in: equipped, unlocked and can afford. The buy button is disabled with "Not enough coins" when the balance is short.
  - 4. A buy that is in flight has no pending state in the modal, so a second click is possible, and the server's own checks decide (MKT-38700).
  - 5. The modal does not check that the item is for a category the person can use (MKT-39000 covers the slot rules on the route).
  - 6. The viewport is 256 pixels high on small screens and 288 on larger ones.
  - 7. The stage needs WebGL. If the context cannot be made, the constructor may throw inside the effect, and what the page shows then was not read (unverified).
- **Data:** none.
- **API and events:** none new.
- **UI:** the modal.
- **Repo placement:** `apps/web/src/ui/ItemPreviewModal.tsx`.
- **Dependencies:** MKT-39903.
- **Acceptance:**
  - [ ] Focus moves in and returns on close.
  - [ ] A buy shows a pending state.
  - [ ] A missing WebGL shows a flat picture.
  - [ ] The backdrop click is stated.
  - [ ] Flags come from the page and are not recomputed.
- **Test plan:** component test (focus, a double click on buy), manual script (disable WebGL in the browser and open a preview).
- **Sources:** `apps/web/src/ui/ItemPreviewModal.tsx`.
- **Baseline:** `[x]` the dialog role, the Escape and backdrop closes, the three flags and the disabled buy as read; `[ ]` focus handling, a pending state and a WebGL fallback.
- **Arabic and RTL:** The "Drag to spin" label sits at the start side. The price text uses locale digits.
