# 09.63 Workspace glossary

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (notes) and `packages/core/src/online/index.ts` (`filterContentSafety`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A workspace keeps one list of terms with definitions that members can link from cards and pages.

### COL-660 A glossary term

- **Parent / sub-features:** parent COL-140, children COL-660.1 to COL-660.2
- **What it does:** Defines a term with a short definition.
- **Rules and edge cases:**
  1. A term is at most 80 characters and a definition at most 1,000 (proposal).
  2. Terms are unique per workspace, compared after trimming and case folding.
  3. Owners and editors can add and edit; readers can only read.
  4. A workspace holds at most 2,000 terms (proposal).
  5. A term can carry up to 5 aliases (proposal).
  6. A test asserts the uniqueness rule and the caps.
- **Data:** term rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/terms`; event `term.created`.
- **UI:** a glossary tab.
- **Repo placement:** `packages/core/src/glossary/term.ts` (new).
- **Dependencies:** COL-140
- **Acceptance:**
  - [ ] Terms are unique.
  - [ ] Caps hold.
  - [ ] Readers cannot edit.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No glossary exists.
- **Arabic and RTL:** Terms keep their own direction; matching ignores Arabic diacritics.

### COL-661 Linking a term from content

- **Parent / sub-features:** parent COL-660, children COL-661.1 to COL-661.2
- **What it does:** Lets a card or page show a term definition on tap.
- **Rules and edge cases:**
  1. Authors link a term by selecting it or by typing a marker.
  2. A link stores the term id, not the text.
  3. Renaming a term updates all links.
  4. Deleting a term turns links into plain text.
  5. Linked terms show the definition in a popover and never navigate away.
  6. A test asserts the rename and delete behavior.
- **Data:** link marks in content.
- **API and events:** none.
- **UI:** a popover.
- **Repo placement:** `packages/core/src/glossary/link.ts` (new).
- **Dependencies:** COL-660
- **Acceptance:**
  - [ ] Links hold ids.
  - [ ] Rename propagates.
  - [ ] Delete leaves plain text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No term links exist.
- **Arabic and RTL:** The popover opens toward the text direction.

### COL-662 Terms in a copy or export

- **Parent / sub-features:** parent COL-660, children COL-662.1 to COL-662.2
- **What it does:** States what travels with content.
- **Rules and edge cases:**
  1. A shared deck carries definitions of terms it links, as plain text.
  2. A copy into another workspace turns links into plain text unless the term exists there by the same name.
  3. A workspace bundle carries the glossary (COL-441).
  4. An export to a file carries linked definitions in an appendix.
  5. An import never creates glossary terms.
  6. A test asserts the plain text fallback.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/glossary/portability.ts` (new).
- **Dependencies:** COL-660, COL-441
- **Acceptance:**
  - [ ] Copies fall back to text.
  - [ ] Bundles carry the glossary.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No glossary portability exists.
- **Arabic and RTL:** The appendix keeps term direction.

### COL-663 Suggesting a term

- **Parent / sub-features:** parent COL-660, children COL-663.1 to COL-663.2
- **What it does:** A reader proposes a term.
- **Rules and edge cases:**
  1. Readers can suggest a term and definition.
  2. Editors accept, edit or decline, as with card proposals (COL-652).
  3. Suggestions are limited to 10 open per member (proposal).
  4. A suggestion that duplicates a term shows the existing one.
  5. Content safety filtering applies (`filterContentSafety`).
  6. A test asserts the duplicate check.
- **Data:** none.
- **API and events:** `POST /api/terms/suggestions`.
- **UI:** a suggest action.
- **Repo placement:** `packages/core/src/glossary/suggest.ts` (new).
- **Dependencies:** COL-660, COL-652
- **Acceptance:**
  - [ ] Readers suggest.
  - [ ] Duplicates are caught.
  - [ ] Filtering applies.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `filterContentSafety` exists in `packages/core/src/online/index.ts`; glossary suggestion does not.
- **Arabic and RTL:** Matching ignores diacritics.

### COL-664 Terms and search

- **Parent / sub-features:** parent COL-660, children COL-664.1 to COL-664.2
- **What it does:** States how terms appear in search.
- **Rules and edge cases:**
  1. Search finds terms by name and alias before cards.
  2. Results show the definition's first 120 characters (proposal).
  3. A term result links to the glossary entry.
  4. Search respects the member's read access.
  5. Aliases never show as separate results.
  6. A test asserts the order and the alias rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a terms group in results.
- **Repo placement:** `packages/core/src/glossary/search.ts` (new).
- **Dependencies:** COL-660, COL-430
- **Acceptance:**
  - [ ] Terms rank first.
  - [ ] Aliases fold into one result.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No term search exists.
- **Arabic and RTL:** Arabic matching ignores diacritics.

### COL-665 Deleting and merging terms

- **Parent / sub-features:** parent COL-660, children COL-665.1 to COL-665.2
- **What it does:** States owner actions on terms.
- **Rules and edge cases:**
  1. Owners can merge two terms; the second becomes an alias of the first.
  2. Links to the merged term point to the first.
  3. Deleting a term needs a confirm stating how many links it has.
  4. A deleted term sits in trash for 30 days (proposal).
  5. Restoring a term restores its links as they were.
  6. A test asserts the merge redirect.
- **Data:** none.
- **API and events:** none.
- **UI:** merge and delete actions.
- **Repo placement:** `packages/core/src/glossary/merge.ts` (new).
- **Dependencies:** COL-660, HIS-194
- **Acceptance:**
  - [ ] Merge redirects links.
  - [ ] Delete needs a count.
  - [ ] Restore brings links back.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No term merge exists.
- **Arabic and RTL:** None.
