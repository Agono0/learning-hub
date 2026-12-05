# 07.190 Design marketplace: screenshots that no longer match the item

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing is held in `packages/core/src/plugin.ts` and an installed item is loaded by `packages/core/src/plugin-loader.ts`.

### MKT-19000 Screenshots that no longer match the item

- **Parent / sub-features:** child of MKT-1300, children MKT-19000.1 (the pictures), MKT-19000.2 (the reader), MKT-19000.3 (limits)
- **What it does:** Shows a listing's screenshots next to the item as it now looks, so a reader can tell that a picture was taken before the item changed.
- **Rules and edge cases:**
  - 1. A screenshot taken before the item's last update is marked with the date it was taken, and the app never presents it as the item's current look.
  - 2. The app never removes a screenshot on its own when an item changes.
  - 3. The mark sits with the picture and the app never puts it in the item's description.
  - 4. A listing whose pictures all predate the last update still opens, and the app never hides the item for that reason.
  - 5. The app shows the date from the picture's own record and never the date the listing was edited.
  - 6. A reader can report a picture that shows something the item no longer does, on the rule in MKT-18100.
  - 7. The publisher sees the same mark on their own item and the app never hides it from them.
- **Data:** each screenshot with the date it was taken.
- **API and events:** none.
- **UI:** the item page's picture strip; states: current, older than the last update.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing record.
- **Dependencies:** MKT-1300, MKT-18100.
- **Acceptance:**
  - [ ] Date shown.
  - [ ] Nothing removed.
  - [ ] Item still opens.
  - [ ] Report offered.
  - [ ] Publisher sees it.
