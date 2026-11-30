# 07.101 Design marketplace: a publisher's note to readers

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. A listing's description is MKT-9203; a licence line is MKT-9100.

### MKT-10100 A note a publisher adds to a listing

- **Parent / sub-features:** child of MKT-8300, children MKT-10100.1 (the note), MKT-10100.2 (where it sits), MKT-10100.3 (limits)
- **What it does:** Lets a publisher say one thing about an item after publishing, without editing its description.
- **Rules and edge cases:**
  - 1. A note holds at most two hundred characters and one paragraph, and it sits under the description.
  - 2. A publisher may write one note at a time, and writing a new one replaces the old rather than stacking.
  - 3. The app never dates a note and never shows how old it is, so a reader reads it as it stands.
  - 4. A note is never part of an install and never travels with the design's blocks.
  - 5. The app never writes a note on the publisher's behalf and never fills one from the item's blocks.
  - 6. A publisher can clear a note, and the listing then shows no note and no gap where one stood.
  - 7. The app never shows a note on a withdrawn item, on the rule in MKT-9900, though the publisher keeps its words.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page, the publisher's editor.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] Two hundred characters.
  - [ ] One note at a time.
  - [ ] No date on it.
  - [ ] Not installed with the design.
  - [ ] Clearing leaves no gap.
- **Test plan:** unit (replace and clear a note), check the listing after a withdrawal.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** The note takes the direction of the text the publisher types.

### MKT-10101 A note that says the design changed

- **Parent / sub-features:** child of MKT-10100, children MKT-10101.1 (changes), MKT-10101.2 (installed copies), MKT-10101.3 (limits)
- **What it does:** Keeps a note about a change from reading as a promise that installed copies changed too.
- **Rules and edge cases:**
  - 1. A note may say a design changed, and the app never says an installed copy changed with it.
  - 2. A design's blocks are fixed at install, on the rule in MKT-9301, so a note never reaches a page already built.
  - 3. The app never marks a note as an update and never shows a version beside it.
  - 4. The app never offers a reader an update to install and never re-installs a design on its own.
  - 5. A note that names a change shows as words and never as a list of what changed.
  - 6. The app never compares a note with an earlier one and never keeps an earlier note.
  - 7. The app never tells a reader that a design changed since they installed it.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10100.
- **Acceptance:**
  - [ ] Note never claims an installed copy changed.
  - [ ] No version shown.
  - [ ] No update offered.
  - [ ] No earlier notes kept.
  - [ ] No change notice to a reader.
- **Test plan:** unit (note after a design change), check an installed page.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing and no install record exist.
- **Arabic and RTL:** Direction follows the note's own text.

### MKT-10102 A note on an item with no description

- **Parent / sub-features:** child of MKT-10100, children MKT-10102.1 (the listing), MKT-10102.2 (the preview), MKT-10102.3 (limits)
- **What it does:** Keeps a listing readable when the publisher wrote a note and no description.
- **Rules and edge cases:**
  - 1. A listing with a note and no description draws the note under the item's name and shows no empty description.
  - 2. The app never treats a note as a description and never moves its words into the description field.
  - 3. A listing with neither draws its facts, its preview and its licence, on the rule in MKT-9603.
  - 4. The app never asks a publisher to write a description when they write a note.
  - 5. A note's words are drawn as the publisher wrote them, and the app never adds a heading above them.
  - 6. The app never counts a note's words or shows a limit reached.
  - 7. A listing with a note but no description installs as any listing does.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10100.
- **Acceptance:**
  - [ ] Note drawn without a description.
  - [ ] Note never moved into the description.
  - [ ] Facts and preview still drawn.
  - [ ] No heading above the note.
  - [ ] Install unaffected.
- **Test plan:** unit (listing with a note only), visual check of the listing.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists.
- **Arabic and RTL:** Direction follows the note's own text.

### MKT-10103 A note on a listing in another language

- **Parent / sub-features:** child of MKT-10100, children MKT-10103.1 (language), MKT-10103.2 (direction), MKT-10103.3 (limits)
- **What it does:** Keeps a note in a language of its own readable on a listing written in another.
- **Rules and edge cases:**
  - 1. A note shows in the language the publisher wrote it, and the app never translates it.
  - 2. The listing's language line, on the rule in MKT-9200, covers the description and the note together and is never shown twice.
  - 3. A note in Arabic draws right to left inside an English listing and keeps its punctuation with its words.
  - 4. The app never infers a note's language from the description's.
  - 5. A note mixing two languages draws as the publisher wrote it, and the app never reorders the runs.
  - 6. The app never adds a direction mark to a note's words.
  - 7. The app never hides a note because its language differs from the reader's.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-10100.
- **Acceptance:**
  - [ ] Note as written.
  - [ ] One language line.
  - [ ] Direction kept inside another listing.
  - [ ] Mixed runs not reordered.
  - [ ] Note never hidden.
- **Test plan:** visual check of an Arabic note on an English listing, unit (language line count).
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no listing exists.
- **Arabic and RTL:** This entry is the direction case.

### MKT-10104 What a note does not do

- **Parent / sub-features:** child of MKT-10100, children MKT-10104.1 (no notices), MKT-10104.2 (no editing of the item), MKT-10104.3 (limits)
- **What it does:** Keeps a note from reaching anyone who did not open the listing.
- **Rules and edge cases:**
  - 1. The app never sends a note to a reader, by mail, by message or in the app.
  - 2. A note never changes an item's blocks, its licence or its categories, and it is words alone.
  - 3. The app never shows a note in search results or in a category's browse, on the rule in MKT-9400.
  - 4. A note is never shown to a person who has not opened the listing, and it carries no reader's name.
  - 5. The app never counts how many readers saw a note.
  - 6. No copy calls a note a news item, an announcement or a changelog.
  - 7. The help states in one sentence that a note is one line under a listing's description.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10100.
- **Acceptance:**
  - [ ] No notices.
  - [ ] Nothing else changed by a note.
  - [ ] Not in results.
  - [ ] No view counts.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the note's fields.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists.
- **Arabic and RTL:** The sentence is translated.
