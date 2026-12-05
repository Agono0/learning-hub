# 14.107 Selecting responses in bulk

Header: repo read at branch head `0d54a438` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the multi-select on the response table and the three things a selection can do: delete, export, and flag. Single-response deletion is `03-form-publishing-and-responses.md` (FRS-001's deletion rule); the flag is `106-flagging-a-response-for-follow-up.md` (RFL-001); the export writer is `03`'s CSV family (FRS-007).

Read in the tree before writing:

- `03-form-publishing-and-responses.md` (FRS-001, FRS-007) for the row model, deletion and CSV

### BRS-001 A selection of responses deletes, exports or flags together, with the count named before anything happens

- **Parent / sub-features:** FRS-001. Children BRS-001.1 (the selection), BRS-001.2 (the actions).
- **What it does:** The response table gains checkboxes and a header row of three actions; every action opens a confirm that names the exact count, and deletion names what else goes with it.
- **Rules and edge cases:**
  - 1. The selection is per visible page with a "select all matching the filter" option that names the filter's total, because a form with eight thousand responses cannot be cleared forty at a time and a silent all-of-them select is a disaster with a checkbox.
  - 2. Bulk delete is the single-delete rule at scale: the confirm names the count, states that the rows go for good, and offers export-then-delete in the same dialog, because the archive-first discipline of the single delete matters more, not less, at five hundred rows.
  - 3. Bulk export produces the same CSV as FRS-007 scoped to the selection, flagged columns included (RFL-001 rule 6), and its filename carries the count and the filter, because a file named responses.csv in a downloads folder is a future mystery.
  - 4. Bulk flag and unflag apply RFL-001's state and record nothing extra; the per-row setter and time update to the acting member.
  - 5. Every bulk action writes one audit event (PRM-040) with the action, the count and the filter text, never the row contents, because the audit needs the shape of the act, not the data.
  - 6. A bulk action on a selection that changed since the page loaded re-checks membership at commit and acts on the intersection, stating the difference, because rows that arrived or were deleted meanwhile must not vanish or sneak in uncounted.
  - 7. The respondent never learns of any of this: no receipt, no notification, because internal housekeeping is internal (the same rule as RFL-001 rule 4).
  - 8. Access follows the existing response permissions; the delete action needs the same permission the single delete needs, and the button hides without it.
  - 9. A test selects a filtered set, changes one row between load and commit, and asserts the intersection rule and the stated difference.
- **Data:** none; actions ride the existing row operations.
- **API and events:** `POST /api/forms/:id/responses/bulk` with the action, the selection and the filter fingerprint (`new`); audit events per action.
- **UI:** the checkbox column, the action bar with the live count, the confirms.
- **Repo placement:** the bulk route beside the response routes (`new`); the selection state in the table component (`new`).
- **Dependencies:** FRS-001, FRS-007; RFL-001; PRM-040.
- **Acceptance:**
  - [ ] Every action names the count first; delete offers export-then-delete.
  - [ ] The audit event carries action, count and filter, never contents.
  - [ ] The intersection rule holds under a mid-action change.
- **Test plan:** the intersection test; an audit-content test; a permission-hiding test.
- **Sources:** our design; the select-all-matching pattern is ordinary table practice.
- **Baseline:** [ ] verify the response table's current selection state before adding the column.
- **Arabic and RTL:** the count sentences use locale digits; the action bar mirrors.

### BRS-002 A selection survives a filter change only when it still matches, and the bar says so

- **Parent / sub-features:** BRS-001.
- **What it does:** Changing the filter keeps the selected rows that still match and drops the rest with a one-line note, because a selection that silently follows the user into a new filter acts on rows nobody is looking at.
- **Rules and edge cases:**
  - 1. Dropped rows are named as a count in the bar, never itemized, because the note exists to explain the shrunken count, not to audit.
  - 2. A row re-matching after another filter change does not re-select itself, because selection is an act, not a property.
- **Data:** none.
- **API and events:** none.
- **UI:** the bar's note.
- **Repo placement:** the selection logic with BRS-001.
- **Dependencies:** BRS-001.
- **Acceptance:**
  - [ ] The selection shrinks honestly on filter change and never regrows alone.
- **Test plan:** a filter-change selection test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the note localizes with its count in locale digits.
