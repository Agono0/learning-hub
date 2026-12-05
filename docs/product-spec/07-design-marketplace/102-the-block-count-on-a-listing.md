# 07.102 Design marketplace: the block count on a listing

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the designer routes. The surfaces a design uses are MKT-8900; a design installed into a page is MKT-9300.

### MKT-10200 A listing's block count

- **Parent / sub-features:** child of MKT-8300, children MKT-10200.1 (the figure), MKT-10200.2 (what it counts), MKT-10200.3 (limits)
- **What it does:** States how many blocks a design holds, as a plain figure beside its name.
- **Rules and edge cases:**
  - 1. A listing states the number of blocks a design holds, counted at publish and stored with the listing.
  - 2. The count covers every block at every level, so a block holding two others counts as three.
  - 3. The app never counts a block twice and never counts the design's own name as a block.
  - 4. The figure is drawn in words in the reader's language, as in nine blocks or one block, and never as a bare number.
  - 5. A listing whose design changed after publishing keeps the count it published with, on the rule in MKT-10101.
  - 6. The app never rounds a count and never says about, roughly or up to.
  - 7. A design with no blocks states zero blocks and installs as any design does, on the rule in MKT-9301.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] Count stored at publish.
  - [ ] Every level counted.
  - [ ] Never counted twice.
  - [ ] Words, not a bare number.
  - [ ] No rounding.
- **Test plan:** unit (count a design with nested blocks), copy review of the figure in both languages.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** The figure takes the Arabic plural form for its number.

### MKT-10201 A block count a reader can act on

- **Parent / sub-features:** child of MKT-10200, children MKT-10201.1 (large designs), MKT-10201.2 (installing), MKT-10201.3 (limits)
- **What it does:** Keeps a very large design from surprising a reader after they install it.
- **Rules and edge cases:**
  - 1. A design of more than two hundred blocks states its count and installs on the same press as any design.
  - 2. The app never warns that a design is large and never asks a reader to confirm an install for its size.
  - 3. Where a design's blocks would take a page past its cap, the install is refused in one line, on the rule in MKT-9301.
  - 4. The count never includes the name line the install adds to a new page, since that line is the app's and not the design's.
  - 5. A reader may install a large design into a page with blocks and the count still states the design's own blocks.
  - 6. The app never shows a count of blocks a design would add to a page the reader already has.
  - 7. The app never compares a design's count with another design's.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10200.
- **Acceptance:**
  - [ ] Large designs stated, not warned about.
  - [ ] No confirmation for size.
  - [ ] Cap refusal one line.
  - [ ] Name line not counted.
  - [ ] No comparison.
- **Test plan:** unit (count for a two hundred block design), check an install past the page cap.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing and no install record exist.
- **Arabic and RTL:** Direction follows the reader's language.

### MKT-10202 A count that does not match the preview

- **Parent / sub-features:** child of MKT-10200, children MKT-10202.1 (the preview), MKT-10202.2 (the line), MKT-10202.3 (limits)
- **What it does:** Keeps a preview's ten block limit from reading as a count of the design.
- **Rules and edge cases:**
  - 1. A preview draws at most ten blocks and says in one line that it is a preview, on the rule in MKT-8902, and the count still states the whole design.
  - 2. The app never shows the preview's own block number beside the count.
  - 3. A design of ten blocks or fewer draws whole, and the app still says it is a preview.
  - 4. The app never says how many blocks the preview left out.
  - 5. A reader can see the count and the preview together, and the app never hides one behind the other.
  - 6. The app never draws a count inside the preview itself.
  - 7. The preview's line and the count stand apart, and the app never merges them into one sentence.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10200.
- **Acceptance:**
  - [ ] Preview line separate from the count.
  - [ ] No preview number shown.
  - [ ] Small designs still called a preview.
  - [ ] Nothing said about left out blocks.
  - [ ] Both visible together.
- **Test plan:** visual check of a listing with a large design, copy review of the two lines.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview and no listing exist.
- **Arabic and RTL:** Both lines are translated.

### MKT-10203 A count on a listing in a search result

- **Parent / sub-features:** child of MKT-10200, children MKT-10203.1 (results), MKT-10203.2 (categories), MKT-10203.3 (limits)
- **What it does:** Keeps the block count in a result row without the row becoming a table of figures.
- **Rules and edge cases:**
  - 1. A result row shows the block count after the item's name and its publisher, as the third and last figure.
  - 2. The app never shows a design's surfaces in a result row, since the count is the only figure there.
  - 3. A count in a row is drawn in the same words as on the listing, and the app never shortens nine blocks to nine.
  - 4. The app never sorts results by block count, on the rule in MKT-9400.
  - 5. A row for an installed design shows the count as it stands and adds no other figure.
  - 6. The app never shows a count for an item whose listing is withdrawn.
  - 7. A row's figures never wrap to a second line, and the app cuts the publisher's name before the count.
- **Data:** listings.
- **API and events:** none.
- **UI:** the results page, a category's browse.
- **Repo placement:** marketplace search.
- **Dependencies:** MKT-10200.
- **Acceptance:**
  - [ ] Count is the last figure in a row.
  - [ ] No surfaces in a row.
  - [ ] Same words as the listing.
  - [ ] Not sorted by count.
  - [ ] Publisher's name cut first.
- **Test plan:** visual check of a result row with a long publisher name, unit (row figures).
- **Sources:** our design.
- **Baseline:** `[ ]` no results page exists.
- **Arabic and RTL:** Rows mirror and figures follow the reader's digits.

### MKT-10204 What the block count does not say

- **Parent / sub-features:** child of MKT-10200, children MKT-10204.1 (no quality), MKT-10204.2 (no time), MKT-10204.3 (limits)
- **What it does:** Keeps a figure about size from reading as a figure about worth or effort.
- **Rules and edge cases:**
  - 1. No copy says a design with more blocks is better, fuller or more complete.
  - 2. The app never turns a block count into a time, a reading length or a number of pages.
  - 3. The app never shows an average block count across the marketplace.
  - 4. The app never marks a design as small or large, and the count stands as a figure alone.
  - 5. The app never counts a design's words and never shows a word figure.
  - 6. No copy calls the count a size, a weight or a measure.
  - 7. The help states in one sentence that a listing states how many blocks a design holds.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10200.
- **Acceptance:**
  - [ ] No quality claim.
  - [ ] No time or length from the count.
  - [ ] No average shown.
  - [ ] No small or large mark.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the listing's figures.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists.
- **Arabic and RTL:** The sentence is translated.
