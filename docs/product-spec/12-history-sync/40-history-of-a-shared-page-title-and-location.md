# 12.40 History of a shared page's title and location

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (notes, `deletedAt` on pages), HIS-029 (versions), HIS-300 to HIS-305 (page timeline), HIS-310 to HIS-315 (moving content), HIS-323 (link history), COL-260 (review dates). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A page's body has versions. Its title, its parent page and its workspace are stored as current values, so nobody can tell when a page was renamed, moved or why a link to it broke. These entries state the history kept for the page's own identity, separate from its content.

### HIS-460 A rename is a recorded event

- **Parent / sub-features:** parent HIS-300, children HIS-460.1 to HIS-460.3
- **What it does:** Records each title change with the old and new title, the actor and the time.
- **Rules and edge cases:**
  1. A title change writes a row with old title, new title, actor and time.
  2. A change that differs only in case or in trailing spaces is not recorded.
  3. A title changed by an import or a sync merge records the source as the actor (HIS-034).
  4. Renames are shown in the page timeline in time order with the content versions (HIS-300).
  5. A rename does not create a content version.
  6. A test asserts the case-only rule and the no-new-version rule.
- **Data:** title history rows; no new table.
- **API and events:** page update path; event `page.renamed`.
- **UI:** timeline rows reading "renamed from X to Y".
- **Repo placement:** `packages/core/src/history/title.ts` (new).
- **Dependencies:** HIS-300, HIS-029, HIS-034.
- **Acceptance:**
  - [ ] Four fields per rename row.
  - [ ] Case-only changes are ignored.
  - [ ] Import and merge renames name their source.
  - [ ] No content version is created.
- **Test plan:** unit tests per rule; a case-only test; a merge test.
- **Sources:** none external.
- **Baseline:** [ ] The title is a current value with no history.
- **Arabic and RTL:** Both titles keep their own direction in the timeline row.

### HIS-461 Restoring a title from history

- **Parent / sub-features:** parent HIS-460, children HIS-461.1 to HIS-461.2
- **What it does:** States what restoring an old title does and who may do it.
- **Rules and edge cases:**
  1. A member with edit access can restore any earlier title.
  2. The restore writes a new rename row, so the history keeps the round trip.
  3. A title already used by another page in the same workspace is allowed and the collision is not resolved.
  4. Restoring a title does not move the page or change its id.
  5. A restored title on a page with a pending review keeps the review date (COL-260).
  6. A test asserts the round-trip rows and the allowed collision.
- **Data:** none.
- **API and events:** `POST /api/pages/:id/title/restore`; event `page.renamed`.
- **UI:** a restore action on each rename row.
- **Repo placement:** `packages/core/src/history/title-restore.ts` (new).
- **Dependencies:** HIS-460, COL-260.
- **Acceptance:**
  - [ ] Edit access may restore a title.
  - [ ] The round trip appears as two rows.
  - [ ] Collisions are allowed.
  - [ ] The review date is unchanged.
- **Test plan:** unit tests per rule; a round-trip test.
- **Sources:** none external.
- **Baseline:** [ ] Titles cannot be restored because they have no history.
- **Arabic and RTL:** The restore confirmation is Arabic-ready.

### HIS-462 A move between parents

- **Parent / sub-features:** parent HIS-460, children HIS-462.1 to HIS-462.2
- **What it does:** Records each change of parent page with the old and new parent.
- **Rules and edge cases:**
  1. A move writes a row with old parent, new parent, actor and time.
  2. A move between workspaces writes one row of kind workspace move with both workspace ids (HIS-310).
  3. A move into a page that would create a cycle is refused and nothing is recorded (HIS-314).
  4. Sub-pages move with the page and the rows record the moved page only, with the count of sub-pages.
  5. A move that only reorders siblings is not recorded, because position is not identity.
  6. A test asserts the cycle refusal and the sibling-order rule.
- **Data:** location history rows; no new table.
- **API and events:** move path; event `page.moved`.
- **UI:** timeline rows reading "moved from X to Y".
- **Repo placement:** `packages/core/src/history/location.ts` (new).
- **Dependencies:** HIS-460, HIS-310, HIS-314.
- **Acceptance:**
  - [ ] Parent changes are recorded with both parents.
  - [ ] A workspace move records both workspace ids.
  - [ ] A refused move records nothing.
  - [ ] Sibling reorder is not recorded.
