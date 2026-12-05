# 07.104 Design marketplace: the marketplace on a phone

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. Installing on a phone is MKT-9303; the results order is MKT-9400.

### MKT-10400 Browsing on a phone

- **Parent / sub-features:** child of MKT-8300, children MKT-10400.1 (the first screen), MKT-10400.2 (rows), MKT-10400.3 (limits)
- **What it does:** Opens the marketplace on a phone with the categories and a search box, and no carousel.
- **Rules and edge cases:**
  - 1. The marketplace opens on the category list with the search box above it, and the app never opens on a banner or a carousel.
  - 2. A category draws as one row with its name, and the app never draws a picture for a category.
  - 3. Each item row shows the item's name, its publisher and its block count, on the rule in MKT-10203.
  - 4. The app never shows a horizontal shelf of items on a phone, since a reader comparing items needs rows.
  - 5. A category's browse shows twenty rows and the control to show the next twenty, on the rule in MKT-9702.
  - 6. The app never opens a listing in a new screen over the browse without a way back in one press.
  - 7. The marketplace's first screen never asks the reader to sign in, on the rule in MKT-9801 for a reader without the app.
- **Data:** listings, categories.
- **API and events:** none.
- **UI:** the marketplace on a phone.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] Opens on categories with search.
  - [ ] No carousel.
  - [ ] Rows, not shelves.
  - [ ] Twenty at a time.
  - [ ] No sign in asked for.
- **Test plan:** device check of the first screen and a category's browse on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace exists; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** The list mirrors and category names read right to left.

### MKT-10401 A listing on a phone

- **Parent / sub-features:** child of MKT-10400, children MKT-10401.1 (the top), MKT-10401.2 (the install), MKT-10401.3 (limits)
- **What it does:** Puts a phone listing's name and its install control where a reader can act without scrolling far.
- **Rules and edge cases:**
  - 1. A listing's name, its publisher and its install control sit in the first screenful, and the preview comes after them.
  - 2. The install control stays reachable as the reader scrolls, and the app never hides it behind a menu.
  - 3. The description, the licence and the note follow the preview in that order.
  - 4. The app never shows a listing's screenshots as a full width picture that takes the whole screen, and a picture draws at the listing's width.
  - 5. The app never opens the device's browser for a listing's own controls, and everything stays in the app.
  - 6. A listing's words are cut with a mark after a set height and open in one press, and the app never loads a second screen for them.
  - 7. The app never asks a reader to rate a listing after an install, on the rule in MKT-9303.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page on a phone.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10400.
- **Acceptance:**
  - [ ] Name and install in the first screenful.
  - [ ] Install stays reachable.
  - [ ] Fixed order of the parts.
  - [ ] Words cut and opened in place.
  - [ ] No rating asked.
- **Test plan:** device check of a listing on a phone, check the install control while scrolled.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists.
- **Arabic and RTL:** The page follows the reader's language.

### MKT-10402 Searching on a phone

- **Parent / sub-features:** child of MKT-10400, children MKT-10402.1 (the box), MKT-10402.2 (results), MKT-10402.3 (limits)
- **What it does:** Keeps a phone's search to one box and one list, with the keyboard out of the way of the results.
- **Rules and edge cases:**
  - 1. The search box opens the keyboard when pressed, and the results draw below it without the app scrolling them under the keyboard.
  - 2. A result row is at least the size of a fingertip and shows the same figures as any result, on the rule in MKT-10203.
  - 3. The app never shows a suggestion list under the box and never completes a reader's words.
  - 4. Pressing return closes the keyboard and leaves the results in place.
  - 5. The app never opens a result in a new screen while the keyboard is open.
  - 6. A search with no result says so in one line above the keyboard, and the reader's words stay in the box.
  - 7. The app never keeps a search's words after the reader leaves the marketplace.
- **Data:** listings.
- **API and events:** none.
- **UI:** the results page on a phone.
- **Repo placement:** marketplace search.
- **Dependencies:** MKT-10400.
- **Acceptance:**
  - [ ] Results not under the keyboard.
  - [ ] Rows fingertip sized.
  - [ ] No suggestions.
  - [ ] Return closes the keyboard.
  - [ ] Search words not kept.
- **Test plan:** device check of a search on a phone with the keyboard open.
- **Sources:** our design.
- **Baseline:** `[ ]` no search exists.
- **Arabic and RTL:** The box draws the query in the direction it was typed.

### MKT-10403 A phone with a small screen

- **Parent / sub-features:** child of MKT-10400, children MKT-10403.1 (the layout), MKT-10403.2 (text size), MKT-10403.3 (limits)
- **What it does:** Keeps the marketplace usable on a small phone and at a large text setting.
- **Rules and edge cases:**
  - 1. A small phone shows the same rows and the same figures, with the name cut with a mark rather than the figures dropped.
  - 2. At the largest text setting a row grows taller rather than dropping its publisher or its count.
  - 3. The app never hides the block count to make a row fit.
  - 4. The app never scrolls the marketplace sideways and never puts a row's parts in two columns on a small screen.
  - 5. A listing's preview draws at the screen's width at any text setting, and the app never shrinks a picture's height to fit.
  - 6. The install control keeps its size at the largest setting, and the app never moves it into a menu.
  - 7. The app never asks the reader to change their text setting.
- **Data:** listings.
- **API and events:** none.
- **UI:** the marketplace on a phone.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10400.
- **Acceptance:**
  - [ ] Name cut before figures dropped.
  - [ ] Row grows with text.
  - [ ] Count never hidden.
  - [ ] No sideways scroll.
  - [ ] Install control keeps its size.
- **Test plan:** device check on a small phone at the largest text setting.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace exists.
- **Arabic and RTL:** Rows mirror at every text setting.

### MKT-10404 What the phone marketplace leaves out

- **Parent / sub-features:** child of MKT-10400, children MKT-10404.1 (no app install), MKT-10404.2 (no account), MKT-10404.3 (limits)
- **What it does:** Keeps a phone's marketplace to reading and installing designs, and out of selling the app.
- **Rules and edge cases:**
  - 1. The marketplace never asks a reader to install the app, rate the app or share the app, and shows no banner for any of them.
  - 2. The app never asks for a notice permission from the marketplace and never offers one.
  - 3. The app never shows a reader's account details on a marketplace screen beyond the saved and installed lists.
  - 4. The marketplace never plays a video and never loads one, and a listing's screenshots are still pictures.
  - 5. The app never shows a count of items on the marketplace's first screen.
  - 6. No copy says the marketplace is a store or that designs are for sale.
  - 7. The help states in one sentence that the marketplace shows designs a person published and installs them into a page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10400.
- **Acceptance:**
  - [ ] No app install banner.
  - [ ] No notice permission.
  - [ ] No account details beyond the lists.
  - [ ] No video.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no video path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace exists.
- **Arabic and RTL:** The sentence is translated.
