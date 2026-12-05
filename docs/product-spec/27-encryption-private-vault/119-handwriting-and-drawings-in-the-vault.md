# 27.119 Handwriting and drawings in the vault

**Status:** reachable - `packages/core/src/reading/ink-rtl.ts` exists and the import graph reaches it; `packages/core/tests/ink-rtl.test.ts` imports it; not driven in a browser.

Ink holds shape and speed of a hand. These entries say how ink is kept and what it can reveal.

### ENC-1148 Ink is encrypted stroke by stroke

- **Parent / sub-features:** children ENC-1149, ENC-1150, ENC-1151, ENC-1155
- **What it does:** A drawing in the vault is stored as encrypted stroke batches and not as an image alone.
- **Rules and edge cases:**
  - 1. A batch holds up to 100 strokes, our number, and has its own nonce.
  - 2. The vault holds the strokes and a rendered preview, both encrypted.
  - 3. A test asserts that no plain strokes reach disk.
  - 4. A pen pressure value is part of the stroke data.
  - 5. Undo history is memory only.
  - 6. A drawing cannot start while the vault is locked.
  - 7. The limits say that stroke timing can identify a person.
- **Data:** encrypted stroke batches.
- **API and events:** drawing saved event.
- **UI:** The canvas.
- **Repo placement:** `packages/core/src/vault/ink.ts` (new).
- **Dependencies:** ENC-560, ENC-1149, ENC-1150, ENC-1151, ENC-1155
- **Acceptance:**
  - [ ] Batches are encrypted.
  - [ ] Strokes and preview are stored.
  - [ ] The disk test exists.
  - [ ] Pressure is stored.
  - [ ] Undo is memory only.
  - [ ] The vault must be open.
  - [ ] The timing limit is stated.
- **Test plan:** a stroke test, a disk test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` stroke data exists for reading pages only: `strokesForDirection` at `packages/core/src/reading/ink-rtl.ts:67` carries a page's stroke points across a direction flip. That covers stroke arrays as page data; the entry adds encrypted stroke batches as the stored form of a vault drawing. `packages/core/src/vault/ink.ts` is absent and no ink is stored in the vault.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1149 Dropping timing data

- **Parent / sub-features:** parent ENC-1148
- **What it does:** The vault can store strokes without timing so that a drawing carries no hand rhythm.
- **Rules and edge cases:**
  - 1. Timing off is a setting per item and the default for shared drawings.
  - 2. Strokes keep order and shape.
  - 3. A test asserts that a stored stroke has no timestamp when timing is off.
  - 4. Replay needs timing and is off when timing is off.
  - 5. A change of the setting rewrites strokes in one step.
  - 6. The limits say that shape alone can still identify a hand.
- **Data:** a timing flag.
- **API and events:** timing changed event.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/vault/ink.ts` (new).
- **Dependencies:** ENC-1148
- **Acceptance:**
  - [ ] Timing is optional.
  - [ ] Order and shape stay.
  - [ ] The test exists.
  - [ ] Replay is off without timing.
  - [ ] Changes rewrite strokes.
  - [ ] The shape limit is stated.
- **Test plan:** a timing test, a replay test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: strokes carry no timing field today and nothing drops one.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1150 Handwriting recognition

- **Parent / sub-features:** parent ENC-1148
- **What it does:** Recognition runs on the device and stores text encrypted if the person asks.
- **Rules and edge cases:**
  - 1. Recognition is opt in.
  - 2. No stroke leaves the device.
  - 3. A test asserts that no network call carries strokes.
  - 4. The text is a field with a mask option.
  - 5. A person can delete the text and keep the ink.
  - 6. The limits say that recognition can be wrong for some hands.
- **Data:** an encrypted text field.
- **API and events:** recognised event.
- **UI:** The switch.
- **Repo placement:** `packages/core/src/vault/ink.ts` (new).
- **Dependencies:** ENC-1148
- **Acceptance:**
  - [ ] Recognition is opt in.
  - [ ] Strokes stay local.
  - [ ] The test exists.
  - [ ] A mask option exists.
  - [ ] The text can be deleted.
  - [ ] The wrong limit is stated.
- **Test plan:** a network test, a delete test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no handwriting recognition.
- **Arabic and RTL:** Recognition supports Arabic handwriting where the platform allows.

### ENC-1151 Exporting a drawing

