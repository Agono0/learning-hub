# 06.99 Page designer: a link inside a block

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/` and `apps/web/src/lib/plugins.ts`. Formatting inside a block is DSG-8700; a block copied to another page is DSG-9400.

### DSG-10000 Pasting a link into a block

- **Parent / sub-features:** child of DSG-8700, children DSG-10000.1 (the link), DSG-10000.2 (what is shown), DSG-10000.3 (limits)
- **What it does:** Turns a pasted web address into a link whose words the user can edit, without the app fetching the page.
- **Rules and edge cases:**
  - 1. A pasted web address becomes a link, and the words it shows are the address as the user pasted it until the user changes them.
  - 2. The app never fetches the page behind an address, so a link's title is never filled in from the site.
  - 3. An address the app does not read as a web address stays as words, and the app never guesses at a missing start.
  - 4. A link is part of the block's words and never a block of its own, so a block can hold a link and other words.
  - 5. The app never opens a link on a press in the editor; a press puts the cursor in the words, and the link opens from the reader's copy.
  - 6. A link pasted twice in one block stays two links, and the app never merges them.
  - 7. A link's address is kept as the user pasted it, and the app never adds a tracking part to it.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering, block store.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Address becomes a link.
  - [ ] No page fetched.
  - [ ] Unreadable address stays words.
  - [ ] Link inside words.
  - [ ] Address unchanged.
- **Test plan:** unit (paste cases), check no network call on paste.
- **Sources:** our design.
- **Baseline:** `[ ]` a text block holds plain words today and nothing turns an address into a link; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** A link inside Arabic words keeps its own direction and sits where the user put it.

### DSG-10001 A link a reader presses

- **Parent / sub-features:** child of DSG-10000, children DSG-10001.1 (reader), DSG-10001.2 (leaving the app), DSG-10001.3 (limits)
- **What it does:** Opens a link from a shared page in a way the reader can see coming.
- **Rules and edge cases:**
  - 1. A reader's press on a link opens the address in a new tab of the device's browser, and the shared page stays where it was.
  - 2. The app never opens a link inside the app's own window and never draws the other site inside a page.
  - 3. A link's address is shown in the browser's own bar, so a reader sees where they are going.
  - 4. The app never adds a redirect of its own between the reader and the address, and never counts a press.
  - 5. Where a reader's device blocks the new tab, the app says nothing and leaves the page as it was.
  - 6. A link inside a printed page, as DSG-9500 draws it, prints as its words and carries no address.
  - 7. The app never opens a link on its own, and no page opens an address when it is first drawn.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-10000.
- **Acceptance:**
  - [ ] Opens in the browser.
  - [ ] Page stays put.
  - [ ] No redirect.
  - [ ] No press counted.
  - [ ] Nothing opens by itself.
- **Test plan:** unit (press a link on a shared page), check the print output.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route draws a link.
- **Arabic and RTL:** The new tab follows the reader's device, not the page's direction.

### DSG-10002 A link whose address is not a web page

- **Parent / sub-features:** child of DSG-10000, children DSG-10002.1 (what is refused), DSG-10002.2 (an app's address), DSG-10002.3 (limits)
- **What it does:** Keeps a block from holding an address that would run something on a reader's device.
- **Rules and edge cases:**
  - 1. A link is made only from an address that starts with the web's own scheme, and the app refuses an address that asks the browser to run a script.
  - 2. An address that opens a program on the device is kept as words rather than a link, since the app cannot know what it would start.
  - 3. The app never shortens an address, never hides its end and never shows words that differ from where the link goes.
  - 4. A user may write a link's words as anything, and the app shows the address in the browser's bar when it opens, which is how a reader checks it.
  - 5. The app never attaches a file to a link and never offers a link that downloads something.
  - 6. Where a link's words and its address differ, the app still shows the address on a press in the editor, in one line.
  - 7. The app never edits an address a user pasted, even where the address looks wrong.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block store.
- **Dependencies:** DSG-10000.
- **Acceptance:**
  - [ ] Only web addresses become links.
  - [ ] Script addresses refused.
  - [ ] No shortening or hiding.
  - [ ] Address shown in the browser's bar.
  - [ ] Pasted address never edited.
- **Test plan:** unit (address cases across the refusals), copy review of the one line.
- **Sources:** our design.
- **Baseline:** `[ ]` no link path exists.
- **Arabic and RTL:** Addresses are drawn left to right inside Arabic words.

### DSG-10003 A page full of links

- **Parent / sub-features:** child of DSG-10000, children DSG-10003.1 (drawing), DSG-10003.2 (find), DSG-10003.3 (limits)
- **What it does:** Keeps a page of many links readable and searchable without the app drawing each one as a card.
- **Rules and edge cases:**
  - 1. A link draws as its words in the block's own text, underlined in the app's link colour, and never as a card or a preview.
  - 2. A block holds at most fifty links, and the app refuses the next one in one line rather than slowing the page.
  - 3. Find on a page, as DSG-9801 sets out, searches a link's words and never its address.
  - 4. The app never shows a link's address under its words on the page, and it never adds a list of addresses at the foot.
  - 5. A page with many links draws at the same speed as one without, since nothing is fetched for a link.
  - 6. The app never marks a link the reader has already opened and never counts a press.
  - 7. A link inside a block that is hidden, as DSG-7000 sets out, is not drawn and cannot be pressed.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-10000.
- **Acceptance:**
  - [ ] Link draws as words.
  - [ ] Fifty link cap.
  - [ ] Find searches the words.
  - [ ] No address shown under the words.
  - [ ] No opened mark.
- **Test plan:** unit (find across a link's words), check a block at the cap.
- **Sources:** our design.
- **Baseline:** `[ ]` no link path exists.
- **Arabic and RTL:** Link words follow the block's direction.

### DSG-10004 What links in a page do not do

- **Parent / sub-features:** child of DSG-10000, children DSG-10004.1 (no previews), DSG-10004.2 (no tracking), DSG-10004.3 (limits)
- **What it does:** Keeps the app from building link previews or following what a reader presses.
- **Rules and edge cases:**
  - 1. The app draws no preview of a link's page, no title, no image and no description taken from the site.
  - 2. The app never counts presses on a link, for the owner or for a publisher, and keeps no record of who opened what.
  - 3. The app never adds a part to an address to follow a reader, and a link's address is the user's own.
  - 4. No copy says a link is checked, safe or verified, since the app reads nothing behind it.
  - 5. The app never opens a link for a reader in the background to test it.
  - 6. The app never stores a page's links apart from the blocks that hold them, and it keeps no list of a page's addresses.
  - 7. The help states in one sentence that a link opens in the reader's browser and the app reads nothing behind it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10000.
- **Acceptance:**
  - [ ] No previews.
  - [ ] No press counts.
  - [ ] No tracking part.
  - [ ] No safety claim.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no fetch and no press record on the link path.
- **Sources:** our design.
- **Baseline:** `[ ]` no link path exists.
- **Arabic and RTL:** The sentence is translated.
