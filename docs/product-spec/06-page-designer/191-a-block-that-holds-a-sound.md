# 06.191 Page designer: a block that holds a sound

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The list of block kinds is DSG-8800 and a block that holds a video is DSG-18500. Blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-19100 A block that holds a sound

- **Parent / sub-features:** child of DSG-8800, children DSG-19100.1 (the block), DSG-19100.2 (the reader), DSG-19100.3 (limits)
- **What it does:** Keeps a sound in a block still until the reader starts it.
- **Rules and edge cases:**
  - 1. A sound block shows a control to start it and its own length and the app never plays it on its own.
  - 2. The app plays the sound when the reader starts it and the app never starts it for a scroll.
  - 3. The app stops the sound when the reader leaves the page.
  - 4. The app keeps the block's own place and its own caption, on the rule in DSG-15500.
  - 5. The app never loads the sound before the reader opens the page.
  - 6. The app never shows a line about a sound.
  - 7. A sound the reader may not hear shows one line and the app never leaves a control that does nothing, on the rule in DSG-4200.
- **Data:** the block and the sound's own address.
- **API and events:** none.
- **UI:** the sound block; states: still, playing.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-8800, DSG-18500, DSG-15500.
- **Acceptance:**
  - [ ] Control shown.
  - [ ] Starts only by the reader.
  - [ ] Stops on leaving.
  - [ ] Caption kept.
  - [ ] No dead control.
- **Test plan:** unit (sound block render), manual script (open a page with a sound block and start it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds blocks at commit 37105ab and no rule covers a block that holds a sound.
- **Arabic and RTL:** The block keeps the page's own direction and its control sits at the block's own side.

### DSG-19101 Two sound blocks on one page

- **Parent / sub-features:** child of DSG-19100, children DSG-19101.1 (the second sound), DSG-19101.2 (the first), DSG-19101.3 (limits)
- **What it does:** Keeps two sounds on a page from playing over each other.
- **Rules and edge cases:**
  - 1. A reader who starts a second sound stops the first and the app never plays both at once.
  - 2. The app keeps the first sound's own place in the block where it stopped.
  - 3. The app never starts a second sound on its own.
  - 4. The app keeps each block's own length apart.
  - 5. The app never shows a line about two sounds.
  - 6. The app keeps the page's own other blocks readable while a sound plays.
  - 7. A reader who starts the first sound again hears it from its own beginning.
- **Data:** none.
- **API and events:** none.
- **UI:** the sound block; states: playing, stopped by another.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19100.
- **Acceptance:**
  - [ ] First sound stops.
  - [ ] Never both at once.
  - [ ] Other blocks readable.
  - [ ] Restart from the beginning.
  - [ ] No line shown.
- **Test plan:** unit (one sound at a time), manual script (start two sound blocks in a row).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two sound blocks on one page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19102 A sound block a guest prints

- **Parent / sub-features:** child of DSG-19100, children DSG-19102.1 (the sheet), DSG-19102.2 (the block), DSG-19102.3 (limits)
- **What it does:** Keeps a printed page honest about a sound it cannot print.
- **Rules and edge cases:**
  - 1. A sound block on a printed sheet shows its caption and its own length in words and the app never prints a control, on the rule in DSG-9500.
  - 2. The app never prints the sound's own address.
  - 3. The app keeps the block's own place on the sheet, on the rule in DSG-17700.
  - 4. The app never prints a line about a sound.
  - 5. The app keeps the page's own other blocks in order.
  - 6. The app never shows a picture of a control on the sheet.
  - 7. A page printed twice gives the same words for the sound.
- **Data:** none.
- **API and events:** none.
- **UI:** the print view; states: sound block.
- **Repo placement:** web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-19100, DSG-9500, DSG-17700.
- **Acceptance:**
  - [ ] Caption printed.
  - [ ] Length in words.
  - [ ] No address printed.
  - [ ] No control printed.
  - [ ] Same words twice.
- **Test plan:** unit (print styles), manual script (print a page with a sound block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a sound block on a printed sheet at commit 37105ab.
- **Arabic and RTL:** The words follow the block's direction.

### DSG-19103 A sound block whose address stops working

- **Parent / sub-features:** child of DSG-19100, children DSG-19103.1 (the address), DSG-19103.2 (the block), DSG-19103.3 (limits)
- **What it does:** Keeps a dead sound from taking the page's other blocks down with it.
- **Rules and edge cases:**
  - 1. A sound whose address stops working shows one line in its own block and the app never shows a control that does nothing.
  - 2. The app keeps the page's other blocks readable.
  - 3. The app never fetches the sound from another service to fix it.
  - 4. The app keeps the block's own caption.
  - 5. The app never shows a line about a network.
  - 6. The app keeps the block's own place so the user can replace the sound.
  - 7. A sound that fails twice on one page shows the line for that reader from then on.
- **Data:** none.
- **API and events:** none.
- **UI:** the sound block; states: works, dead.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19100.
- **Acceptance:**
  - [ ] One line in the block.
  - [ ] Other blocks readable.
  - [ ] Caption kept.
  - [ ] Place kept.
  - [ ] Line stays after two failures.
- **Test plan:** unit (dead sound), manual script (point a sound block at an address that does not resolve).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a sound whose address stops working at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19104 What a sound block never does

- **Parent / sub-features:** child of DSG-19100, children DSG-19104.1 (no autoplay), DSG-19104.2 (no report), DSG-19104.3 (limits)
- **What it does:** Keeps a sound from playing by itself, leaving the app or reporting a reader.
- **Rules and edge cases:**
  - 1. A sound block never plays on its own, in a list or in a preview.
  - 2. The app never plays a sound at full volume when the reader's own volume is lower.
  - 3. The app never reports how much of a sound a reader heard.
  - 4. The app never sends a reader to another app to hear it.
  - 5. The app never keeps a sound playing after the reader leaves the page.
  - 6. The app never counts a sound block as a video, on the rule in DSG-18500.
  - 7. The help states in one sentence that a sound plays only when the reader starts it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-19100, DSG-18500.
- **Acceptance:**
  - [ ] No autoplay.
  - [ ] Reader's volume respected.
  - [ ] Nothing reported.
  - [ ] Stays in the app.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a page with a sound block and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a sound block may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
