# 11.41 Labels that carry rules

**Status:** reachable - `packages/core/src/review.ts` exists and the import graph reaches it; `packages/core/tests/review.test.ts` imports it; not driven in a browser.

A label is the one place a person states how sensitive something is, and the product turns that statement into rules. These entries keep labels useful without letting them become decoration.

### PRM-450 A label is a rule, not a badge

- **Parent / sub-features:** children PRM-451 (levels), PRM-452 (inheritance), PRM-453 (share gate), PRM-459 (review)
- **What it does:** A label is a named sensitivity level with a fixed set of consequences attached, and applying it changes what the item allows.
- **Rules and edge cases:**
  - 1. A workspace has a fixed list of labels, set once, and each label names its consequences: who can be invited, whether a share link is allowed, whether export is allowed, and the longest retention.
  - 2. Labels are ordered, and a higher label never allows more than a lower one.
  - 3. Every item has a label; an item with no explicit label takes the workspace default, which is the lowest label unless the workspace sets another.
  - 4. The label is shown next to the item's title everywhere the item appears, including search results and the audit log.
  - 5. A person with the manage labels permission edits the label list; other people choose from it and cannot add entries.
  - 6. Changing the label list applies to existing items on the next permission check, and the change is recorded as a settings change with a diff.
  - 7. A label name is at most 40 characters and is written in the workspace language, with an optional second name for another language.
- **Data:** `labels` table with order, name, second name, and the four consequence fields; a label id column on items.
- **API and events:** label read and write endpoints; `label.changed` and `item.label_changed` events.
- **UI:** The label picker on an item and the label list in workspace settings.
- **Repo placement:** `packages/core/src/permissions/labels.ts` (new), `apps/web/src/app/workspace/[id]/settings/labels.tsx` (new).
- **Dependencies:** PRM-050, PRM-240.
- **Acceptance:**
  - [ ] Every label names all four consequences.
  - [ ] Ordering is enforced so a higher label is never looser.
  - [ ] Every item resolves to a label.
  - [ ] The label shows in search and audit.
  - [ ] Only the manage labels permission edits the list.
  - [ ] A list change records a diff.
  - [ ] The 40 character limit is enforced.
- **Test plan:** unit tests for the ordering rule, handler tests for the permission, a diff test.
- **Sources:** our design.
- **Baseline:** `[ ]` no labels table or module exists.
- **Arabic and RTL:** Label names are stored per language, and the picker shows the name in the reader's language.

### PRM-451 The label levels and what each one changes

- **Parent / sub-features:** parent PRM-450
- **What it does:** The default list has four levels, and each one states its four consequences in a table a person can read before choosing.
- **Rules and edge cases:**
  - 1. The four default levels are public, team, restricted, and confidential, in that order.
  - 2. Public allows a share link to anyone with the link, export, and invites to any member.
  - 3. Team allows a share link inside the workspace only, export, and invites to members.
  - 4. Restricted allows no share link, export with a notice, and invites only by an owner.
  - 5. Confidential allows no share link, no export, and invites only by an owner with a written reason.
  - 6. A workspace can rename the levels and change their consequences, but cannot make a higher level looser than a lower one.
  - 7. The consequences table is shown in the picker, one line per level, so nobody has to remember the rules.
- **Data:** the four consequence fields per label row.
- **API and events:** the label list endpoint returns the table.
- **UI:** The picker with the table under the choices.
- **Repo placement:** `packages/core/src/permissions/labels.ts` (new).
- **Dependencies:** PRM-450, PRM-290, PRM-280.
- **Acceptance:**
  - [ ] Four default levels exist in order.
  - [ ] Each level's four consequences are as stated.
  - [ ] Renaming is allowed and reordering consequences is not.
  - [ ] The ordering guard refuses a looser higher level.
  - [ ] The table shows in the picker.
- **Test plan:** a fixture test over the default table, a guard test for a looser higher level.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Level names have Arabic defaults and the table reads right to left with values in Arabic.

### PRM-452 Inheritance and the stricter rule