- **Parent / sub-features:** parent ENC-1148
- **What it does:** An export is an image or a PDF the person picks, and the export strips timing and pressure.
- **Rules and edge cases:**
  - 1. An export holds shape only.
  - 2. The export confirm says that the file is outside the vault.
  - 3. A test asserts that an exported file has no pressure data.
  - 4. A vector export keeps stroke paths and no timing.
  - 5. The log holds a count and not the drawing.
  - 6. The limits say that a vector can still show a hand.
- **Data:** none.
- **API and events:** drawing exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/vault/ink.ts` (new).
- **Dependencies:** ENC-1148
- **Acceptance:**
  - [ ] Exports hold shape.
  - [ ] A confirm says outside.
  - [ ] The test exists.
  - [ ] Vectors drop timing.
  - [ ] The log has a count.
  - [ ] The hand limit is stated.
- **Test plan:** an export test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` vault export exists: `buildVaultArchive` at `packages/core/src/vault/export.ts:130`. It covers a whole-vault archive of notes; the entry adds an image or PDF export of one drawing with timing and pressure stripped.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1152 Pen devices

- **Parent / sub-features:** parent ENC-1148
- **What it does:** A connected pen sends data only to the app and its data is treated as ink.
- **Rules and edge cases:**
  - 1. The app does not forward pen data to other apps.
  - 2. Pen buttons run local actions only.
  - 3. A test asserts that no pen event is logged with stroke data.
  - 4. A pen paired to a shared device is forgotten at sign out.
  - 5. The pen's name is not stored in the item.
  - 6. The limits say that a pen maker's driver is outside the vault.
- **Data:** none.
- **API and events:** pen connected event.
- **UI:** The pen settings.
- **Repo placement:** `packages/core/src/vault/ink.ts` (new).
- **Dependencies:** ENC-1148
- **Acceptance:**
  - [ ] Pen data stays in the app.
  - [ ] Buttons are local.
  - [ ] The log test exists.
  - [ ] Shared devices forget pens.
  - [ ] Names are not stored.
  - [ ] The driver limit is stated.
- **Test plan:** a pen test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no pen input path and no pressure handling.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1153 Collaborating on ink

- **Parent / sub-features:** parent ENC-1148
- **What it does:** Two people can draw on one vault drawing through wrapped keys and merged batches.
- **Rules and edge cases:**
  - 1. Each person writes their own batches.
  - 2. Batches merge by order id and not by clock.
  - 3. A test asserts that two batches merge without loss.
  - 4. A removed person's batches stay and carry their label as of removal.
  - 5. A person can erase their own strokes and the owner can erase any.
  - 6. The limits say that a merge can look odd when strokes overlap.
- **Data:** a batch author id.
- **API and events:** batches merged event.
- **UI:** The canvas.
- **Repo placement:** `packages/core/src/vault/ink.ts` (new).
- **Dependencies:** ENC-1148, PRM-1130
- **Acceptance:**
  - [ ] Each person writes batches.
  - [ ] Order ids merge.
  - [ ] The merge test exists.
  - [ ] Removed labels stay.
  - [ ] Erase rights are set.
  - [ ] The overlap limit is stated.
- **Test plan:** a merge test, an erase test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no collaboration on vault content; the same gap is owed in file 115.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1154 Large canvases

- **Parent / sub-features:** parent ENC-1148
- **What it does:** A canvas has a size cap and loads tiles on demand to keep memory low.
- **Rules and edge cases:**
  - 1. The cap is 20,000 by 20,000 units, our number.
  - 2. Tiles load as needed and drop when off screen.
  - 3. A test asserts that memory stays under a stated bound on a large canvas.
  - 4. A cap breach asks the person to start a new canvas.
  - 5. The tile store is encrypted.
  - 6. The limits say that a large canvas is slower on old devices.
- **Data:** tile blobs.
- **API and events:** none.
- **UI:** The canvas.
- **Repo placement:** `packages/core/src/vault/ink.ts` (new).
- **Dependencies:** ENC-1148
- **Acceptance:**
  - [ ] The cap is stated.
  - [ ] Tiles load on demand.
  - [ ] The memory test exists.
  - [ ] A breach asks.
  - [ ] Tiles are encrypted.
  - [ ] The speed limit is stated.
- **Test plan:** a memory test, a tile test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no canvas and no tile loader.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1155 What this cannot promise

- **Parent / sub-features:** parent ENC-1148
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. Ink cannot hide how a hand moves when timing is kept.
  - 2. Ink cannot hide a hand shape in an export.
  - 3. Ink cannot make recognition right.
  - 4. Ink cannot stop a screenshot.
  - 5. Ink cannot control a pen driver.
  - 6. Ink cannot remove strokes already seen.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/ink.ts` (new).
- **Dependencies:** ENC-1148
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
