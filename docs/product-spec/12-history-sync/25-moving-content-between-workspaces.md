# 12.25 Moving content between workspaces

**Status:** reachable - `apps/web/src/server/handlers/pages/[id]/move/route.ts` exists and the import graph reaches it; `packages/core/tests/pages-audit-log.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`note_links` with `fromNoteId`, `toNoteId`, `type` defaulting to `related`, `context`, `createdAt`; notes with a single owner), HIS-001 (trash), HIS-021 (view, compare and restore a version), HIS-081 (restoring a container restores its contents), COL-183 (transferring ownership), COL-214 (ownership when a member is removed). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A page written in one workspace is often needed in another: a study group splits, a course page becomes a personal note, a deck moves to the group that uses it. Nothing states what travels, what stays behind and who can still read it afterwards. These entries define a move as one operation with a stated outcome.

### HIS-310 A move is one operation

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-310.1 to HIS-310.3
- **What it does:** Moves a page or deck from one workspace to another as a single operation that either completes or leaves the object where it was.
- **Rules and edge cases:**
  1. A move requires the move permission in the source and the create permission in the destination.
  2. The object is not copied and then deleted; it keeps its id, so links and history survive.
  3. The move is one transaction: the object's workspace, its owner and its membership-derived permissions change together.
  4. A move of a page carries its blocks and its comments; a move of a deck carries its cards and reviews.
  5. A move into a workspace where the member cannot create refuses with the reason, not a generic failure.
  6. A move of an object that is in trash is refused; it is restored first (HIS-001).
  7. A move to the same workspace is a no-op and says so.
  8. A test asserts one transaction, the same object id after the move, and a refusal for a trashed object.
- **Data:** objects already carry `workspace_id`; no new table.
- **API and events:** `POST /api/pages/:id/move` and the deck equivalent; event `object.moved` with source and destination.
- **UI:** move action with a workspace picker showing only workspaces where the member may create.
- **Repo placement:** `packages/core/src/move/index.ts` (new). The handler path `apps/web/src/server/handlers/pages/[id]/move/route.ts` is already taken by the in-workspace re-parent described in the baseline, so the cross-workspace move either extends that route with a destination workspace or takes a distinct path. It must not replace the existing handler.
- **Dependencies:** HIS-001, COL-031, COL-210, HIS-081.
- **Acceptance:**
  - [ ] The object id survives the move.
  - [ ] The move is one transaction.
  - [ ] A trashed object is refused with a reason.
  - [ ] A same-workspace move is a stated no-op.
- **Test plan:** transaction tests with a forced failure; an id test; a permission test per side.
- **Sources:** none external.
- **Baseline:** [ ] There is no cross-workspace move. What exists is an in-workspace re-parent: `POST /api/pages/:id/move` (`apps/web/src/server/handlers/pages/[id]/move/route.ts`) accepts only `parentId` and `index`, and runs through `changeStoredPageTree` (`packages/db/src/repos/pages.ts`) to `movePage` (`packages/core/src/pages/operations.ts:106`), which loads and saves one workspace's page map, so a destination workspace is not an input anywhere on that path. Copy and delete remains the only cross-workspace route. There is no `object.moved` event.
- **Arabic and RTL:** Workspace names keep their own direction in the picker; the refusal sentence is Arabic-ready.

### HIS-311 What the move keeps and what it leaves

- **Parent / sub-features:** parent HIS-310, children HIS-311.1 to HIS-311.2
- **What it does:** States exactly what travels with an object and what stays in the source workspace, so nobody loses a comment or an attachment by surprise.
- **Rules and edge cases:**
  1. Travels: the object, its blocks or cards, its comments with their authors, its version history, its attachment references and its tags.
  2. Stays behind: the source workspace's activity log entries, which name the source and are not rewritten.
  3. Stays behind: member-only notes on the object in the source workspace, which are private to each member (COL-211).
  4. An attachment whose object is referenced only by this page travels with it; a shared object stays where its other references are and the moved page points at it (HIS-241).
  5. A link from the moved page to a page in the source workspace remains, and it is marked as a cross-workspace link (HIS-320).
  6. A member of the source who is not a member of the destination loses access to the object, and their comments stay with it.
  7. A test asserts comments and versions travel and that the source activity log is unchanged.
- **Data:** none beyond existing tables.
- **API and events:** part of the move transaction; no new event.
- **UI:** a move confirmation listing what travels and what stays.
- **Repo placement:** `packages/core/src/move/scope.ts` (new).
- **Dependencies:** HIS-310, COL-211, HIS-241, HIS-320.
- **Acceptance:**
  - [ ] Comments and versions travel.
  - [ ] Source activity log is unchanged.
  - [ ] Private member notes stay behind.
  - [ ] The confirmation lists both sides.
- **Test plan:** unit tests per item; a shared-attachment test; a confirmation copy test.
- **Sources:** none external.
- **Baseline:** [ ] No cross-workspace move exists, so no scope rule is stated. The in-workspace re-parent changes no ownership and carries nothing between workspaces.
- **Arabic and RTL:** The two confirmation lists are Arabic-ready; names keep their own direction.

### HIS-312 Who can read the object after a move

- **Parent / sub-features:** parent HIS-310, children HIS-312.1 to HIS-312.2
- **What it does:** States the audience before and after, so a member understands that a move can widen or narrow who reads a page.
- **Rules and edge cases:**
  1. After the move, the audience is the destination workspace's members, not the source's.
  2. A move to a wider workspace warns that more people will read the object, with the two member counts.
  3. A move to a narrower workspace warns that some commenters will lose access, with the count.
  4. A commenter who loses access keeps their name on their comments (HIS-294).
  5. A guest in the source never gains access through the destination unless they are a member there.
  6. The move notification goes to the destination's owners and to nobody else.
  7. A test asserts the widening and narrowing warnings and that a guest gains nothing.
- **Data:** none.
- **API and events:** the move path compares member sets; event `object.moved` carries both counts.
- **UI:** warning line in the confirmation with the two counts.
- **Repo placement:** `packages/core/src/move/audience.ts` (new).
- **Dependencies:** HIS-310, HIS-311, COL-032, HIS-294.
- **Acceptance:**
  - [ ] The destination workspace is the audience after the move.
  - [ ] Widening and narrowing both warn with counts.
  - [ ] A guest gains nothing.
  - [ ] Only destination owners are notified.
- **Test plan:** unit tests per direction; a guest test; a notification-recipient test.
- **Sources:** none external.
- **Baseline:** [ ] No cross-workspace move exists, so no audience rule is stated. The in-workspace re-parent keeps the same workspace and therefore the same audience.
- **Arabic and RTL:** Count sentences use Western digits with Arabic plural forms; the warning is one translatable sentence.

### HIS-313 History after a move

- **Parent / sub-features:** parent HIS-310, children HIS-313.1 to HIS-313.2
- **What it does:** Keeps the object's own history continuous across the move, and records the move as one entry rather than a reset.
- **Rules and edge cases:**
  1. The page timeline keeps every row from before the move and adds one move row (HIS-300).
  2. Version numbering continues; a move does not restart it at one.
  3. The move row states the source and destination workspace names at the time of the move, stored as text.
  4. The destination's activity log gains one entry for the move; the source's log keeps its earlier entries unchanged.
  5. A restore of a version from before the move restores content only, never the workspace (HIS-021).
  6. A moved object's trash home becomes the destination workspace (HIS-250).
  7. A test asserts continuous version numbers and that a restore does not move the object back.
- **Data:** none.
- **API and events:** move row in the timeline; no new event.
- **UI:** move row in the timeline with both workspace names.
- **Repo placement:** `packages/core/src/move/history.ts` (new); timeline reader in `packages/core/src/timeline/`.
- **Dependencies:** HIS-310, HIS-300, HIS-021, HIS-250.
- **Acceptance:**
  - [ ] Version numbers continue across the move.
  - [ ] The timeline keeps rows from before the move.
  - [ ] A restore does not move the object back.
  - [ ] The trash home becomes the destination.
- **Test plan:** unit tests over version numbering; a restore test; a trash-home test.
- **Sources:** none external.
- **Baseline:** [ ] No cross-workspace move exists, so history cannot be continuous across one. The in-workspace re-parent passes a `move` operation kind into `changeStoredPageTree` (`packages/db/src/repos/pages.ts:458`, whose union is move, trash and restore) and leaves version numbering alone, but it writes no audit row for it: `AuditAction` in `packages/core/src/pages/audit.ts` has no move kind and `action: 'move'` appears nowhere in `packages` or `apps`, so a move row in a timeline has nothing to read today.
- **Arabic and RTL:** Workspace names keep their own direction; the move row is one Arabic-ready sentence.

### HIS-314 A move the destination refuses

- **Parent / sub-features:** parent HIS-310, children HIS-314.1 to HIS-314.2
- **What it does:** States the refusals and what the member sees, so a failed move never leaves a half-moved object.
- **Rules and edge cases:**
  1. Refusals: no create permission, destination archived, destination at its page quota, name collision, object in trash, object locked by an owner.
  2. A name collision offers a rename in the destination, never a silent suffix.
  3. A refusal leaves the object untouched and states which condition failed.
  4. A refusal after the transaction started rolls back fully, and the object's updated time does not change.
  5. Three refusals of the same kind in a row collapse into one message.
  6. A destination archived during the move is treated as a refusal, not a partial move.
  7. A test asserts a rollback leaves the updated time unchanged and that a collision offers a rename.
- **Data:** none.
- **API and events:** move route returns a refusal code; no event.
- **UI:** refusal message naming the condition, with the rename option for a collision.
- **Repo placement:** `packages/core/src/move/refusals.ts` (new).
- **Dependencies:** HIS-310, COL-182, COL-242.
- **Acceptance:**
  - [ ] Every refusal is stated with its condition.
  - [ ] A collision offers a rename.
  - [ ] A rollback leaves the object unchanged.
  - [ ] Repeated refusals collapse into one message.
- **Test plan:** unit tests per refusal; a rollback test; a message-collapse test.
- **Sources:** none external.
- **Baseline:** [ ] No cross-workspace move exists, so no refusal set exists. The in-workspace re-parent refuses with `PageError` codes (`invalid_index`, `locked`, `immutable_field`) and has no destination-side refusal to state.
- **Arabic and RTL:** Refusal sentences are Arabic-ready; the rename field takes Arabic text with its own direction.

### HIS-315 Undoing a move

- **Parent / sub-features:** parent HIS-310, children HIS-315.1 to HIS-315.2
- **What it does:** Lets the member who moved an object put it back, while stating what cannot be undone.
- **Rules and edge cases:**
  1. A move can be undone by its actor or a destination owner within 24 hours (proposal).
  2. The undo restores the object to the source workspace and keeps the move row in history.
  3. Comments added in the destination stay with the object, and their authors keep their names.
  4. A member who gained access through the move loses it on undo, and is told once.
  5. An undo is refused when the source workspace was deleted or archived, with the reason stated.
  6. An undo does not restore private member notes that stayed behind in the source; those were never moved.
  7. A test asserts the undo window, that destination comments travel back and that a deleted source refuses.
- **Data:** none.
- **API and events:** `POST /api/pages/:id/move/undo`; event `object.move_undone`.
- **UI:** undo action in the move confirmation and in the timeline row for 24 hours.
- **Repo placement:** `packages/core/src/move/undo.ts` (new); handler under `apps/web/src/server/handlers/pages/[id]/move/`.
- **Dependencies:** HIS-310, HIS-313, COL-182.
- **Acceptance:**
  - [ ] The undo window is 24 hours.
  - [ ] Destination comments travel back.
  - [ ] A member who gained access loses it and is told once.
  - [ ] A deleted source refuses with a reason.
- **Test plan:** unit tests with a fixed clock; a comment test; a refusal test.
- **Sources:** none external; the 24-hour window is our proposal.
- **Baseline:** [ ] No cross-workspace move exists, so no undo exists. The in-workspace re-parent has no undo either; a second re-parent is the only way back.
- **Arabic and RTL:** The undo sentence is Arabic-ready; names keep their own direction.
