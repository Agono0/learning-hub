# 04.103 State and error detail for suggestion mode, comment mentions, the share dialog and inheritance

Per state and per error detail that deepens PGS-314, PGS-315, PGS-320 and PGS-321. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/notion-inventory-04-sharing.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-314, 315, 320 and 321 give the main rules; suggestion groups, stale rebase, mention access warnings and restore inheritance are not written out.

### PGS-1170 [ ] Suggestion marks and groups

- **Parent / sub-features:** deepens PGS-314. Children .1 rules, .2 states, .3 errors.
- **What it does:** Suggestion mode is chosen from the mode switch and can be required for comment-only people, per PGS-314 rule 1.
- **Rules and edge cases:**
  1. Suggestion mode is chosen from the mode switch and can be required for comment-only people, per PGS-314 rule 1.
  2. An insert shows underlined and a delete struck, in the author color with a hover note, per rule 2.
  3. Each suggestion is one change group with an id, per rule 3.
  4. Typing extends the same group until a pause of 3 seconds or a caret move.
  5. The 3 second pause is a labeled proposal.
  6. A suggestion by a person who loses comment rights stays and shows the author as removed.
  7. Suggestions never appear in the published page or the public API, per rule 8.
  8. A copy of text containing suggestions copies the accepted view only.
- **Data:** none new.
- **API and events:** GET and POST suggestions.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-314
- **Acceptance:**
  - [ ] Group extends.
  - [ ] Pause splits.
  - [ ] Not published.
- **Test plan:** suggestion group tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1171 [ ] Accept, reject and stale

- **Parent / sub-features:** deepens PGS-314. Children .1 rules, .2 states, .3 errors.
- **What it does:** Accept applies the change and removes the mark, reject reverts it, and both record who and when, per PGS-314 rule 4.
- **Rules and edge cases:**
  1. Accept applies the change and removes the mark, reject reverts it, and both record who and when, per PGS-314 rule 4.
  2. Accept all and reject all show the count and confirm first, per rule 5.
  3. A partial failure reports applied and failed counts.
  4. A suggestion that conflicts with a later accepted change becomes stale with a badge and rebase action, per rule 6.
  5. Rebase reapplies the change at the new position or fails and says why.
  6. A person cannot accept their own suggestion unless they are the owner and the setting allows it, per rule 7.
  7. The refusal names the rule.
  8. Accepting a stale suggestion without rebase is refused.
- **Data:** none new.
- **API and events:** POST accept and reject.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-314
- **Acceptance:**
  - [ ] Accept records actor.
  - [ ] Stale badge.
  - [ ] Own accept blocked.
- **Test plan:** accept and stale tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1172 [ ] Mention picker and access

- **Parent / sub-features:** deepens PGS-315. Children .1 rules, .2 states, .3 errors.
- **What it does:** The mention trigger opens a picker of people with access, ranked by recent interaction, per PGS-315 rule 1.
- **Rules and edge cases:**
  1. The mention trigger opens a picker of people with access, ranked by recent interaction, per PGS-315 rule 1.
  2. Typing filters by name after Arabic normalization.
  3. Mentioning a person without access warns with a choice to share or continue, per rule 2.
  4. Nothing is shared without a choice.
  5. Choosing continue leaves the mention unnotified and says so.
  6. A mention of a group states the member count at that time, per rule 4.
  7. Mentions are limited to 20 per comment and the 21st is refused with the limit, per rule 7.
  8. The picker shows an empty state when no person matches.
- **Data:** none new.
- **API and events:** GET mention candidates.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-315
- **Acceptance:**
  - [ ] Warning on no access.
  - [ ] Group count shown.
  - [ ] 21st refused.
- **Test plan:** picker tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1173 [ ] Mention notifications and rendering

- **Parent / sub-features:** deepens PGS-315. Children .1 rules, .2 states, .3 errors.
- **What it does:** A mention notifies once even if the comment is edited, per PGS-315 rule 3.
- **Rules and edge cases:**
  1. A mention notifies once even if the comment is edited, per PGS-315 rule 3.
  2. Removing and re-adding the mention notifies again.
  3. A group mention notifies each member once, per rule 4.
  4. A mention renders as the display name and a removed person as the last known name in muted style, per rule 5.
  5. Deleting a comment cancels pending mention notifications, per rule 6.
  6. A person can mute mention notifications from one page, per rule 8.
  7. A muted page still shows the mention in the comment text.
  8. A notification already sent is not recalled by a delete.