- **Parent / sub-features:** parent PRM-450
- **What it does:** An item inside a labelled folder takes the stricter of its own label and its folder's label, and nobody can quietly lower it.
- **Rules and edge cases:**
  - 1. The effective label is the higher of the item's own label and the highest label among its ancestor folders.
  - 2. A person can raise an item's own label at any time without extra permission.
  - 3. Lowering an item's own label below its folder's label changes nothing effective, and the UI says so rather than hiding the action.
  - 4. Raising a folder's label raises every item inside it on the next check, and the folder change shows a count of affected items before it is confirmed.
  - 5. A move into a folder with a higher label raises the item's effective label at the move, and the person is told.
  - 6. A move out of a folder does not lower an item's own label, so a person must lower it deliberately.
  - 7. A descendant folder cannot be given a lower label than its parent's effective label.
- **Data:** label id on items and on folders, with the effective label computed at check time and cached per item.
- **API and events:** `item.label_changed` with both the own and effective values.
- **UI:** The item label control shows own and effective when they differ.
- **Repo placement:** `packages/core/src/permissions/labels.ts` (new).
- **Dependencies:** PRM-450, PRM-451, PRM-030.
- **Acceptance:**
  - [ ] The effective label is the higher of the two.
  - [ ] Raising is always allowed.
  - [ ] Lowering below the folder is explained, not hidden.
  - [ ] A folder raise shows the affected count first.
  - [ ] A move in raises and tells the person.
  - [ ] A move out keeps the own label.
  - [ ] A child folder cannot be looser than its parent.
- **Test plan:** unit tests over folder trees, a move test in both directions.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The two value display puts the own label first with the word for own, then the effective one.

### PRM-453 Labels as a gate on sharing

- **Parent / sub-features:** parent PRM-450; children PRM-290 (links)
- **What it does:** A label decides which sharing actions are offered, and the gate is checked on the server even when the UI hides the action.
- **Rules and edge cases:**
  - 1. The share panel offers only the actions the effective label allows, and the server refuses anything else with the label named in the message.
  - 2. A share link created before a label was raised stops working for new visitors at the raise, and existing sessions end at the next check.
  - 3. An invite that the label no longer allows is refused at send, and a pending invite is cancelled at the label change.
  - 4. An export that the label forbids is refused with a message that names the label and says who can change it.
  - 5. The refusal copy never suggests a way around the label, such as copying text by hand.
  - 6. A person who needs an exception asks an owner, and the owner can grant it for one item with an expiry, recorded in the audit log.
  - 7. The gate is a single function used by every share path, so a new path cannot skip it.
- **Data:** the label consequences read by the gate function.
- **API and events:** refusals carry the label id and the action.
- **UI:** The share panel with hidden actions and the exception request path.
- **Repo placement:** `packages/core/src/permissions/label-gate.ts` (new).
- **Dependencies:** PRM-450, PRM-290, PRM-280.
- **Acceptance:**
  - [ ] The panel hides what the label forbids.
  - [ ] The server refuses independently.
  - [ ] A raised label stops new link visitors.
  - [ ] Pending invites are cancelled at the change.
  - [ ] Export refusals name the label and the owner route.
  - [ ] No refusal suggests a workaround.
  - [ ] Every share path calls the one gate.
- **Test plan:** a table test per label and action, a test that each share route calls the gate.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal names the label in the reader's language and the action in Arabic.

### PRM-454 Labels and search

- **Parent / sub-features:** parent PRM-450; children PRM-380 (search)
- **What it does:** A label never hides an item from someone who can read it, and never reveals one to someone who cannot.
- **Rules and edge cases:**
  - 1. Search results follow the same permission check as the item, so a label changes a result only when it changes access.
  - 2. A person can filter results by label, and the filter list shows only labels that appear in items they can read.
  - 3. The label is visible in each result row, so a person can see why an item behaves as it does.
  - 4. A snippet is suppressed for items above the team level, and the row shows the title and label only.
  - 5. A search over items the person cannot read never returns a count by label, because that would leak structure.
  - 6. The filter persists per person per workspace and is not shared.
  - 7. A saved search that includes a label the person later cannot read simply returns fewer results, with no error.
- **Data:** the label id on the search document.
- **API and events:** a label filter parameter on the search endpoint.
- **UI:** The label chip in results and the filter control.
- **Repo placement:** `packages/core/src/permissions/search-labels.ts` (new).
- **Dependencies:** PRM-380, PRM-450.
- **Acceptance:**
  - [ ] Results follow the item permission check.
  - [ ] The filter lists only readable labels.
  - [ ] The label shows in the row.
  - [ ] Snippets are suppressed above team level.
  - [ ] No counts by label for unreadable items.
  - [ ] The filter is per person.
  - [ ] A saved search degrades quietly.
