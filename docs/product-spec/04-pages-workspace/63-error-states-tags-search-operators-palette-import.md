# 04.63 Error and state detail for tags, search, operators, palette and Markdown import

**Status:** reachable - `packages/core/src/import/encoding.ts` exists and the import graph reaches it; `packages/core/tests/notes-markdown-roundtrip.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-050, PGS-040, PGS-041, PGS-060 and PGS-100. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-050, 040, 041, 060 and 100 state the main rules; failure and state detail is not written out.

### PGS-760 [ ] Tag name normalization

- **Parent / sub-features:** deepens PGS-050. Children .1 rules, .2 states, .3 errors.
- **What it does:** Names are unique after case folding and Arabic normalization, per PGS-050 rule 1.
- **Rules and edge cases:**
  1. Names are unique after case folding and Arabic normalization, per PGS-050 rule 1.
  2. A second attempt at the same name opens the existing tag.
  3. Arabic letters are never truncated at the first non ASCII character, per rule 4.
  4. A name is 1 to 60 characters after trim.
  5. A slash makes a nested tag and each segment follows the same rules.
  6. Names cannot start or end with a slash.
  7. Spaces inside a name become hyphens in inline form only.
  8. Normalization is one function used by index, search and registry.
- **Data:** none new.
- **API and events:** `POST /api/tags`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/tags/normalize.ts` (new).
- **Dependencies:** PGS-050
- **Acceptance:**
  - [ ] Duplicate opens existing tag.
  - [ ] Arabic is kept whole.
  - [ ] Leading slash refused.
- **Test plan:** normalization tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-761 [ ] Tag rename and merge

- **Parent / sub-features:** deepens PGS-050. Children .1 rules, .2 states, .3 errors.
- **What it does:** Rename and merge are one transaction and one undo step, per PGS-050 rule 2.
- **Rules and edge cases:**
  1. Rename and merge are one transaction and one undo step, per PGS-050 rule 2.
  2. Text usages are rewritten through the block model, never by string replace.
  3. A merge shows the usage count before confirm.
  4. A failed merge changes nothing.
  5. Merging a tag into its own child is refused.
  6. Offline merges queue and validate on reconnect.
  7. A merge leaves an alias so old inline text still resolves.
  8. Rename and merge are audit events for shared workspaces.
- **Data:** none new.
- **API and events:** `POST /api/tags/[id]/merge`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/tags/merge.ts` (new).
- **Dependencies:** PGS-050
- **Acceptance:**
  - [ ] Failure changes nothing.
  - [ ] Merge into child refused.
  - [ ] Old text still resolves.
- **Test plan:** merge tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-762 [ ] Tag counts and colors

- **Parent / sub-features:** deepens PGS-050. Children .1 rules, .2 states, .3 errors.
- **What it does:** Counts exclude archived pages unless the toggle says otherwise, per PGS-050 rule 5.
- **Rules and edge cases:**
  1. Counts exclude archived pages unless the toggle says otherwise, per PGS-050 rule 5.
  2. The toggle state is remembered.
  3. A tag over 10000 usages shows a count without loading rows, per rule 6.
  4. The filtered view paginates at 100.
  5. A color must pass the contrast check in both themes, per rule 7.
  6. A failing color is reported with the measured ratio.
  7. The required ratio is 4.5 to 1 for text and 3 to 1 for chips.
  8. Deleting a parent asks before deleting children, per rule 3.
- **Data:** none new.
- **API and events:** `PATCH /api/tags/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/tags/color.ts` (new).
- **Dependencies:** PGS-050
- **Acceptance:**
  - [ ] Failing color shows ratio.
  - [ ] 10000 plus is not loaded.
  - [ ] Parent delete asks.
- **Test plan:** color tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-763 [ ] Search index freshness

- **Parent / sub-features:** deepens PGS-040. Children .1 rules, .2 states, .3 errors.
- **What it does:** Editing a block updates its document within one second, per PGS-040 rule 1.
- **Rules and edge cases:**
  1. Editing a block updates its document within one second, per PGS-040 rule 1.
  2. The workspace is never reindexed for one edit.
  3. Index data stays on device and out of sync, per rule 4.
  4. A new device rebuilds in batches of 500 documents.
  5. Progress shows during the rebuild and search still works with partial results labeled.
  6. A corrupt index is dropped and rebuilt with a notice.
  7. A rebuild never blocks editing.
  8. Index size is shown in the usage panel.
- **Data:** none new.
- **API and events:** none; local.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/search-index.ts` (new).
- **Dependencies:** PGS-040
- **Acceptance:**
  - [ ] One second freshness.
  - [ ] Partial results are labeled.
  - [ ] Corrupt index rebuilds.