- **Test plan:** unit (screenshot older than the update), manual script (update an item and reload its page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the listing record at commit 37105ab and carries no date for a screenshot.
- **Arabic and RTL:** The strip keeps its own order in a right to left listing.

### MKT-19001 An item whose screenshots were taken on an older app

- **Parent / sub-features:** child of MKT-19000, children MKT-19001.1 (the app version), MKT-19001.2 (the reader), MKT-19001.3 (limits)
- **What it does:** Says which app version a listing's screenshots were taken on, so a reader knows the picture may not match what they will install.
- **Rules and edge cases:**
  - 1. Each screenshot carries the app version it was taken on, and the app never guesses a version from the item's own version.
  - 2. A screenshot taken on a version older than the reader's app keeps its mark and the app never hides it.
  - 3. The app never shows a version number the publisher did not supply.
  - 4. A listing with no version on its pictures shows them without a mark and the app never invents one.
  - 5. The mark is the same for a reader on the newest app and a reader on an older one.
  - 6. The app never blocks an install because a screenshot is old.
  - 7. A publisher who re-takes a picture can replace it, and the app keeps the old picture out of the listing, on the rule in MKT-8700.
- **Data:** the app version recorded with each screenshot.
- **API and events:** none.
- **UI:** the picture strip; states: version shown, no version.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing record.
- **Dependencies:** MKT-19000, MKT-8700.
- **Acceptance:**
  - [ ] Version shown.
  - [ ] Never guessed.
  - [ ] Missing version tolerated.
  - [ ] Install allowed.
  - [ ] Replacement drops the old picture.
- **Test plan:** unit (version mark), manual script (open a listing whose pictures name an old version).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a screenshot's app version at commit 37105ab; the listing record is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** A version number stays in Latin digits inside a right to left caption.

### MKT-19002 A reader who installs from a screenshot they saw

- **Parent / sub-features:** child of MKT-19000, children MKT-19002.1 (the install), MKT-19002.2 (the page after), MKT-19002.3 (limits)
- **What it does:** Keeps the item page a reader came from reachable after an install, so they can compare the screenshots with what they got.
- **Rules and edge cases:**
  - 1. After an install the reader can return to the same item page and the app never sends them to the installed list instead.
  - 2. The page shows the item as installed and the app never hides its screenshots after the install.
  - 3. The reader can take the item out from that same page.
  - 4. The app never claims the item looks like a screenshot, and never shows a comparison it did not build.
  - 5. A reader who installs from a shared link lands on the same page and the app never opens a second copy of it.
  - 6. The app keeps the reader's place in the picture strip when they come back.
  - 7. An item installed twice from the same page shows one installed state, on the rule in MKT-17900.
- **Data:** none beyond the installed record.
- **API and events:** none.
- **UI:** the item page; states: not installed, installed.
- **Repo placement:** `apps/web/src/lib/plugins.ts` for the install call; `packages/core/src/plugin-loader.ts` for the loaded item.
- **Dependencies:** MKT-19000, MKT-17900.
- **Acceptance:**
  - [ ] Page reachable.
  - [ ] Screenshots kept.
  - [ ] Remove offered.
  - [ ] No comparison invented.
  - [ ] One installed state.
- **Test plan:** unit (page state after install), manual script (install from a picture strip and go back).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/plugins.ts` holds the install call at commit 37105ab and no rule covers the page a reader returns to.
- **Arabic and RTL:** The page keeps the reader's scroll side in a right to left layout.

### MKT-19003 The date a listing's screenshots were taken

- **Parent / sub-features:** child of MKT-19000, children MKT-19003.1 (the date), MKT-19003.2 (the reader), MKT-19003.3 (limits)
- **What it does:** Shows the date a screenshot was taken in the reader's own calendar and format, without changing the date itself.
- **Rules and edge cases:**
  - 1. The date is drawn in the reader's own locale and the app never shows a month name in another language.
  - 2. The date is the day the picture was taken on the publisher's own device, and the app never shifts it by the reader's timezone.
  - 3. A picture taken on the reader's own day shows that day and the app never shows a relative word instead.
  - 4. The app keeps the same day when the reader changes their locale, and only the way it is written changes.
  - 5. A listing with no date on a picture shows no date and the app never fills in the listing's own date.
  - 6. The app never shows a time of day for a screenshot.
  - 7. The date is the same on the item page and in the publisher's own view.
- **Data:** the day each screenshot was taken.
- **API and events:** none.
- **UI:** the picture strip caption; states: date shown, no date.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing record.
- **Dependencies:** MKT-19000.
- **Acceptance:**
  - [ ] Reader's locale.
  - [ ] Day not shifted.
  - [ ] No relative word.
  - [ ] No invented date.
  - [ ] Same for publisher.
- **Test plan:** unit (date formatting in two locales), manual script (switch locale and reload the item page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers the date on a screenshot at commit 37105ab; the listing record is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Arabic digits follow the reader's own setting and the caption keeps its own side.

### MKT-19004 Screenshots that show a theme the reader does not have

- **Parent / sub-features:** child of MKT-19000, children MKT-19004.1 (the theme), MKT-19004.2 (the reader), MKT-19004.3 (limits)
- **What it does:** Tells a reader when a listing's screenshots were taken in a theme they do not have installed, without offering to install it.
- **Rules and edge cases:**
  - 1. A screenshot taken in another theme carries a line naming that theme, and the app never installs it for the reader.
  - 2. The line appears only when the publisher said which theme the picture was taken in, and the app never guesses from the colours.
  - 3. A reader who does have the theme sees the line too and the app never hides it for them.
  - 4. The app never links from that line to another listing.
  - 5. A screenshot taken in the reader's own theme shows no line.
  - 6. The line never blocks an install and the app never turns it into a warning.
  - 7. The app keeps the line short enough for a phone's picture strip and never wraps it over the picture.
- **Data:** the theme named with each screenshot.
- **API and events:** none.
- **UI:** the picture strip; states: theme named, no theme.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing record.
- **Dependencies:** MKT-19000.
- **Acceptance:**
  - [ ] Theme named.
  - [ ] Nothing installed.
  - [ ] Never guessed.
  - [ ] No link out.
  - [ ] Install allowed.
- **Test plan:** unit (theme line), manual script (open a listing whose pictures name another theme).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers the theme a screenshot was taken in at commit 37105ab.
- **Arabic and RTL:** A theme name in Latin stays in Latin inside a right to left line.