- **Test plan:** search handler tests per label, a leak test for the counts.
- **Sources:** our design.
- **Baseline:** `[ ]` no search filter by label exists.
- **Arabic and RTL:** The label chip uses the reader's language name and keeps its own direction inside the row.

### PRM-455 Re-labelling a lot of items at once

- **Parent / sub-features:** parent PRM-452
- **What it does:** A bulk label change is previewed, capped, and reversible for a day, because a wrong bulk change is a large mistake.
- **Rules and edge cases:**
  - 1. A bulk change applies to a folder subtree or to a selection, and never to more than 5,000 items in one action.
  - 2. The preview shows the count, the labels before and after, and how many items will become unshareable or unexportable.
  - 3. The person confirms once, and the change runs as a job with progress (PRM-260).
  - 4. An undo is available for 24 hours and restores the previous own labels exactly, skipping items whose label changed by someone else since.
  - 5. A bulk raise that would cancel share links lists the number of links that will stop, before the confirm.
  - 6. The job writes one audit row per item, with the batch id so a reviewer can group them.
  - 7. A person without the manage labels permission can bulk raise but not bulk lower.
- **Data:** a batch id on audit rows, and a stored before-state for the undo window.
- **API and events:** a bulk label endpoint that returns a job id and a preview object.
- **UI:** The preview dialog and the undo banner.
- **Repo placement:** `packages/core/src/permissions/label-bulk.ts` (new).
- **Dependencies:** PRM-452, PRM-260, PRM-450.
- **Acceptance:**
  - [ ] The 5,000 item cap is enforced.
  - [ ] The preview shows the four numbers.
  - [ ] The job shows progress.
  - [ ] Undo lasts 24 hours and skips changed items.
  - [ ] Affected links are counted before confirm.
  - [ ] Audit rows carry the batch id.
  - [ ] Lowering needs the manage labels permission.
- **Test plan:** job tests with a fake clock, an undo test with a concurrent change.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The preview numbers use Arabic digits with the unit spelled out.

### PRM-456 A label on a shared link's target

- **Parent / sub-features:** parent PRM-453
- **What it does:** A public link to a confidential item is impossible, and the attempt is refused before the link exists.
- **Rules and edge cases:**
  - 1. The link create endpoint reads the effective label and refuses when the label forbids a link.
  - 2. Raising a label on a linked item stops the link for new visitors at the next check and shows the owner the affected link.
  - 3. A link already open in a browser tab does not keep working after the raise, because the page checks on load and on each fetch.
  - 4. The owner sees a notice naming the item and the link that stopped.
  - 5. A link's own settings never override the label, and there is no way to make a link stronger than the label allows.
  - 6. A person who needs the link to keep working lowers the label deliberately, which is recorded, or asks an owner for an exception.
  - 7. An exception for a link has an expiry of at most seven days.
- **Data:** none new; the link row is unchanged.
- **API and events:** a refusal code for label forbidden link, and a notice event.
- **UI:** The notice to the owner and the exception form.
- **Repo placement:** `packages/core/src/permissions/label-gate.ts` (new).
- **Dependencies:** PRM-453, PRM-290.
- **Acceptance:**
  - [ ] Create is refused for a forbidding label.
  - [ ] A raise stops new visitors.
  - [ ] An open tab stops on the next fetch.
  - [ ] The owner is notified with the item and link.
  - [ ] Link settings never override the label.
  - [ ] Lowering is recorded.
  - [ ] Exceptions expire within seven days.
- **Test plan:** handler tests for create and for a raise, a page fetch test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice names the item and the label in the owner's language.

### PRM-457 Labels and the audit log

- **Parent / sub-features:** parent PRM-450; children PRM-100 (audit)
- **What it does:** Every label change is recorded with both values, and the audit view can answer who lowered a label and when.
- **Rules and edge cases:**
  - 1. The audit row for a label change carries the old and new label ids and the item id.
  - 2. A folder label change records the folder and the affected count, with one row per affected item in the batch.
  - 3. A label list change records the diff of names and consequences.
  - 4. The audit view filters by label change, and the export includes the old and new columns.
  - 5. A lowering of a confidential item is marked as notable in the audit view, because it is the change a reviewer looks for.
  - 6. The rows are kept for the workspace retention period, which is at least 400 days for label changes.
  - 7. The audit log never stores the item's content when recording a label change.
