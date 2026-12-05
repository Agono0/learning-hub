# 06.32 Page designer: comparing versions

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-3200 Comparing two versions of a page

- **Parent / sub-features:** child of DSG-2200, children DSG-3200.1 (choice), DSG-3200.2 (view), DSG-3200.3 (limits)
- **What it does:** Lets a user pick any two saved versions and see what changed between them, including block moves and style changes that a text diff would miss.
- **Rules and edge cases:**
  - 1. Two versions can be compared from page history, chosen by time and author.
  - 2. The comparison covers block text, block type, position, style overrides, page properties and language settings.
  - 3. The view defaults to side by side on a wide screen and to a single pane toggle on a narrow one.
  - 4. Comparison never writes anything and never restores a version; restoring is a separate action with its own confirmation.
  - 5. A version whose page no longer exists in that form still compares from its stored snapshot.
  - 6. Comparing a version with itself shows an empty diff with a line saying nothing changed, not a blank screen.
  - 7. The comparison is read only for viewers with history access and absent for readers without it.
- **Data:** version snapshots, diff result.
- **API and events:** none.
- **UI:** a comparison view reachable from history.
- **Repo placement:** page history, diff view.
- **Dependencies:** DSG-2200.
- **Acceptance:**
  - [ ] Any two versions comparable.
  - [ ] Covers text, position, style and properties.
  - [ ] Never writes or restores.
  - [ ] Absent without history access.
- **Test plan:** integration (compare two versions after a style change), permission test (reader without history).
- **Sources:** our design.
- **Baseline:** `[ ]` no version comparison.
- **Arabic and RTL:** The comparison renders each side in its own direction; labels translated.

### DSG-3201 How changes are marked

- **Parent / sub-features:** child of DSG-3200, children DSG-3201.1 (marking), DSG-3201.2 (kinds), DSG-3201.3 (limits)
- **What it does:** Marks changes so they are readable without relying on colour alone, including for a page in Arabic where a left to right diff would confuse.
- **Rules and edge cases:**
  - 1. Added content is marked with a plus sign and an underline, removed content with a minus and a strikethrough, and changed content with both sides shown.
  - 2. Colour is used as well as the marks, never instead of them.
  - 3. A moved block is marked with an arrow and its old and new position in grid units, not shown as a delete plus an add.
  - 4. A style change is shown as a property list with old and new values, not as a visual difference alone.
  - 5. Block level changes are grouped under the block's title so a long page reads in sections.
  - 6. The marks are exposed to assistive technology as text words, not as symbols only.
  - 7. In RTL the diff runs right to left, and the plus and minus marks stay on the leading edge of each line.
- **Data:** diff marks per change kind.
- **API and events:** none.
- **UI:** marked diff lines.
- **Repo placement:** diff view.
- **Dependencies:** DSG-3200, DSG-1702.
- **Acceptance:**
  - [ ] Marks independent of colour.
  - [ ] Moves shown as moves.
  - [ ] Style changes as property lists.
  - [ ] RTL diff runs right to left.
- **Test plan:** visual check in both directions, a11y pass, unit (move detection).
- **Sources:** our design.
- **Baseline:** `[ ]` no diff marking.
- **Arabic and RTL:** Marks mirror with the line direction; assistive text uses translated words.

### DSG-3202 Restoring from a comparison

- **Parent / sub-features:** child of DSG-3200, children DSG-3202.1 (restore), DSG-3202.2 (scope), DSG-3202.3 (limits)
- **What it does:** Lets a user restore a whole version or a single block from the comparison, with a preview of what the page becomes.
- **Rules and edge cases:**
  - 1. Restoring a whole version is one action with a confirmation that names the version time and author.
  - 2. Restoring one block from an older version is available from the diff, and it keeps the block's current position.
  - 3. Both restores write a new version rather than rewriting history, and the restored from version is named.
  - 4. A restore never deletes versions made after the one restored, so nothing is lost.
  - 5. A block that no longer exists in the current page can be restored from an older version, and it arrives at the end of its former container with a note.
  - 6. Restoring is refused for a viewer without edit rights, with the reason stated.
  - 7. A restore is recorded in page history with the version it came from, so the chain is readable.
- **Data:** restore records linking versions.
- **API and events:** none.
- **UI:** restore actions in the comparison and a preview.
- **Repo placement:** page history, page service.
- **Dependencies:** DSG-3200, DSG-2200.
- **Acceptance:**
  - [ ] Whole version and single block restore.
  - [ ] Writes a new version, never rewrites.
  - [ ] Later versions kept.
  - [ ] Restore source recorded.
- **Test plan:** integration (restore a block and check history), permission test (viewer without edit).
- **Sources:** our design.
- **Baseline:** `[ ]` no restore from diff.
- **Arabic and RTL:** Confirmation text translated; block titles keep their direction.

### DSG-3203 Comparing across a long history

- **Parent / sub-features:** child of DSG-3200, children DSG-3203.1 (list), DSG-3203.2 (filter), DSG-3203.3 (limits)
- **What it does:** Keeps version history usable when a page has hundreds of versions, without paging through them one by one.
- **Rules and edge cases:**
  - 1. History lists versions newest first, 50 at a time, with author, time and a one line summary of what changed.
  - 2. Versions can be filtered by author and by date range, and the count of matches is shown.
  - 3. Consecutive versions by the same author within 10 minutes are grouped into one row that can be expanded.
  - 4. A named version can be marked as a milestone by an editor, and milestones are listed separately.
  - 5. Milestones are never deleted automatically when old versions are pruned; a pruned milestone keeps its snapshot.
  - 6. The summary line names the change kind, such as text edited or layout changed, and never quotes content.
  - 7. Loading more versions never blocks the comparison already open.
