# 07.195 Design marketplace: a licence line that names a person

**Status:** reachable - `packages/core/src/plugin-loader.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing is held in `packages/core/src/plugin.ts` and the licence line a reader sees is MKT-9100. A licence the reader accepts before installing is MKT-16200.

### MKT-19500 A licence line that names a person

- **Parent / sub-features:** child of MKT-9100, children MKT-19500.1 (the name), MKT-19500.2 (the reader), MKT-19500.3 (limits)
- **What it does:** Shows the name a licence line gives as its holder, without turning that name into a claim the app makes about the person.
- **Rules and edge cases:**
  - 1. The line shows the name the publisher typed and the app never adds the publisher's own account name to it.
  - 2. The app never checks that the named person exists and never marks a name it cannot find.
  - 3. A name in another script keeps its own characters and the app never transliterates it.
  - 4. The app never links the named person to an account and never shows a profile behind the name.
  - 5. A licence line that names no one is drawn as the publisher wrote it, on the rule in MKT-19501.
  - 6. The app never treats a named person as the item's publisher.
  - 7. The name is shown on the item page and the app never puts it into the item's own file, on the rule in MKT-9100.
- **Data:** the licence line's own text.
- **API and events:** none.
- **UI:** the item page; states: name given, no name.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's licence line.
- **Dependencies:** MKT-9100.
- **Acceptance:**
  - [ ] Name as typed.
  - [ ] Nothing added.
  - [ ] Script kept.
  - [ ] No account link.
  - [ ] Not treated as publisher.
- **Test plan:** unit (licence line text), manual script (open a listing whose line names a person).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the listing's licence line at commit 37105ab and no rule covers a name inside it.
- **Arabic and RTL:** The name keeps its own direction inside the line's own direction.

### MKT-19501 A licence line that names no one

- **Parent / sub-features:** child of MKT-19500, children MKT-19501.1 (the line), MKT-19501.2 (the reader), MKT-19501.3 (limits)
- **What it does:** Draws a licence line that names nobody as it is, and never fills the gap with the publisher's name.
- **Rules and edge cases:**
  - 1. A line with no name shows the words the publisher wrote and the app never fills in the publisher's account.
  - 2. The app never says the item has no owner because the line names none.
  - 3. The app never treats an empty line as permission to use the item however the reader likes.
  - 4. The reader can still install the item and the app never blocks the install for a missing name.
  - 5. The app never asks the publisher to complete the line before listing, on the rule in MKT-4500.
  - 6. A line the publisher clears later shows as cleared and the app never puts the old name back.
  - 7. The app never shows a placeholder such as unknown beside the line.
- **Data:** the licence line's own text.
- **API and events:** none.
- **UI:** the item page; states: line present, line empty.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's licence line.
- **Dependencies:** MKT-19500.
- **Acceptance:**
  - [ ] Words as written.
  - [ ] Nothing filled in.
  - [ ] Install allowed.
  - [ ] No placeholder.
  - [ ] Cleared line stays cleared.
- **Test plan:** unit (empty licence line), manual script (open a listing with a line that names nobody).
- **Sources:** our design.
- **Baseline:** no rule covers a licence line with no name at commit 37105ab; the line is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19502 A licence line the reader cannot read

- **Parent / sub-features:** child of MKT-19500, children MKT-19502.1 (the language), MKT-19502.2 (the reader), MKT-19502.3 (limits)
- **What it does:** Keeps a licence line in the publisher's own words when the reader's language differs, and never translates it in the app's own voice.
- **Rules and edge cases:**
  - 1. A licence line stays in the language the publisher wrote it in and the app never translates it.
  - 2. The app never says the line was translated and never offers a machine translation.
  - 3. The reader can select and copy the line's words and the app never stops them.
  - 4. A line written right to left draws in its own direction inside the item page, on the rule in MKT-9100.
  - 5. The app never shows the line in a smaller size than the item's description.
  - 6. A line the reader cannot read still blocks nothing, and the app never hides the install control behind it.
  - 7. The app never shortens the line to fit and never cuts its end off.
- **Data:** the licence line's own text.
- **API and events:** none.
- **UI:** the item page; states: line in the reader's language, line in another.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's licence line.
- **Dependencies:** MKT-19500.
- **Acceptance:**
  - [ ] Publisher's words kept.
  - [ ] No translation offered.
  - [ ] Copy allowed.
  - [ ] Own direction.
  - [ ] Nothing hidden behind it.
- **Test plan:** unit (line text unchanged), manual script (open a listing whose line is in another language).
- **Sources:** our design.
- **Baseline:** no rule covers a licence line in another language at commit 37105ab.
- **Arabic and RTL:** The line's own direction wins inside the item page's frame.

### MKT-19503 A licence line that changes after an install

- **Parent / sub-features:** child of MKT-19500, children MKT-19503.1 (the change), MKT-19503.2 (the reader), MKT-19503.3 (limits)
- **What it does:** Keeps an installed item working when its publisher changes the licence line, and tells the reader what the line now says without taking the item away.
- **Rules and edge cases:**
  - 1. A licence line changed after a reader installed the item leaves the item installed and working, on the rule in MKT-18600.
  - 2. The item's page shows the new line and the app never shows the old line as the item's own.
  - 3. The app never takes the item out because the line changed.
  - 4. The reader sees the new line on the item's page and the app never sends a notice about the change.
  - 5. A line that becomes a licence the reader must accept is shown before the item's next update, on the rule in MKT-16200.
  - 6. The app never asks the reader to accept a line that only names a different person.
  - 7. The app keeps the item's own record as it was and never rewrites what the reader agreed to earlier.
- **Data:** the licence line's current text and the item's installed record.
- **API and events:** none.
- **UI:** the item page; states: line unchanged, line changed.
- **Repo placement:** `packages/core/src/plugin.ts` for the licence line; `packages/core/src/plugin-loader.ts` for the installed item.
- **Dependencies:** MKT-19500, MKT-18600.
- **Acceptance:**
  - [ ] Item keeps working.
  - [ ] New line shown.
  - [ ] No removal.
  - [ ] No notice sent.
  - [ ] Earlier agreement untouched.
- **Test plan:** unit (line after a change), manual script (change a licence line and reload the installed item's page).
- **Sources:** our design.
- **Baseline:** no rule covers a licence line that changes after an install at commit 37105ab; the line is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19504 A licence line on a free item

- **Parent / sub-features:** child of MKT-19500, children MKT-19504.1 (the free item), MKT-19504.2 (the reader), MKT-19504.3 (limits)
- **What it does:** Keeps a free item's licence line as visible as a paid item's, and never lets the word free stand in for a licence.
- **Rules and edge cases:**
  - 1. A free item shows its licence line in the same place as a paid item and the app never hides it behind the price.
  - 2. The app never treats free as a licence and never says the item may be used in any way because it costs nothing.
  - 3. A free item with no licence line shows no line and the app never writes one for it.
  - 4. The app never shows the price in place of the licence line.
  - 5. A free item that later costs money keeps its licence line and the app never drops it when the price appears, on the rule in MKT-7500.
  - 6. The app never adds the word free to the licence line.
  - 7. A reader who installs a free item sees the same line before and after the install.
- **Data:** the licence line and the item's price.
- **API and events:** none.
- **UI:** the item page; states: free, priced.
- **Repo placement:** `packages/core/src/plugin.ts` for the licence line and the price.
- **Dependencies:** MKT-19500, MKT-7500.
- **Acceptance:**
  - [ ] Line shown for free items.
  - [ ] Free is not a licence.
  - [ ] No line invented.
  - [ ] Line kept when a price appears.
  - [ ] Same before and after.
- **Test plan:** unit (free item's page), manual script (open a free listing and read its licence line).
- **Sources:** our design.
- **Baseline:** no rule covers a free item's licence line at commit 37105ab; the listing's price is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** The word for free follows the reader's language and the line keeps its own direction.