- **Test plan:** index tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-764 [ ] Search access and fallback

- **Parent / sub-features:** deepens PGS-040. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page the user cannot read returns no result and no count, per PGS-040 rule 3.
- **Rules and edge cases:**
  1. A page the user cannot read returns no result and no count, per PGS-040 rule 3.
  2. The access check runs at query time.
  3. A hit in a block returns the page with an anchor, per rule 6.
  4. Two hits in one page collapse into one row with a hit count.
  5. A query over 200 characters is truncated, per rule 5.
  6. The UI shows the truncation.
  7. When FTS5 is missing the search falls back to LIKE and reports mode like, per rule 7.
  8. The UI discloses the degraded ranking.
- **Data:** none new.
- **API and events:** `GET /api/search`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/query.ts` (new).
- **Dependencies:** PGS-040
- **Acceptance:**
  - [ ] No count for unreadable pages.
  - [ ] Truncation is shown.
  - [ ] Fallback discloses mode.
- **Test plan:** query tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-765 [ ] Arabic query variants

- **Parent / sub-features:** deepens PGS-040. Children .1 rules, .2 states, .3 errors.
- **What it does:** Normalization folds alef forms, ya and ta marbuta, per PGS-040 rule 2.
- **Rules and edge cases:**
  1. Normalization folds alef forms, ya and ta marbuta, per PGS-040 rule 2.
  2. Tashkeel and tatweel are stripped.
  3. Arabic Indic digits map to Latin digits.
  4. Latin is lowercased.
  5. A query in any variant finds any variant.
  6. Highlighting maps back to original text offsets.
  7. Normalized text is never shown to the user.
  8. A fixture of 50 variant pairs is tested.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/arabic-fold.ts` (new).
- **Dependencies:** PGS-040
- **Acceptance:**
  - [ ] Variants match.
  - [ ] Highlight offsets are right.
  - [ ] Normalized text not shown.
- **Test plan:** fold tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-766 [ ] Operator parsing errors

- **Parent / sub-features:** deepens PGS-041. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every operator parses to a typed syntax tree, per PGS-041 rule 1.
- **Rules and edge cases:**
  1. Every operator parses to a typed syntax tree, per PGS-041 rule 1.
  2. An unknown operator is reported as unknown, not treated as text.
  3. An unbalanced quote is an error with its position, per rule 3.
  4. Every failure is a typed error with a character range that the input underlines, per rule 7.
  5. The parser never throws into the UI.
  6. Errors show one at a time, first in order.
  7. A valid part of a query still runs when one operator is unknown only if the user chooses Run anyway.
  8. Error text is translated.
- **Data:** none new.
- **API and events:** client and server parser.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/parser.ts` (new).
- **Dependencies:** PGS-041
- **Acceptance:**
  - [ ] Range is underlined.
  - [ ] Parser never throws.
  - [ ] Unknown operator is reported.
- **Test plan:** parser tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-767 [ ] Operator semantics

- **Parent / sub-features:** deepens PGS-041. Children .1 rules, .2 states, .3 errors.
- **What it does:** A tag operator matches the exact tag and descendants, while text #bio matches literal text, per PGS-041 rule 2.
- **Rules and edge cases:**
  1. A tag operator matches the exact tag and descendants, while text #bio matches literal text, per PGS-041 rule 2.
  2. Both rules are in the help panel.
  3. A minus negates only its term, and a negated operator applies to its whole result, per rule 4.
  4. A quoted phrase keeps spaces and operators literal, per rule 3.
  5. Date operators use the user zone.
  6. Relative dates like 7d count from now.
  7. An empty result shows the parsed query as chips.
  8. Operators are case insensitive except quoted text.
- **Data:** none new.
- **API and events:** search route.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/semantics.ts` (new).
- **Dependencies:** PGS-041
- **Acceptance:**
  - [ ] Descendants match for tag operator.
  - [ ] Negation scope is right.
  - [ ] Date zone is the user zone.
