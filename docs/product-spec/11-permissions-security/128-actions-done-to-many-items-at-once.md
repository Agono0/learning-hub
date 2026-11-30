# 11.128 Actions done to many items at once

A bulk action can change access for hundreds of items. These entries say how it is checked and undone.

### PRM-1274 Each item is checked on its own

- **Parent / sub-features:** children PRM-1275, PRM-1276, PRM-1277, PRM-1281
- **What it does:** A bulk action runs the permission check for every item and never trusts one check for the whole batch.
- **Rules and edge cases:**
  - 1. A bulk request holds a list of ids and an action.
  - 2. The service checks each id against the person's current access.
  - 3. A test asserts that one item the person cannot change is skipped while others are changed.
  - 4. The result lists done, skipped, and failed counts.
  - 5. A skipped item does not reveal its title.
  - 6. A batch is capped at 500 items, our number.
  - 7. The limits say that a count of skipped items shows that some exist.
- **Data:** a batch row.
- **API and events:** bulk action started event.
- **UI:** The batch summary.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1275, PRM-1276, PRM-1277, PRM-1281
- **Acceptance:**
  - [ ] Each item is checked.
  - [ ] The two outcome test exists.
  - [ ] The summary has three counts.
  - [ ] Skipped titles stay hidden.
  - [ ] The cap is 500.
  - [ ] Batches are rows.
  - [ ] The count limit is stated.
- **Test plan:** a batch test, a skip test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1275 Sharing many items

- **Parent / sub-features:** parent PRM-1274
- **What it does:** A bulk share to a person follows the approval rule per batch and shows a preview.
- **Rules and edge cases:**
  - 1. A preview lists counts by item type and not titles to the approver.
  - 2. An approval covers the batch and the person.
  - 3. A test asserts that a bulk share with the rule on creates one pending request.
  - 4. A rejected batch grants nothing.
  - 5. An approved batch grants exactly the previewed items.
  - 6. The limits say that an approver may not read every item.
- **Data:** a pending batch.
- **API and events:** bulk share requested event.
- **UI:** The preview.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-1274, PRM-1030
- **Acceptance:**
  - [ ] Previews show counts.
  - [ ] Approval covers a batch.
  - [ ] The one request test exists.
  - [ ] Rejection grants nothing.
  - [ ] Approval grants the previewed set.
  - [ ] The read limit is stated.
- **Test plan:** a preview test, a grant test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1276 Undo for a bulk action

- **Parent / sub-features:** parent PRM-1274
- **What it does:** A bulk action can be undone for 30 minutes, and undo restores each item's earlier access.
- **Rules and edge cases:**
  - 1. The earlier access is stored per item.
  - 2. An item changed by someone else after the batch is skipped in the undo.
  - 3. A test asserts that undo does not overwrite a later change.
  - 4. Undo is one action by the person who ran the batch or an owner.
  - 5. The undo window is 30 minutes, our number.
  - 6. The limits say that people may have used the access in between.
- **Data:** a before snapshot.
- **API and events:** bulk undone event.
- **UI:** The undo toast.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-1274
- **Acceptance:**
  - [ ] Earlier access is stored.
  - [ ] Later changes are kept.
  - [ ] The test exists.
  - [ ] Two roles can undo.
  - [ ] The window is 30 minutes.
  - [ ] The use limit is stated.
- **Test plan:** an undo test, a later change test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1277 Removing many people

- **Parent / sub-features:** parent PRM-1274
- **What it does:** Removing a person from many items is a single action with a single log entry and a list of what changed.
- **Rules and edge cases:**
  - 1. The entry names the person and a count of items.
  - 2. A detail view lists the items for people with the audit grant.
  - 3. A test asserts that the log entry has no titles.
  - 4. A removal is immediate for every item.
  - 5. An item with a hold needs a second approval.
  - 6. The limits say that a removed person keeps what they saw.
- **Data:** one entry with an id list.
- **API and events:** bulk removal event.
- **UI:** The removal summary.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-1274, PRM-1130
- **Acceptance:**
  - [ ] The entry has a count.
  - [ ] Detail needs the audit grant.
  - [ ] The test exists.
  - [ ] Removal is immediate.
  - [ ] Holds need approval.
  - [ ] The saw limit is stated.
- **Test plan:** a log test, a hold test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1278 Changing audiences by label

- **Parent / sub-features:** parent PRM-1274
- **What it does:** A bulk action by label applies to items with that label at the moment of the run and not later.
- **Rules and edge cases:**
  - 1. The set of items is fixed when the action starts.
  - 2. An item labelled later is not affected.
  - 3. A test asserts that a later label does not change an earlier run.
  - 4. A label that carries a rule is shown in the preview.
  - 5. An item that loses the label during the run is still processed.
  - 6. The limits say that a label can be applied by anyone who can edit.
- **Data:** a fixed id list.
- **API and events:** label bulk event.
- **UI:** The label picker.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-1274
- **Acceptance:**
  - [ ] The set is fixed at start.
  - [ ] Later labels are not affected.
  - [ ] The test exists.
  - [ ] Rule labels show in the preview.
  - [ ] Mid run changes are handled.
  - [ ] The edit limit is stated.
- **Test plan:** a label test, a run test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1279 A bulk action by a rule or script

- **Parent / sub-features:** parent PRM-1274
- **What it does:** A rule or token that runs a bulk action has the same checks and a lower cap.
- **Rules and edge cases:**
  - 1. The cap for a rule is 100 items, our number.
  - 2. A rule runs as its owner.
  - 3. A test asserts that a rule cannot exceed the cap.
  - 4. A rule that fails 5 times in a row stops and notifies the owner.
  - 5. A token run follows the token scope (PRM-1258).
  - 6. The limits say that a rule can repeat daily.
- **Data:** a rule run row.
- **API and events:** rule bulk event.
- **UI:** The rule log.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-1274, PRM-1258
- **Acceptance:**
  - [ ] The cap is 100.
  - [ ] Rules run as owners.
  - [ ] The cap test exists.
  - [ ] Repeated failures stop the rule.
  - [ ] Tokens follow scope.
  - [ ] The repeat limit is stated.
- **Test plan:** a cap test, a stop test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1280 Showing progress

- **Parent / sub-features:** parent PRM-1274
- **What it does:** A long batch shows progress and can be cancelled, and a cancel leaves the finished items finished.
- **Rules and edge cases:**
  - 1. Progress shows done of total.
  - 2. A cancel stops at the next item.
  - 3. A test asserts that a cancel leaves finished items changed.
  - 4. The summary says how many were done before the cancel.
  - 5. A cancel by someone else needs the owner right.
  - 6. The limits say that a cancel is not an undo.
- **Data:** a progress count.
- **API and events:** bulk cancelled event.
- **UI:** The progress bar.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-1274, PRM-1276
- **Acceptance:**
  - [ ] Progress is shown.
  - [ ] Cancel stops at the next item.
  - [ ] The test exists.
  - [ ] The summary has a count.
  - [ ] Others need the owner right.
  - [ ] The undo limit is stated.
- **Test plan:** a cancel test, a summary test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1281 What this cannot promise

- **Parent / sub-features:** parent PRM-1274
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A bulk action cannot make every item safe by one check.
  - 2. A bulk action cannot hide that skipped items exist.
  - 3. A bulk action cannot recall what people used.
  - 4. A bulk action cannot make an approver read every item.
  - 5. A bulk action cannot undo after the window.
  - 6. A bulk action cannot stop a rule from repeating.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/bulk.ts` (new).
- **Dependencies:** PRM-1274
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