- **Data:** old label id and new label id columns on the audit table.
- **API and events:** the audit filter parameter for label changes.
- **UI:** The audit view with a label column and the notable mark.
- **Repo placement:** `packages/core/src/permissions/audit.ts`, `packages/core/src/db/schema.ts`.
- **Dependencies:** PRM-100, PRM-450, PRM-455.
- **Acceptance:**
  - [ ] Both label ids are recorded.
  - [ ] Folder changes write one row per item.
  - [ ] List changes record a diff.
  - [ ] The filter and export include both values.
  - [ ] Lowering a confidential item is marked notable.
  - [ ] Retention is at least 400 days.
  - [ ] No content is stored.
- **Test plan:** handler tests for each row type, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no label columns.
- **Arabic and RTL:** The notable mark is a short Arabic word, and label names render in the reader's language.

### PRM-458 Importing items with labels

- **Parent / sub-features:** parent PRM-452; children PRM-210 (import)
- **What it does:** An import maps the source system's sensitivity terms onto this workspace's labels, and unmatched items get the workspace default with a list to review.
- **Rules and edge cases:**
  - 1. The import step shows the distinct source terms found and asks for a mapping to a label per term.
  - 2. An unmapped term puts those items at the workspace default label, and they are listed after the import for review.
  - 3. A source term that looks like a higher label never maps down automatically, and the import asks rather than guessing.
  - 4. The import never raises a folder's label silently; a raise is shown in the preview with the affected count.
  - 5. Items imported into a folder inherit the folder label per the inheritance rule, so the effective label is the stricter of the mapping and the folder.
  - 6. The mapping is saved with the import job so a repeat import uses the same terms.
  - 7. The import report gives the count per label and the list of unmapped items.
- **Data:** a mapping object on the import job row.
- **API and events:** the import endpoint takes the mapping.
- **UI:** The mapping step and the report.
- **Repo placement:** `packages/core/src/permissions/label-import.ts` (new).
- **Dependencies:** PRM-210, PRM-452.
- **Acceptance:**
  - [ ] Distinct terms are shown for mapping.
  - [ ] Unmapped terms use the default and are listed.
  - [ ] No automatic mapping down.
  - [ ] Folder raises are previewed.
  - [ ] Inheritance applies after mapping.
  - [ ] The mapping is saved on the job.
  - [ ] The report gives counts per label.
- **Test plan:** an import fixture with mixed terms, a repeat import test.
- **Sources:** our design.
- **Baseline:** `[ ]` no import label mapping exists.
- **Arabic and RTL:** The mapping step shows source terms as they are and label names in the reader's language.

### PRM-459 Reviewing labels for drift

- **Parent / sub-features:** parent PRM-450
- **What it does:** The access review shows label changes and label coverage, so a workspace can see where the label list stopped matching how people work.
- **Rules and edge cases:**
  - 1. The review shows the count of items per label and the share of items at the default label, because a high default share means the labels are not being used.
  - 2. It lists the label changes in the period with the person and the direction.
  - 3. It lists items whose label was lowered and then shared, which is the pattern worth a look.
  - 4. It shows labels that no item uses, which are candidates for removal.
  - 5. The reviewer can record a decision per finding with a reason, and the next review shows the previous decision.
  - 6. The export includes the label column for every item row.
  - 7. A label list change is out of scope for a reviewer, who can only recommend it to the owner.
- **Data:** derived from the audit table and the item table, no new storage.
- **API and events:** the review endpoint returns the label section.
- **UI:** The label section of the review page.
- **Repo placement:** `apps/web/src/app/workspace/[id]/security/review.tsx` (new).
- **Dependencies:** PRM-220, PRM-457, PRM-450.
- **Acceptance:**
  - [ ] Per label counts and the default share are shown.
  - [ ] Changes in the period are listed.
  - [ ] The lowered then shared pattern is listed.
  - [ ] Unused labels are shown.
  - [ ] Decisions are recorded with a reason.
  - [ ] The export carries the label column.
  - [ ] Reviewers cannot change the label list.
- **Test plan:** fixture tests for each section, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` the review feature does not exist; `packages/core/src/review.ts` is the study-session module and is unrelated.
- **Arabic and RTL:** Column headers are Arabic and label names render in the reader's language.
