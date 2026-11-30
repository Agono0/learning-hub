# 06.289 Page designer: a page whose own images the user holds back on a slow connection

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An image wider than its block is DSG-11700, a page opened on a larger screen is DSG-25800, and image data lives in `packages/db/src/repos/images.ts`.

### DSG-28900 A page whose own images the user holds back on a slow connection

- **Parent / sub-features:** child of DSG-11700, children DSG-28900.1 (the slow page), DSG-28900.2 (the reader), DSG-28900.3 (limits)
- **What it does:** Shows a page's own words before its pictures on a slow connection, and never leaves a reader staring at a blank screen while pictures load.
- **Rules and edge cases:**
  - 1. A page on a slow connection shows its words before its pictures, on the rule in DSG-11700.
  - 2. The app never holds the whole page back for its pictures, on the rule in DSG-28904.
  - 3. A reader on a slow connection sees where each picture will sit, on the rule in DSG-28900.
  - 4. The app never shifts the words when a picture arrives late, on the rule in DSG-28904.
  - 5. A user who sets a page to load pictures first sees them first, on the rule in DSG-28901.
  - 6. The app never counts a picture that has not loaded as one the user removed, on the rule in DSG-28902.
  - 7. A reader whose connection speeds up sees the pictures fill in without a reload, on the rule in DSG-28900.
- **Data:** the page's own blocks and their pictures.
- **API and events:** none.
- **UI:** the page; states: slow connection.
- **Repo placement:** `packages/db/src/repos/images.ts` for the page's own pictures.
- **Dependencies:** DSG-11700.
- **Acceptance:**
  - [ ] Words first.
  - [ ] Page not held back.
  - [ ] Place shown.
  - [ ] No shift on arrival.
  - [ ] No reload needed.
- **Test plan:** unit (slow path), manual script (open a picture heavy page on a throttled connection).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds the page's own pictures at commit 37105ab and no rule covers holding them back on a slow connection.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-28901 A page the user sets to load its pictures first

- **Parent / sub-features:** child of DSG-28900, children DSG-28901.1 (the pictures first page), DSG-28901.2 (the reader), DSG-28901.3 (limits)
- **What it does:** Lets a user put a page's own pictures ahead of its words on a slow connection, and never leaves the words blank while it does.
- **Rules and edge cases:**
  - 1. A page set to load pictures first shows them before the words, on the rule in DSG-28900.
  - 2. The app never leaves the words blank while the pictures load, on the rule in DSG-28904.
  - 3. A user who sets it sees the setting on the page's own settings, on the rule in DSG-28901.
  - 4. The app never applies that setting to the user's other pages, on the rule in DSG-28901.
  - 5. A reader sees the same order on every visit, on the rule in DSG-28900.
  - 6. The app never counts the setting as a change to the page's own blocks, on the rule in DSG-28904.
  - 7. A user who turns it off sees the words first again, on the rule in DSG-28901.
- **Data:** the page's own settings and pictures.
- **API and events:** none.
- **UI:** the page settings; states: pictures first.
- **Repo placement:** `packages/db/src/repos/images.ts` for the page's own pictures.
- **Dependencies:** DSG-28900.
- **Acceptance:**
  - [ ] Pictures first.
  - [ ] Words not blank.
  - [ ] Setting visible.
  - [ ] Other pages untouched.
  - [ ] Off restores words first.
- **Test plan:** unit (setting path), manual script (turn the setting on and open the page throttled).
- **Sources:** our design.
- **Baseline:** no rule covers a page the user sets to load its pictures first at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-28902 A picture that never arrives