- **Data:** none new.
- **API and events:** none; notification path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-315
- **Acceptance:**
  - [ ] Once only.
  - [ ] Delete cancels pending.
  - [ ] Mute per page.
- **Test plan:** mention notification tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1174 [ ] Levels and row order

- **Parent / sub-features:** deepens PGS-320. Children .1 rules, .2 states, .3 errors.
- **What it does:** The levels are full access, can edit, can comment and can view in that order, each with a one line description, per PGS-320 rule 1.
- **Rules and edge cases:**
  1. The levels are full access, can edit, can comment and can view in that order, each with a one line description, per PGS-320 rule 1.
  2. The dialog lists the owner first, then people by level, then groups, with a count in the heading, per rule 2.
  3. A person row shows the level and direct or inherited, per rule 3.
  4. More than 50 rows load in pages of 50 with Load more, per rule 8.
  5. A failed page load keeps the rows and shows retry.
  6. Rows within a level sort by name after Arabic normalization.
  7. The owner row has no level control.
  8. The heading count includes groups.
- **Data:** none new.
- **API and events:** GET share list.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-320
- **Acceptance:**
  - [ ] Order correct.
  - [ ] Direct or inherited shown.
  - [ ] Paging by 50.
- **Test plan:** share list tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1175 [ ] Link row, undo and privacy

- **Parent / sub-features:** deepens PGS-320. Children .1 rules, .2 states, .3 errors.
- **What it does:** The link row is last and shows off, workspace only or anyone with the link, per PGS-320 rule 4.
- **Rules and edge cases:**
  1. The link row is last and shows off, workspace only or anyone with the link, per PGS-320 rule 4.
  2. A level change applies at once with an undo toast for 5 seconds, per rule 5.
  3. Undo restores the previous level and records the revert.
  4. A second change inside the toast replaces the undo target.
  5. A person's email shows only if the viewer may see member emails, per rule 6.
  6. The dialog is a modal with focus trap, focus on the add field and Escape closes it, per rule 7.
  7. A level change that the server refuses reverts the row and shows the reason.
  8. A change by a person without full access shows controls disabled.
- **Data:** none new.
- **API and events:** PATCH share level.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-320
- **Acceptance:**
  - [ ] Undo works.
  - [ ] Email hidden.
  - [ ] Refusal reverts.
- **Test plan:** share dialog tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1176 [ ] Inherited rows and break

- **Parent / sub-features:** deepens PGS-321. Children .1 rules, .2 states, .3 errors.
- **What it does:** An inherited row says Inherited from and links the parent page or space, per PGS-321 rule 1.
- **Rules and edge cases:**
  1. An inherited row says Inherited from and links the parent page or space, per PGS-321 rule 1.
  2. Break copies the effective permissions as direct rows and stops following the parent, per rule 2.
  3. After a break the dialog says parent changes no longer reach the page, per rule 3.
  4. Only a person with full access can break or restore, per rule 6.
  5. A break on a page with no parent is refused.
  6. A broken page shows a badge in the tree, per rule 5.
  7. A child of a broken page inherits from the broken page, per rule 7.
  8. Break is logged in the audit log, per rule 8.
- **Data:** none new.
- **API and events:** POST break inheritance.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-321
- **Acceptance:**
  - [ ] Copy then stop.
  - [ ] Badge shown.
  - [ ] Audit logged.
- **Test plan:** break tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1177 [ ] Restore inheritance

- **Parent / sub-features:** deepens PGS-321. Children .1 rules, .2 states, .3 errors.
- **What it does:** Restore removes direct rows the parent already grants and keeps extra direct rows, per PGS-321 rule 4.
- **Rules and edge cases:**
  1. Restore removes direct rows the parent already grants and keeps extra direct rows, per PGS-321 rule 4.
  2. Restore confirms first and names the count of rows that will change.
  3. A restore that would remove the only full access person is refused with the reason.
  4. Cancel leaves everything as it was.
  5. A restore that fails part way rolls back all changes.
  6. After restore the badge disappears from the tree.
  7. Restore is logged in the audit log, per rule 8.
  8. The log lists the count of removed and kept rows.
- **Data:** none new.
- **API and events:** POST restore inheritance.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-321
- **Acceptance:**
  - [ ] Extra rows kept.
  - [ ] Count confirmed.
  - [ ] Rollback on failure.
- **Test plan:** restore tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
