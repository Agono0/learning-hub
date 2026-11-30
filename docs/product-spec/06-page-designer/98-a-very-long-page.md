# 06.98 Page designer: a page that got very long

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx` and the designer routes. Blocks and their order are DSG-7000; a page with nothing in it is DSG-9100.

### DSG-9800 A page with hundreds of blocks

- **Parent / sub-features:** child of DSG-7000, children DSG-9800.1 (drawing), DSG-9800.2 (editing), DSG-9800.3 (limits)
- **What it does:** Keeps a page of a few hundred blocks usable, without the app drawing every block at once.
- **Rules and edge cases:**
  - 1. The page draws the blocks near the screen and fills in the rest as the user scrolls, and the user sees no placeholder boxes.
  - 2. A block's height is worked out from its words before it is drawn, so the page's scroll length does not jump as the user reads.
  - 3. Editing a block redraws that block only, and the app never redraws the whole page for one keystroke.
  - 4. Moving a block on a long page keeps the user's place, so the page does not jump to the top after a move.
  - 5. A page holds at most two thousand blocks, and the app refuses the next one in one line rather than slowing down.
  - 6. The app never splits a long page into parts a user has to open one by one.
  - 7. The page's name and its actions stay at the top of the screen while the user scrolls, and they never scroll away.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering, designer routes.
- **Dependencies:** DSG-7000.
- **Acceptance:**
  - [ ] Only nearby blocks drawn.
  - [ ] No jump on load.
  - [ ] One block redrawn per edit.
  - [ ] Place kept after a move.
  - [ ] Two thousand block cap.
- **Test plan:** load a page of a thousand blocks and measure first draw and scroll; unit (cap).
- **Sources:** our design.
- **Baseline:** `[ ]` no page draws a lazy list of blocks; `apps/web/src/components/dashboard/widgets.tsx` draws a fixed set of widgets for the dashboard.
- **Arabic and RTL:** Scrolling and drawing are direction independent.

### DSG-9801 Finding a block on a long page

- **Parent / sub-features:** child of DSG-9800, children DSG-9801.1 (find), DSG-9801.2 (results), DSG-9801.3 (limits)
- **What it does:** Finds words inside one page, so a user does not scroll through a long page by hand.
- **Rules and edge cases:**
  - 1. Find searches the words inside the page's blocks and jumps to the first match as the user types.
  - 2. The page marks every match and shows one count of matches, and the app never shows a list of results apart from the page.
  - 3. Find stays inside the page the user is on and never searches their other pages.
  - 4. A match inside a ticked checklist item is found, and the app does not skip ticked items.
  - 5. Find leaves the page as it was when it closes, and the app never edits a match in place from the find box.
  - 6. Where the page has no match, the box says so in one line and keeps the words the user typed.
  - 7. The app never searches inside images or links and never reports a match it cannot show.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the find box on the page.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-9800.
- **Acceptance:**
  - [ ] Matches marked on the page.
  - [ ] One count.
  - [ ] Current page only.
  - [ ] Ticked items searched.
  - [ ] Page unchanged on close.
- **Test plan:** unit (find across block kinds), check the count on a page with repeats.
- **Sources:** our design.
- **Baseline:** `[ ]` no find box exists on a page.
- **Arabic and RTL:** Matching follows the page's direction and the count is translated.

### DSG-9802 A long page opened on a phone

- **Parent / sub-features:** child of DSG-9800, children DSG-9802.1 (first draw), DSG-9802.2 (scrolling), DSG-9802.3 (limits)
- **What it does:** Gets a long page to first words quickly on a phone, where memory is smaller than a desktop's.
- **Rules and edge cases:**
  - 1. A phone draws the first screenful of blocks before anything else, and the page's name comes with them.
  - 2. The app keeps at most the blocks near the screen in memory and lets the rest go as the user scrolls past them.
  - 3. A block that is let go keeps its words on the device's copy of the page, so scrolling back is instant rather than a wait.
  - 4. Where the device runs low on memory, the app lets go of blocks further from the screen first, never the one being read.
  - 5. A page opened from a link to a block deep in a long page draws that block first and fills in the blocks above it after.
  - 6. The app never shows a spinner in place of a block that is already on the device.
  - 7. The app never downloads the whole page again to draw a block near the end.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid on a phone.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-9800.
- **Acceptance:**
  - [ ] First screenful first.
  - [ ] Only nearby blocks held.
  - [ ] Deep link draws its block first.
  - [ ] No spinner for held blocks.
  - [ ] No whole page refetch.
- **Test plan:** device check on a phone with a long page and a deep link, measure first draw.
- **Sources:** our design.
- **Baseline:** `[ ]` no lazy drawing exists to hold or release blocks.
- **Arabic and RTL:** Direction independent.

### DSG-9803 A long page shared with someone

- **Parent / sub-features:** child of DSG-9800, children DSG-9803.1 (reader), DSG-9803.2 (change), DSG-9803.3 (limits)
- **What it does:** Gives a reader a long page that opens quickly and does not shift under them.
- **Rules and edge cases:**
  - 1. A reader's copy of a long page draws as the owner's does, near the screen first, and reads as one page.
  - 2. A reader's copy never changes while they read it, so a block the owner edits does not move under the reader's eyes.
  - 3. Where the owner shares a page while it is long, the reader's first view is the top of the page and never the owner's place.
  - 4. The app never asks a reader to load more of a page, and never stops the page part way.
  - 5. A reader's find, where the app offers one, searches the whole page and not only the blocks already drawn.
  - 6. The app never tells the owner how far a reader scrolled or which blocks they read.
  - 7. A page shared with a deep link opens at that block for a reader too.
- **Data:** page, shares.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-9800.
- **Acceptance:**
  - [ ] Reads as one page.
  - [ ] Snapshot while reading.
  - [ ] Opens at the top.
  - [ ] Nothing asked of the reader.
  - [ ] No reading position shared.
- **Test plan:** unit (share a long page, edit a block, read the reader's copy), device check of a deep link.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route draws a page at all.
- **Arabic and RTL:** Direction follows the page.

### DSG-9804 What a long page does not get

- **Parent / sub-features:** child of DSG-9800, children DSG-9804.1 (no outline), DSG-9804.2 (no pagination), DSG-9804.3 (limits)
- **What it does:** Keeps the app from growing an outline, sections or a pager to manage length.
- **Rules and edge cases:**
  - 1. A long page gets no outline panel, no section markers and no jump list, since a page is a run of blocks and a user scrolls it.
  - 2. The app never splits a page into sections a user names, and a heading block is words rather than a divider.
  - 3. The app never paginates a page or loads it a screen at a time behind a control.
  - 4. A long page offers no outline in the share view and no summary at the top.
  - 5. The app never counts a page's blocks on the page and never warns a user that a page is getting long.
  - 6. No copy promises a page that stays fast at any size, since the cap is the promise.
  - 7. The help states in one sentence that a page scrolls as one and holds up to two thousand blocks.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-9800.
- **Acceptance:**
  - [ ] No outline or sections.
  - [ ] No pagination.
  - [ ] No block count on the page.
  - [ ] No speed promise.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no outline or pager path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no outline or pager exists.
- **Arabic and RTL:** The sentence is translated.