- **Test plan:** unit tests per rule; a cycle test.
- **Sources:** none external.
- **Baseline:** [ ] The parent page is a current value with no history.
- **Arabic and RTL:** Page titles in the row keep their own direction.

### HIS-463 Why a link broke

- **Parent / sub-features:** parent HIS-460, children HIS-463.1 to HIS-463.2
- **What it does:** Uses title and location history to explain a broken link.
- **Rules and edge cases:**
  1. A broken link states the last known title and the time the target stopped resolving.
  2. If the target was renamed, the message names the new title.
  3. If the target moved, the message names the new parent and workspace when the reader may open it.
  4. If the reader may not open the target, the message states only that the target is unavailable (COL-121).
  5. A link whose target is in the trash states the days left before deletion (HIS-203).
  6. A test asserts the four message shapes.
- **Data:** none.
- **API and events:** link resolution reads history; no new event.
- **UI:** the broken-link row with its explanation.
- **Repo placement:** `packages/core/src/history/link-explain.ts` (new).
- **Dependencies:** HIS-460, HIS-462, HIS-323, COL-121.
- **Acceptance:**
  - [ ] Four message shapes exist.
  - [ ] A rename is named.
  - [ ] A move is named only when readable.
  - [ ] A trashed target states days left.
- **Test plan:** unit tests per shape; a permission test.
- **Sources:** none external.
- **Baseline:** [ ] Broken links state nothing about why they broke.
- **Arabic and RTL:** The explanation follows the reader's locale with titles in their own direction.

### HIS-464 Identity changes and review dates

- **Parent / sub-features:** parent HIS-460, children HIS-464.1 to HIS-464.2
- **What it does:** States whether a rename or a move counts as a change for staleness and review.
- **Rules and edge cases:**
  1. A rename does not make a page stale (COL-261).
  2. A move does not make a page stale.
  3. Both appear in the timeline, so a reviewer can see them.
  4. A review that asks for a title change records the request as a review outcome, not a rename (COL-264).
  5. A page restored from trash keeps its pre-trash rename history and gains a restore row (HIS-303).
  6. A test asserts that neither rename nor move changes staleness.
- **Data:** none.
- **API and events:** none.
- **UI:** review screens ignore identity changes in their stale calculation.
- **Repo placement:** `packages/core/src/history/staleness.ts` (new).
- **Dependencies:** HIS-460, HIS-462, COL-261, COL-264.
- **Acceptance:**
  - [ ] Rename does not cause staleness.
  - [ ] Move does not cause staleness.
  - [ ] Both appear in the timeline.
  - [ ] A restored page keeps its rename history.
- **Test plan:** unit tests per rule; a staleness test.
- **Sources:** none external.
- **Baseline:** [ ] Staleness reads content changes only, because identity changes are not recorded.
- **Arabic and RTL:** None beyond titles keeping their own direction.

### HIS-465 Keeping and exporting identity history

- **Parent / sub-features:** parent HIS-460, children HIS-465.1 to HIS-465.2
- **What it does:** States how long rename and move rows are kept and how they leave with an export.
- **Rules and edge cases:**
  1. Identity rows are kept as long as the page exists, and 30 days after it is deleted (proposal).
  2. They are included in a page's timeline export (HIS-305).
  3. They are included in a workspace bundle's sidecar (COL-440).
  4. They are not included in an own-contributions export, because they are not contributions (HIS-290).
  5. A cleared history for one page clears its identity rows too and the clear is recorded.
  6. A test asserts the export inclusion and the exclusion from contributions.
- **Data:** none.
- **API and events:** export paths read history; no new event.
- **UI:** the timeline export includes the rows.
- **Repo placement:** `packages/core/src/history/export-identity.ts` (new).
- **Dependencies:** HIS-460, HIS-305, COL-440, HIS-290.
- **Acceptance:**
  - [ ] Rows live as long as the page plus 30 days.
  - [ ] Timeline export includes them.
  - [ ] Bundle sidecar includes them.
  - [ ] Contributions export excludes them.
- **Test plan:** unit tests per rule; an export-inclusion test.
- **Sources:** none external; the 30-day tail is our proposal.
- **Baseline:** [ ] No identity rows exist, so nothing can be kept or exported.
- **Arabic and RTL:** Exported rows keep titles in their own direction.