- **Test plan:** semantic tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-768 [ ] Saved searches

- **Parent / sub-features:** deepens PGS-041. Children .1 rules, .2 states, .3 errors.
- **What it does:** A saved search stores its text and shows in the sidebar, per PGS-041 rule 5.
- **Rules and edge cases:**
  1. A saved search stores its text and shows in the sidebar, per PGS-041 rule 5.
  2. Results refresh live.
  3. A deleted tag or path shows a warning chip and the rest still runs, per rule 6.
  4. Up to 50 saved searches per person.
  5. Names are 1 to 60 characters.
  6. A saved search is private unless shared.
  7. A broken search never blocks the sidebar.
  8. Deleting asks no confirm and is undoable for 10 seconds.
- **Data:** none new.
- **API and events:** `/api/saved-searches`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PGS-041
- **Acceptance:**
  - [ ] Warning chip shows.
  - [ ] 51st refused.
  - [ ] Undo for 10 seconds.
- **Test plan:** saved search tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-769 [ ] Palette modes and focus

- **Parent / sub-features:** deepens PGS-060. Children .1 rules, .2 states, .3 errors.
- **What it does:** A bare query searches, a leading greater than switches to commands and a leading at sign to jump, per PGS-060 rule 1.
- **Rules and edge cases:**
  1. A bare query searches, a leading greater than switches to commands and a leading at sign to jump, per PGS-060 rule 1.
  2. Deleting the prefix returns to the previous mode with the query intact, per rule 2.
  3. Escape clears a nonempty input and a second Escape closes, per rule 3.
  4. The palette opens with a cleared query, per rule 4.
  5. A seeded query selects its text, per rule 5.
  6. It never opens over a blocking dialog or twice, per rule 6.
  7. Focus is trapped and restored on close, per rule 7.
  8. The mode chip names the active mode for screen readers.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/palette/modes.ts` (new).
- **Dependencies:** PGS-060
- **Acceptance:**
  - [ ] Prefix removal restores mode.
  - [ ] No second instance.
  - [ ] Focus is restored.
- **Test plan:** palette tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-770 [ ] Markdown import fidelity

- **Parent / sub-features:** deepens PGS-100. Children .1 rules, .2 states, .3 errors.
- **What it does:** A folder becomes a parent page and an empty folder an empty page, per PGS-100 rule 1.
- **Rules and edge cases:**
  1. A folder becomes a parent page and an empty folder an empty page, per PGS-100 rule 1.
  2. Frontmatter maps to properties and an unknown key stays as a text property, per rule 2.
  3. A ragged table imports with empty cells, per rule 6.
  4. Wikilinks resolve by file name then alias and unresolved ones become records, per rule 3.
  5. Missing assets leave link text with a broken marker, per rule 4.
  6. The report counts pages, assets and unresolved links.
  7. A failed file is skipped and listed, others continue.
  8. Import size cap is 200 MB per run.
- **Data:** none new.
- **API and events:** `POST /api/import/markdown`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/markdown.ts` (new).
- **Dependencies:** PGS-100
- **Acceptance:**
  - [ ] Unknown key is kept.
  - [ ] Failed file is listed.
  - [ ] Over 200 MB refused.
- **Test plan:** import tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-771 [ ] Import encoding and repeat runs

- **Parent / sub-features:** deepens PGS-100. Children .1 rules, .2 states, .3 errors.
- **What it does:** A file that is not valid UTF-8 is decoded as Windows-1256 when it has Arabic byte sequences, per PGS-100 rule 5.
- **Rules and edge cases:**
  1. A file that is not valid UTF-8 is decoded as Windows-1256 when it has Arabic byte sequences, per PGS-100 rule 5.
  2. The report names the encoding used.
  3. A file with mixed bad bytes is imported with replacement marks and listed.
  4. Importing the same folder twice creates new pages, per rule 7.
  5. The report states the count of new pages.
  6. A dry run lists names and counts only.
  7. Line endings are normalized to newline.
  8. A byte order mark is stripped.
- **Data:** none new.
- **API and events:** import routes.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/encoding.ts` (new).
- **Dependencies:** PGS-100
- **Acceptance:**
  - [ ] Windows-1256 is detected.
  - [ ] Repeat creates copies.
  - [ ] BOM is stripped.
- **Test plan:** encoding tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
