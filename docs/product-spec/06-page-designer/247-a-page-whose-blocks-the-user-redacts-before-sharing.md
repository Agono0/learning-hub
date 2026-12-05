# 06.247 Page designer: a page whose blocks the user redacts before sharing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The check before sharing is DSG-4500, a block the user hides is DSG-14100, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-24700 A page whose blocks the user redacts before sharing

- **Parent / sub-features:** child of DSG-4500, children DSG-24700.1 (the redaction), DSG-24700.2 (the reader), DSG-24700.3 (limits)
- **What it does:** Lets a user cover words in a block before sharing a page, and never leaves the covered words in what a reader can copy.
- **Rules and edge cases:**
  - 1. A redacted stretch shows as covered and the app never shows the words under it to a reader, on the rule in DSG-4500.
  - 2. The app never keeps the redacted words in what a reader copies, on the rule in DSG-21304.
  - 3. A reader who reads the page sees a mark where the words were, on the rule in DSG-24702.
  - 4. The app never redacts words the user did not pick, on the rule in DSG-24701.
  - 5. A redaction the user removes brings the words back for the page's own owner only, on the rule in DSG-24703.
  - 6. The app never counts redacted words as visible ones, on the rule in DSG-16104.
  - 7. A page printed after a redaction prints the mark, on the rule in DSG-20104.
- **Data:** the block's own redactions.
- **API and events:** none.
- **UI:** the page; states: redacted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's redactions.
- **Dependencies:** DSG-4500.
- **Acceptance:**
  - [ ] Covered.
  - [ ] Not in a copy.
  - [ ] Mark shown.
  - [ ] Only picked words.
  - [ ] Printed with the mark.
- **Test plan:** unit (redaction stored), manual script (redact a name and copy the page as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a redaction.
- **Arabic and RTL:** The mark follows the page's own direction.

### DSG-24701 A redaction the user sets in the middle of a word

- **Parent / sub-features:** child of DSG-24700, children DSG-24701.1 (the edges), DSG-24701.2 (the user), DSG-24701.3 (limits)
- **What it does:** Keeps a redaction from covering half a word by accident, and never widens it without the user's say.
- **Rules and edge cases:**
  - 1. A redaction that starts or ends inside a word covers the whole word, on the rule in DSG-24700.
  - 2. The app never widens a redaction past the word it touches.
  - 3. A user who redacts part of a word sees the whole word covered at once.
  - 4. The app never covers a word beside the one the user picked.
  - 5. A redaction over two words covers both whole words, on the rule in DSG-24700.
  - 6. The app never shows the user the words under their own redaction on the shared page, on the rule in DSG-24700.
  - 7. A redaction removed gives back the whole word, on the rule in DSG-24703.
- **Data:** the block's own redactions.
- **API and events:** none.
- **UI:** the page; states: redaction edges.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's redactions.
- **Dependencies:** DSG-24700.
- **Acceptance:**
  - [ ] Whole word covered.
  - [ ] Nothing widened further.
  - [ ] Neighbours kept.
  - [ ] Two words both covered.
  - [ ] Removal restores.
- **Test plan:** unit (redaction edges), manual script (redact the middle of a word).
- **Sources:** our design.
- **Baseline:** no rule covers a redaction set inside a word at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24702 A redaction in a page a guest reads

- **Parent / sub-features:** child of DSG-24700, children DSG-24702.1 (the guest), DSG-24702.2 (the reader), DSG-24702.3 (limits)
- **What it does:** Shows a guest the mark and nothing under it, and never leaves a way round the redaction in the page's own code.
- **Rules and edge cases:**
  - 1. A guest sees the mark and no words under it, on the rule in DSG-24700.
  - 2. The app never sends the redacted words to a guest's own device, on the rule in DSG-21503.
  - 3. A guest who copies the page gets the mark, on the rule in DSG-21304.
  - 4. The app never shows a guest the words in a search inside the page, on the rule in DSG-21101.
  - 5. A guest link that expired shows no redacted page at all, on the rule in DSG-18100.
  - 6. The app never shows a guest the page's own history of the redaction, on the rule in DSG-4300.
  - 7. A guest who prints the page prints the mark, on the rule in DSG-20104.
- **Data:** the block's own redactions.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's redactions.
- **Dependencies:** DSG-24700.
- **Acceptance:**
  - [ ] Mark only.
  - [ ] Nothing sent.
  - [ ] Copy holds the mark.
  - [ ] Search finds nothing.
  - [ ] Printed with the mark.
- **Test plan:** unit (guest payload), manual script (open a redacted page as a guest and search it).
- **Sources:** our design.
- **Baseline:** no rule covers a redaction a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24703 A redaction the user removes

- **Parent / sub-features:** child of DSG-24700, children DSG-24703.1 (the removal), DSG-24703.2 (the user), DSG-24703.3 (limits)
- **What it does:** Brings the words back for the page's own owner when they remove a redaction, and never brings them back for a guest who already had the page.
- **Rules and edge cases:**
  - 1. A removed redaction shows the words to the page's own owner at once, on the rule in DSG-24700.
  - 2. The app never shows the words to a guest who opened the page before the removal, on the rule in DSG-21503.
  - 3. The app never keeps the redaction in the page's own history as a mark, on the rule in DSG-4300.
  - 4. A user who redacts the same words again sees the mark back.
  - 5. The app never changes the words under a redaction through a removal.
  - 6. A removal leaves the page's own count of words as it was, on the rule in DSG-16104.
  - 7. The app never tells a guest the redaction was removed.
- **Data:** the block's own redactions.
- **API and events:** none.
- **UI:** the page; states: redaction removed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's redactions.
- **Dependencies:** DSG-24700.
- **Acceptance:**
  - [ ] Words back for the owner.
  - [ ] Guest keeps the mark.
  - [ ] History clean.
  - [ ] Can redact again.
  - [ ] Count unchanged.
- **Test plan:** unit (redaction removed), manual script (redact, share, remove the redaction).
- **Sources:** our design.
- **Baseline:** no rule covers a redaction the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24704 What a redaction never changes

- **Parent / sub-features:** child of DSG-24700, children DSG-24704.1 (the limits), DSG-24704.2 (the reader), DSG-24704.3 (limits)
- **What it does:** Keeps a redaction a cover over words the user picked, and never a change to the words themselves or to the page's own record of them.
- **Rules and edge cases:**
  - 1. A redaction never changes the words under it, on the rule in DSG-9200.
  - 2. A redaction never changes another block's own text, on the rule in DSG-21101.
  - 3. A redaction never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 4. A redaction never changes the page's own outline, on the rule in DSG-14500.
  - 5. A redaction never changes what the page's own owner sees of the block, on the rule in DSG-24700.
  - 6. A redaction never reaches another page, on the rule in DSG-9400.
  - 7. A redaction never changes the page's own count of blocks, on the rule in DSG-16104.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any redaction.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's redactions.
- **Dependencies:** DSG-24700.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Other blocks untouched.
  - [ ] History honest.
  - [ ] Owner's view kept.
  - [ ] Nothing crosses pages.
- **Test plan:** unit (words stored), manual script (redact a stretch and read it as the owner).
- **Sources:** our design.
- **Baseline:** no rule covers what a redaction never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