- **Parent / sub-features:** child of DSG-28900, children DSG-28902.1 (the failed picture), DSG-28902.2 (the reader), DSG-28902.3 (limits)
- **What it does:** Shows a plain box where a picture did not arrive, and never shows a broken image mark to a reader.
- **Rules and edge cases:**
  - 1. A picture that fails shows a plain box of its own size, on the rule in DSG-28900.
  - 2. The app never shows a broken image mark to a reader, on the rule in DSG-28904.
  - 3. A reader can tap the box to try the picture again, on the rule in DSG-28902.
  - 4. The app never retries a failed picture on its own more than once, on the rule in DSG-28902.
  - 5. A user who edits the page sees which pictures failed, on the rule in DSG-28903.
  - 6. The app never counts a failed picture as one the user removed, on the rule in DSG-28904.
  - 7. A reader whose picture arrives on a retry sees it in the box without a shift, on the rule in DSG-28900.
- **Data:** the page's own pictures.
- **API and events:** none.
- **UI:** the page; states: picture failed.
- **Repo placement:** `packages/db/src/repos/images.ts` for the page's own pictures.
- **Dependencies:** DSG-28900.
- **Acceptance:**
  - [ ] Plain box shown.
  - [ ] No broken mark.
  - [ ] Retry by tap.
  - [ ] One automatic retry.
  - [ ] No shift on arrival.
- **Test plan:** unit (failure path), manual script (block one picture's own address and open the page).
- **Sources:** our design.
- **Baseline:** no rule covers a picture that never arrives at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-28903 A page a user opens to edit on a slow connection

- **Parent / sub-features:** child of DSG-28900, children DSG-28903.1 (the edit), DSG-28903.2 (the reader), DSG-28903.3 (limits)
- **What it does:** Lets a user edit a page's own words while its pictures are still loading, and never makes them wait for pictures to change a sentence.
- **Rules and edge cases:**
  - 1. A user on a slow connection can edit words before pictures load, on the rule in DSG-28900.
  - 2. The app never blocks the editor on a picture that has not arrived, on the rule in DSG-28904.
  - 3. A user who edits sees the picture boxes stay in place, on the rule in DSG-28903.
  - 4. The app never saves a page with a picture it has not checked, on the rule in DSG-28903.
  - 5. A reader sees the page as saved, whatever the user's connection was, on the rule in DSG-28900.
  - 6. The app never counts a slow edit as an offline edit, on the rule in DSG-28904.
  - 7. A user who saves with a failed picture sees it named in the save, on the rule in DSG-28902.
- **Data:** the page's own blocks and pictures.
- **API and events:** none.
- **UI:** the page editor; states: slow connection.
- **Repo placement:** `packages/db/src/repos/images.ts` for the page's own pictures.
- **Dependencies:** DSG-28900.
- **Acceptance:**
  - [ ] Words editable early.
  - [ ] Editor not blocked.
  - [ ] Boxes stay.
  - [ ] Failed pictures named.
  - [ ] Reader sees the saved page.
- **Test plan:** unit (slow edit path), manual script (edit a page while its pictures load slowly).
- **Sources:** our design.
- **Baseline:** no rule covers a page a user opens to edit on a slow connection at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-28904 What a slow connection never changes

- **Parent / sub-features:** child of DSG-28900, children DSG-28904.1 (the limits), DSG-28904.2 (the reader), DSG-28904.3 (limits)
- **What it does:** Keeps a slow connection a fact about the network, and never a change to the page the user made.
- **Rules and edge cases:**
  - 1. A slow connection never changes the page's own blocks or their order, on the rule in DSG-28500.
  - 2. A slow connection never changes a picture's own file or crop, on the rule in DSG-6400.
  - 3. A slow connection never changes the page's own title, on the rule in DSG-28904.
  - 4. A slow connection never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A slow connection never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A slow connection never changes a printed copy of the page, on the rule in DSG-24300.
  - 7. A slow connection never changes what the app stores about the reader, on the rule in DSG-28904.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any connection.
- **Repo placement:** `packages/db/src/repos/images.ts` for the page's own pictures.
- **Dependencies:** DSG-28900.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Pictures kept.
  - [ ] Title kept.
  - [ ] Search unchanged.
  - [ ] Print unchanged.
- **Test plan:** unit (no stored change), manual script (open the same page fast and slow and compare).
- **Sources:** our design.
- **Baseline:** no rule covers what a slow connection never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.
