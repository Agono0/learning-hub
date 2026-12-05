# 06.171 Page designer: a link in a block to a page that was deleted

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A link in a block is DSG-14000 and a page deleted while open is DSG-7500. Blocks are read through `packages/db/src/repos/canvas.ts`.

### DSG-17100 A link in a block to a page that was deleted

- **Parent / sub-features:** child of DSG-14000, children DSG-17100.1 (the link), DSG-17100.2 (the reader), DSG-17100.3 (limits)
- **What it does:** Keeps a link to a deleted page from reading as a broken page, and says plainly that it is gone.
- **Rules and edge cases:**
  - 1. A link to a deleted page opens one page that says the page is gone and the app never shows an error, on the rule in DSG-12700.
  - 2. The app keeps the link's own words in the block and the app never rewrites them to say the page is gone.
  - 3. The app shows the link's words with the page's own styling and the app never marks it as broken in the block.
  - 4. The app never removes the link from the block.
  - 5. The app never shows the deleted page's content from a cache.
  - 6. The app never tells the reader who deleted the page.
  - 7. A page restored after a delete makes the link work again and the app never keeps the link dead, on the rule in DSG-9600.
- **Data:** none.
- **API and events:** the page read reports a deleted page.
- **UI:** the block and the deleted page's notice; states: live link, deleted page.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, web page read (path unknown at 37105ab).
- **Dependencies:** DSG-14000, DSG-12700, DSG-9600.
- **Acceptance:**
  - [ ] One plain notice.
  - [ ] Link words unchanged.
  - [ ] Link kept in the block.
  - [ ] No cached content.
  - [ ] Works after a restore.
- **Test plan:** unit (link to a deleted page), manual script (delete a linked page and tap the link).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds blocks at commit 37105ab and no rule covers a link to a deleted page.
- **Arabic and RTL:** The notice follows the reader's direction and the app never mirrors the link's words.

### DSG-17101 A link to a page the reader cannot open

- **Parent / sub-features:** child of DSG-17100, children DSG-17101.1 (the access), DSG-17101.2 (the words), DSG-17101.3 (limits)
- **What it does:** Keeps a link to a page the reader cannot open from telling them what is on it.
- **Rules and edge cases:**
  - 1. A link to a page the reader cannot open says the page is not available and the app never says the page does not exist, on the rule in DSG-4200.
  - 2. The app never shows the page's name, its blocks or its people.
  - 3. The app never offers to request access in a message.
  - 4. The app keeps the link in the block and the app never removes it for a refusal.
  - 5. The app never tells the reader whether the page was shared with someone else.
  - 6. The app never counts a refused open as a visit.
  - 7. The app keeps the block's own text and its other links working.
- **Data:** none.
- **API and events:** the page read refuses a page the reader cannot open.
- **UI:** the block and the notice; states: allowed, refused.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17100, DSG-4200.
- **Acceptance:**
  - [ ] Notice shown.
  - [ ] No page facts shown.
  - [ ] No access request sent.
  - [ ] Link kept.
  - [ ] Nothing counted.
- **Test plan:** unit (refused link), manual script (open a link to a page not shared with the reader).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a link the reader cannot follow at commit 37105ab.
- **Arabic and RTL:** The notice is translated.

### DSG-17102 A link to a page that was moved

- **Parent / sub-features:** child of DSG-17100, children DSG-17102.1 (the move), DSG-17102.2 (the link), DSG-17102.3 (limits)
- **What it does:** Keeps a link working when the page it points to changes its address.
- **Rules and edge cases:**
  - 1. A link to a page whose address changed still opens the page and the app never shows a broken link, on the rule in DSG-10000.
  - 2. The app never changes the link's own words in the block.
  - 3. The app never writes the new address into the block on its own.
  - 4. The app keeps the page's name as the link's title and the app never shows the address.
  - 5. The app never shows a line about a moved page.
  - 6. The app keeps the link's place in the block's text.
  - 7. The app never counts a move as a new page for the link's reader.
- **Data:** pages.address with a former address kept.
- **API and events:** the page read resolves a former address.
- **UI:** the block; states: old address, new address.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17100, DSG-10000.
- **Acceptance:**
  - [ ] Link still opens the page.
  - [ ] Words unchanged.
  - [ ] Block not rewritten.
  - [ ] No line shown.
  - [ ] Place kept.
- **Test plan:** unit (moved page), manual script (change a page's address and tap a link to it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a link to a moved page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17103 A link in a page a guest reads

- **Parent / sub-features:** child of DSG-17100, children DSG-17103.1 (the guest), DSG-17103.2 (the link), DSG-17103.3 (limits)
- **What it does:** Keeps a guest's tap on a link inside a shared page from reaching a page they cannot open.
- **Rules and edge cases:**
  - 1. A link in a shared page opens for a guest only when the guest may open its page and the app never opens it otherwise.
  - 2. The app says in one line that the page is not available and the app never shows a broken link in the block.
  - 3. The app keeps the guest's place on the shared page and the app never loses it.
  - 4. The app never shows a guest the page's name in the link's tooltip.
  - 5. The app never counts a guest's tap on a link.
  - 6. The app never shows a line about the page's owner.
  - 7. The app keeps the block's other text readable to the guest, on the rule in DSG-2900.
- **Data:** none.
- **API and events:** the page read checks the guest's access.
- **UI:** the shared page; states: link allowed, link refused.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17100, DSG-2900, DSG-4200.
- **Acceptance:**
  - [ ] Only allowed pages open.
  - [ ] One line shown.
  - [ ] Guest's place kept.
  - [ ] No name in a tooltip.
  - [ ] Nothing counted.
- **Test plan:** unit (guest link), manual script (tap a link in a shared page as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest's link at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17104 What a broken link never does

- **Parent / sub-features:** child of DSG-17100, children DSG-17104.1 (no removal), DSG-17104.2 (no report), DSG-17104.3 (limits)
- **What it does:** Keeps a link that does not work from being deleted, reported or turned into a different address.
- **Rules and edge cases:**
  - 1. A link that does not work stays in its block and the app never removes it on its own.
  - 2. The app never changes a link's address to a page the app thinks fits.
  - 3. The app never shows a broken link's address to a reader.
  - 4. The app never reports broken links and never counts them.
  - 5. The app never tells a page's owner that a link in their page is broken.
  - 6. The app never shows a line suggesting the user fix a link.
  - 7. The help states in one sentence that a link to a deleted page says the page is gone.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17100, DSG-14000.
- **Acceptance:**
  - [ ] Link kept.
  - [ ] Address unchanged.
  - [ ] Nothing reported.
  - [ ] Owner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (delete a linked page and open the block's settings).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a broken link may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
