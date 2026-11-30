# 07.121 Design marketplace: a listing with a long description

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/online/index.ts` carries `communityItemSchema` and `filterContentSafety`. A listing's own page is MKT-2000 and its screenshots are MKT-11800.

### MKT-12100 A description longer than the page

- **Parent / sub-features:** child of MKT-2000, children MKT-12100.1 (the text), MKT-12100.2 (the rest), MKT-12100.3 (limits)
- **What it does:** Shows a long description whole, in the order it was written, without folding it.
- **Rules and edge cases:**
  - 1. A long description shows whole on the listing's page and the app never folds it behind an action.
  - 2. The page scrolls through the description and the app never scrolls inside the description itself.
  - 3. The app never shows a summary of a description and never cuts it short.
  - 4. The app never adds a line count or a reading time.
  - 5. A description keeps its own paragraphs and the app never joins them into one block.
  - 6. The app never shows a description's own headings as the listing's headings.
  - 7. A description longer than the page keeps the install action where it was and the app never moves it below the text.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-2000.
- **Acceptance:**
  - [ ] Whole text shown.
  - [ ] No folding.
  - [ ] Paragraphs kept.
  - [ ] Install action stays put.
  - [ ] No reading time.
- **Test plan:** visual check of a long description on a phone, unit (text unchanged).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries the listing shape at commit 37105ab and no rule covers a long description.
- **Arabic and RTL:** A description in Arabic follows its own direction.

### MKT-12101 A description with a link in it

- **Parent / sub-features:** child of MKT-12100, children MKT-12101.1 (the link), MKT-12101.2 (the words), MKT-12101.3 (limits)
- **What it does:** Keeps a link in a description from taking a reader anywhere the app cannot vouch for.
- **Rules and edge cases:**
  - 1. A link in a description shows as plain text and the app never makes it tappable.
  - 2. The app never opens another site from a listing.
  - 3. The app never shortens a link and never hides its own text.
  - 4. A description with a link still passes the app's own content check, on the rule in `filterContentSafety`.
  - 5. The app never shows a link's own address beside it.
  - 6. The app never counts a link's taps.
  - 7. The app never asks the user to copy a link out.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12100.
- **Acceptance:**
  - [ ] Plain text only.
  - [ ] No site opened.
  - [ ] Not shortened.
  - [ ] Content check applied.
  - [ ] No tap counts.
- **Test plan:** unit (description with a link), check no navigation.
- **Sources:** our design.
- **Baseline:** `[ ]` `filterContentSafety` in `packages/core/src/online/index.ts` checks text at commit 37105ab and nothing rules on links in a description.
- **Arabic and RTL:** Direction independent.

### MKT-12102 A description with words the app will not show

- **Parent / sub-features:** child of MKT-12100, children MKT-12102.1 (the listing), MKT-12102.2 (the words), MKT-12102.3 (limits)
- **What it does:** Keeps a listing whose description fails the content check readable and says nothing about why.
- **Rules and edge cases:**
  - 1. A description that fails the app's own check is not shown and the app shows one line in its own words instead.
  - 2. The listing's name, publisher and install action still show and the app never hides the listing.
  - 3. The line never repeats the words that failed and never shows a reason.
  - 4. The app never shows part of a failed description.
  - 5. The app never asks the user to report the description.
  - 6. The app never tells the publisher anything from the listing's page.
  - 7. The app never keeps a copy of the failed text on the device.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12100.
- **Acceptance:**
  - [ ] One line, app's words.
  - [ ] Listing still usable.
  - [ ] No reason shown.
  - [ ] Nothing repeated.
  - [ ] No copy kept.
- **Test plan:** unit (description failing the check), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` `filterContentSafety` in `packages/core/src/online/index.ts` returns a clean flag and clean text at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-12103 A description in another language

- **Parent / sub-features:** child of MKT-12100, children MKT-12103.1 (the text), MKT-12103.2 (the layout), MKT-12103.3 (limits)
- **What it does:** Keeps a description readable when it is written in a language the app does not carry.
- **Rules and edge cases:**
  - 1. A description is shown as it was written and the app never translates it.
  - 2. A description in Arabic draws right to left, on the rule in MKT-9300.
  - 3. The app never adds a line about the description's language.
  - 4. The app never offers to translate a description.
  - 5. The app never mixes a description's direction with the listing's own.
  - 6. A description that holds two languages keeps each part in its own direction.
  - 7. The app never sorts listings by the language of their description.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12100.
- **Acceptance:**
  - [ ] Shown as written.
  - [ ] Direction kept.
  - [ ] No translation offered.
  - [ ] Mixed text handled.
  - [ ] No sorting by language.
- **Test plan:** visual check of a description in Arabic and a mixed one.
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no direction rule exists for a listing's description at commit 37105ab.
- **Arabic and RTL:** This entry is the direction case.

### MKT-12104 What a description never does

- **Parent / sub-features:** child of MKT-12100, children MKT-12104.1 (no editing), MKT-12104.2 (no counts), MKT-12104.3 (limits)
- **What it does:** Keeps a description a publisher's own words and nothing the app adds to.
- **Rules and edge cases:**
  - 1. The app never edits a description and never offers to.
  - 2. The app never adds a line of its own inside a description.
  - 3. The app never counts how often a description is read.
  - 4. The app never searches inside a description, on the rule in MKT-11300.
  - 5. The app never shows a description in a search result.
  - 6. The app never sends a description anywhere but with the listing itself.
  - 7. The help states in one sentence that a description is shown as its publisher wrote it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-12100.
- **Acceptance:**
  - [ ] No editing.
  - [ ] Nothing added inside.
  - [ ] No counts.
  - [ ] Not searched.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (search over a description's words).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a description's use in search at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