- **Data:** version list, milestone flags.
- **API and events:** none.
- **UI:** a filterable version list with grouped rows.
- **Repo placement:** page history.
- **Dependencies:** DSG-3200.
- **Acceptance:**
  - [ ] 50 per page with author, time and summary.
  - [ ] Filter by author and date.
  - [ ] Grouping within 10 minutes by one author.
  - [ ] Milestones survive pruning.
- **Test plan:** integration (create 120 versions and filter), unit (grouping), retention test (prune with a milestone).
- **Sources:** our design.
- **Baseline:** `[ ]` no version list.
- **Arabic and RTL:** The list mirrors; times locale formatted; summaries translated.

### DSG-3204 Who can see history and diffs

- **Parent / sub-features:** child of DSG-3200, children DSG-3204.1 (access), DSG-3204.2 (content), DSG-3204.3 (limits)
- **What it does:** Keeps version history and diffs to people with edit or history rights, so a shared page does not leak what it used to say.
- **Rules and edge cases:**
  - 1. History and diffs are available to page editors and to anyone granted history access, and not to plain readers.
  - 2. A guest link viewer never sees history or a diff (DSG-2901 rules apply).
  - 3. A diff never shows content from a block the viewer cannot currently read; that block's changes show as a count.
  - 4. Restoring is available only with edit rights, not with history access alone.
  - 5. Removing history access takes effect on the next request.
  - 6. A workspace admin can read history for audit purposes, and the access is recorded in the workspace audit log.
  - 7. A test asserts the diff renderer applies block level access checks, not only page level ones.
- **Data:** history access grants.
- **API and events:** none.
- **UI:** history entry points hidden without access.
- **Repo placement:** page history, access checks.
- **Dependencies:** DSG-3200, DSG-2000.
- **Acceptance:**
  - [ ] Readers without history access see none.
  - [ ] Block level checks in diffs.
  - [ ] Restore needs edit rights.
  - [ ] Admin reads are audited.
- **Test plan:** permission matrix tests, unit (block level check), audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no history access rules.
- **Arabic and RTL:** Not applicable beyond translated labels.

### DSG-3205 Comparison in exports and for audits

- **Parent / sub-features:** child of DSG-3200, children DSG-3205.1 (export), DSG-3205.2 (audit), DSG-3205.3 (limits)
- **What it does:** Lets a comparison be exported as a plain document for a review or an audit, with the same marks and no hidden extras.
- **Rules and edge cases:**
  - 1. A comparison can be exported as a text or PDF document naming both versions, their times and their authors.
  - 2. The export carries the same marks as the view, and the marks are described in a short legend at the top.
  - 3. The export never includes block ids, anchors or internal paths (DSG-2806 rules apply).
  - 4. An export of a diff whose blocks the exporter cannot read includes those blocks as a count, the same as the view.
  - 5. Exporting a comparison is recorded in the workspace audit log with the version pair.
  - 6. The export is a snapshot and never updates when the page changes later.
  - 7. A comparison export of more than 200 changes prints the first 200 and a count of the rest.
- **Data:** export record.
- **API and events:** none.
- **UI:** an export action on the comparison.
- **Repo placement:** diff view, export renderers.
- **Dependencies:** DSG-3200, DSG-2800.
- **Acceptance:**
  - [ ] Export names both versions with times and authors.
  - [ ] Legend at the top.
  - [ ] No ids or paths.
  - [ ] 200 change cap with a count.
- **Test plan:** export test (text and PDF), audit test, permission test (unreadable blocks as counts).
- **Sources:** our design.
- **Baseline:** `[ ]` no diff export.
- **Arabic and RTL:** Exported diffs keep the page direction; the legend is translated.

### DSG-3206 What a comparison cannot tell you

- **Parent / sub-features:** child of DSG-3200, children DSG-3206.1 (limits), DSG-3206.2 (wording), DSG-3206.3 (review)
- **What it does:** States what a version comparison does not show, so nobody reads a clean diff as a complete record of what happened.
- **Rules and edge cases:**
  - 1. A diff does not show who changed which line within a version, only that the version differs from another.
  - 2. It does not show comments, guest link opens, exports or permission changes, which live in other records.
  - 3. It does not show block data values, only the block's configuration and text.
  - 4. A clean diff does not mean nothing happened; a data source may have changed without a version.
  - 5. The help text names those three limits in one short paragraph.
  - 6. No copy calls a comparison a full audit trail.
  - 7. The wording is checked by the prohibited terms test used elsewhere in this folder.
- **Data:** help text.
- **API and events:** none.
- **UI:** one paragraph in the comparison view help.
- **Repo placement:** diff view, strings file.
- **Dependencies:** DSG-3200.
- **Acceptance:**
  - [ ] Three limits named.
  - [ ] No full audit trail claim.
  - [ ] Help appears in the comparison view.
  - [ ] Wording tested.
- **Test plan:** copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The paragraph is translated with the same limits; no stronger claim in translation.
