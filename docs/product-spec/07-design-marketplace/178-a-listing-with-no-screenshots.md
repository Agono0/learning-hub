# 07.178 Design marketplace: a listing with no screenshots

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Removing a screenshot is MKT-8700 and opening a screenshot is MKT-8400. Pictures are declared in `packages/core/src/plugin.ts`.

### MKT-17800 A listing with no screenshots

- **Parent / sub-features:** child of MKT-8700, children MKT-17800.1 (the listing), MKT-17800.2 (the reader), MKT-17800.3 (limits)
- **What it does:** Keeps a listing readable and honest when its publisher has no screenshots.
- **Rules and edge cases:**
  - 1. A listing with no screenshots shows its own name, its publisher and its description and the app never leaves an empty place where pictures would be.
  - 2. The app never shows a placeholder picture or a grey box.
  - 3. The app never writes a line saying a listing has no screenshots.
  - 4. The app keeps the listing's own place in results, on the rule in MKT-9400.
  - 5. The app keeps the listing installable and the app never holds it back for missing pictures.
  - 6. The app never shows a picture from another listing in its place.
  - 7. A listing whose only screenshot was removed shows the same way as one that never had any, on the rule in MKT-8700.
- **Data:** the listing's own fields.
- **API and events:** none.
- **UI:** the item page; states: no screenshots.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-8700, MKT-9400.
- **Acceptance:**
  - [ ] Name and description shown.
  - [ ] No empty place.
  - [ ] No placeholder.
  - [ ] Still installable.
  - [ ] Same as after a removal.
- **Test plan:** unit (empty picture list), manual script (open a listing with no screenshots).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's pictures at commit 37105ab and no rule covers a listing with none.
- **Arabic and RTL:** The description follows its own direction.

### MKT-17801 A listing whose screenshots will not load

- **Parent / sub-features:** child of MKT-17800, children MKT-17801.1 (the pictures), MKT-17801.2 (the page), MKT-17801.3 (limits)
- **What it does:** Keeps a listing readable when its pictures fail to arrive.
- **Rules and edge cases:**
  - 1. A listing whose screenshots fail to load keeps its text and its install control and the app never shows a broken picture.
  - 2. The app never retries a picture more than twice for one visit.
  - 3. The app keeps the viewer closed when a picture cannot be opened, on the rule in MKT-8400.
  - 4. The app never shows a line about a failed picture.
  - 5. The app keeps the listing's own name and price where they were.
  - 6. The app never loads a picture from another service in its place.
  - 7. A listing whose pictures fail twice shows its text alone for that reader on the next visit.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: pictures loaded, failed.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17800, MKT-8400.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] No broken picture.
  - [ ] Two retries at most.
  - [ ] No line shown.
  - [ ] Text alone on the next visit.
- **Test plan:** unit (picture failure), manual script (block picture requests and open a listing).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers screenshots that fail to load at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17802 A listing whose only picture is its icon

- **Parent / sub-features:** child of MKT-17800, children MKT-17802.1 (the icon), MKT-17802.2 (the page), MKT-17802.3 (limits)
- **What it does:** Keeps an item's icon from standing in for screenshots it does not have.
- **Rules and edge cases:**
  - 1. A listing with an icon and no screenshots shows the icon once at the top and the app never repeats it as a picture.
  - 2. The app never enlarges an icon into a screenshot.
  - 3. The app keeps the icon's own proportions and the app never crops it.
  - 4. The app never shows a line about a missing picture.
  - 5. The app keeps the listing's own description under the icon.
  - 6. The app never shows an icon as a picture in a search result either, on the rule in MKT-9400.
  - 7. A listing with no icon and no screenshots shows its name alone and the app never shows a letter drawn as a picture.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: icon only.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17800, MKT-9400.
- **Acceptance:**
  - [ ] Icon shown once.
  - [ ] Not enlarged.
  - [ ] Proportions kept.
  - [ ] Description under it.
  - [ ] Name alone without an icon.
- **Test plan:** unit (icon only listing), manual script (open an item that has only an icon).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a listing whose only picture is its icon at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17803 A reader who searches for pictures

- **Parent / sub-features:** child of MKT-17800, children MKT-17803.1 (the search), MKT-17803.2 (the results), MKT-17803.3 (limits)
- **What it does:** Keeps a listing without screenshots from being dropped out of a search that shows pictures.
- **Rules and edge cases:**
  - 1. A listing with no screenshots still appears in a search that shows pictures and the app never leaves it out.
  - 2. The app shows the listing's own icon in the picture place and the app never shows a blank space, on the rule in MKT-17802.
  - 3. The app keeps the listing's own place in the order, on the rule in MKT-9400.
  - 4. The app never marks the listing as lower quality for having no pictures.
  - 5. The app never shows a line about pictures in results.
  - 6. The app keeps a listing with a broken picture in the same place as one with none.
  - 7. A reader who opens such a listing finds the page as described in MKT-17800.
- **Data:** none.
- **API and events:** none.
- **UI:** the results list; states: with pictures, without.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17800, MKT-17802, MKT-9400.
- **Acceptance:**
  - [ ] Listing appears.
  - [ ] Icon fills the place.
  - [ ] Order kept.
  - [ ] No quality mark.
  - [ ] Same place when a picture breaks.
- **Test plan:** unit (result picture fallback), manual script (search a term with one pictureless item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a pictureless listing in results at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17804 What a listing without screenshots never does

- **Parent / sub-features:** child of MKT-17800, children MKT-17804.1 (no filler), MKT-17804.2 (no report), MKT-17804.3 (limits)
- **What it does:** Keeps a missing picture from being filled in, used to judge a listing or reported.
- **Rules and edge cases:**
  - 1. A listing without screenshots never gets a picture the publisher did not add.
  - 2. The app never shows a stock picture or a drawn sample in a listing.
  - 3. The app never tells a publisher their listing is less visible for having no pictures.
  - 4. The app never reports which listings a reader opened that had no pictures.
  - 5. The app never blocks an install for missing pictures.
  - 6. The app never counts a listing with no pictures differently in a publisher's numbers, on the rule in MKT-4700.
  - 7. The help states in one sentence that a listing may have no screenshots.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17800, MKT-4700.
- **Acceptance:**
  - [ ] No filler picture.
  - [ ] No visibility line.
  - [ ] Nothing reported.
  - [ ] Install allowed.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a pictureless listing and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a pictureless listing may not cause at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
