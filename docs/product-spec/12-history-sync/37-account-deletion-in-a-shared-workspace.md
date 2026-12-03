# 12.37 What an account deletion leaves in a shared workspace

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `workspacePages` (`packages/db/src/schema.ts:3528`, which has no owner and no author column) and `pageWorkspaces` (`:3519`, also with no owner), `workspaceMembers` (`:3905`, carrying `displayName`, `removedAt`, `removalBranch` and `actorId`, with the state union `active | invited | suspended` in `packages/core/src/workspace/members.ts:25`), the removal decisions in `packages/core/src/workspace/removal.ts` (`REMOVAL_BRANCHES` at :25, `REMOVAL_RESTORE_DAYS` at :29, `decideMemberRemoval` at :40, `decideContentDelete` and `removedMemberLabel` were at :88 and :110 and were deleted in #1714 because nothing called them; `decideSelfDemotion` stays), the ownership decisions in `packages/core/src/workspace/ownership.ts` (`decideOwnershipTransfer` at :47, `refuseOwnerLeave` at :93, `planOwnerlessHold` at :111), their writers in `packages/db/src/repos/workspace-admin.ts` (`removeMember` at :417, `transferOwnership` at :471), the comment tables (`commentThreads` at :4470 with `createdBy`, `commentComments` at :4501 with `authorId`, `commentMentions` at :4521 with `userId` and `notifiedAt`), HIS-294 (attribution after you leave), COL-214 (ownership when a member is removed), COL-183 (transferring ownership), HIS-203 (retention and export). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member can delete their account. In a shared workspace their pages, comments and decks stay with other people, and nobody has stated what happens to their name, their ownership and their content. These entries state it, because the alternative is a workspace full of unnamed pages.

### HIS-430 Deletion is not a workspace deletion

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-430.1 to HIS-430.3
- **What it does:** States that deleting an account leaves shared content in place and removes only the member's personal space.
- **Rules and edge cases:**
  1. Content in a shared workspace stays, with its authorship recorded.
  2. Content in the member's personal space is deleted with the account.
  3. A member who is the only owner of a workspace cannot delete their account until ownership is transferred (COL-183).
  4. The member's membership rows are removed and their name is kept as a stored attribution (HIS-294).
  5. A deletion request states the count of workspaces that will keep their content and the count that will lose it.
  6. A test asserts the two counts and the last-owner refusal.
- **Data:** attribution snapshot on authored rows; no new table.
- **API and events:** account deletion path; event `account.deleted`.
- **UI:** a deletion screen with the two counts and the refusal state.
- **Repo placement:** `packages/core/src/account/deletion.ts` (new); `packages/db/src/schema.ts`.
- **Dependencies:** HIS-294, COL-214, COL-183.
- **Acceptance:**
  - [ ] Shared content stays.
  - [ ] Personal content is deleted.
  - [ ] A sole owner is refused with the reason.
  - [ ] Two counts are stated.
- **Test plan:** unit tests over the deletion path; a last-owner test; a count test.
- **Sources:** none external.
- **Baseline:** [~] Behaviour is stated for removing a member, not for deleting an account. `decideMemberRemoval` (`packages/core/src/workspace/removal.ts:40`) names the three branches over the member's private pages, `REMOVAL_RESTORE_DAYS` (:29) states the 30-day support restore, and `removeMember` (`packages/db/src/repos/workspace-admin.ts:417`) writes `removedAt` and `removalBranch` on the member row. The last owner's account deleted outside a transfer is stated as `planOwnerlessHold` (`packages/core/src/workspace/ownership.ts:111`): the workspace goes read-only and waits for support, and no existing member gains powers. Nothing calls it. There is no account deletion path at all: `packages/core/src/account/` does not exist, and a grep over `packages` and `apps` for `deleteAccount|deleteUser|account\.deleted` returns nothing (control: the same grep shape returns `transferOwnership` at `packages/db/src/repos/workspace-admin.ts:471`).
- **Arabic and RTL:** The stored attribution keeps its own direction; counts use Western digits.

### HIS-431 The name that remains

- **Parent / sub-features:** parent HIS-430, children HIS-431.1 to HIS-431.2
- **What it does:** States which name stays on shared content and who can change it.
- **Rules and edge cases:**
  1. The name stored is the display name at deletion, kept as text.
  2. No profile link remains and the name is not clickable.
  3. An owner cannot rewrite the name, because it is a record of who wrote the text.
  4. A member who asked for a short form before deleting has that form stored.
  5. A name that matched an email address is replaced with a neutral label at deletion (proposal).
  6. A test asserts the neutral label rule and that an owner cannot rewrite.
- **Data:** `attribution_name` on authored rows; no new table.
- **API and events:** written at deletion; no new event.
- **UI:** the former-member marker next to the name.
- **Repo placement:** `packages/core/src/account/attribution.ts` (new).
- **Dependencies:** HIS-430, HIS-294, COL-033.
- **Acceptance:**
  - [ ] The name is stored as text at deletion.
  - [ ] No profile link remains.
  - [ ] An owner cannot rewrite it.
  - [ ] An address-like name becomes a neutral label.
- **Test plan:** unit tests per rule; an owner-rewrite test; a label test.
- **Sources:** none external; the neutral-label rule is our proposal.
- **Baseline:** [~] Authored rows store an actor id and never a name, and the only name that survives sits on the member row. `commentComments` (`packages/db/src/schema.ts:4501`) stores `authorId` and `commentThreads` (:4470) stores `createdBy`, both written as the constant `LOCAL_ACTOR_ID = 'local'` (`apps/web/src/server/handlers/pages/_collab.ts:19`); `workspacePages` (:3528) stores neither. `workspaceMembers` (:3905) keeps `displayName` after removal, and `removedMemberLabel`, which composed `<name> (removed member)` from it, was deleted in #1714 because it had no call site; the rendering is still unbuilt. No `attributionName` or `attribution_name` column exists anywhere (grep over `packages` and `apps`, control: the same shape finds `removeMember` at `packages/db/src/repos/workspace-admin.ts:417`).
- **Arabic and RTL:** The neutral label is Arabic-ready; stored names keep their own direction.

### HIS-432 Ownership of a deleted member's pages

- **Parent / sub-features:** parent HIS-430, children HIS-432.1 to HIS-432.2
- **What it does:** States who owns the pages of a deleted member, since ownership cannot point at a deleted account.
- **Rules and edge cases:**
  1. Pages owned by a deleted member become workspace-owned, not member-owned.
  2. A workspace-owned page shows the recorded author and no owner name.
  3. Only owners of the workspace can edit a workspace-owned page's permissions.
  4. A deleted member's decks follow the same rule.
  5. A page that was workspace-owned before deletion is unchanged.
  6. A test asserts the workspace ownership and the author label.
- **Data:** `owner_kind` on pages and decks; no new table.
- **API and events:** written at deletion; event `content.reowned`.
- **UI:** an author label with no owner line.
- **Repo placement:** `packages/core/src/account/ownership.ts` (new).
- **Dependencies:** HIS-430, COL-214, HIS-252.
- **Acceptance:**
  - [ ] Pages become workspace-owned.
  - [ ] The author label remains.
  - [ ] Only owners edit permissions.
  - [ ] Decks follow the same rule.
- **Test plan:** unit tests over the reown; a permission test; a deck test.
- **Sources:** none external.
- **Baseline:** [~] There is no member-owned page to re-own. `workspacePages` (`packages/db/src/schema.ts:3528`) has no owner column and `pageWorkspaces` (:3519) has none either, so a page already belongs to its workspace through `workspace_id`. What is member-scoped is the private-page branch of a removal: `decideMemberRemoval` (`packages/core/src/workspace/removal.ts:40`) makes the admin name transfer, archive or delete, and refuses a transfer to someone who is not a member. No `ownerKind` or `owner_kind` column exists anywhere (grep, control: the same shape finds `removalBranch` written at `packages/db/src/repos/workspace-admin.ts:417`).
- **Arabic and RTL:** The author label is Arabic-ready.

### HIS-433 Comments and threads after a deletion

- **Parent / sub-features:** parent HIS-430, children HIS-433.1 to HIS-433.2
- **What it does:** States what happens to a deleted member's comments, mentions of them and threads they started.
- **Rules and edge cases:**
  1. Comments stay with their stored attribution.
  2. A mention of a deleted member renders as plain text and notifies nobody.
  3. A thread started by a deleted member stays open and can be closed by an owner.
  4. A reply that quoted the member keeps the quoted text.
  5. A notification addressed to the member is deleted with the account.
  6. A test asserts the plain-text mention and the open thread.
- **Data:** none.
- **API and events:** deletion path; no new event.
- **UI:** mentions render as text with no link.
- **Repo placement:** `packages/core/src/account/comments.ts` (new).
- **Dependencies:** HIS-430, COL-028, COL-310.
- **Acceptance:**
  - [ ] Comments keep their attribution.
  - [ ] Mentions render as text.
  - [ ] Threads stay open.
  - [ ] Quoted text is kept.
- **Test plan:** unit tests per rule; a mention test; a thread test.
- **Sources:** none external.
- **Baseline:** [~] Mentions are stored and the removed-member label is stated, and nothing joins the two. `commentMentions` (`packages/db/src/schema.ts:4521`) stores `userId` and `notifiedAt`, written in `packages/db/src/repos/comments.ts` at :249 and read for un-notified mentions at :313; no reader consults `workspace_members.removedAt`. `removedMemberLabel` was the stated rendering; it had no call site and was deleted in #1714, so the rendering is unbuilt.
- **Arabic and RTL:** The mention renders in the sentence's own direction.

### HIS-434 What the account's own history shows

- **Parent / sub-features:** parent HIS-430, children HIS-434.1 to HIS-434.2
- **What it does:** States that the deleted account's own history goes with it and what other members keep seeing.
- **Rules and edge cases:**
  1. The account's personal history, drafts and queue are deleted.
  2. Activity entries in shared workspaces stay and keep the stored attribution.
  3. The account's export is available before deletion for 30 days after a request (proposal).
  4. After deletion no export can be produced for that account.
  5. A support case cannot retrieve deleted content.
  6. A test asserts the export window and that shared activity entries survive.
- **Data:** none.
- **API and events:** deletion path; no new event.
- **UI:** an export action on the deletion screen with the window stated.
- **Repo placement:** `packages/core/src/account/history.ts` (new).
- **Dependencies:** HIS-430, HIS-203, HIS-029.
- **Acceptance:**
  - [ ] Personal history is deleted.
  - [ ] Shared activity entries survive.
  - [ ] The export window is 30 days.
  - [ ] No export exists after deletion.
- **Test plan:** unit tests over the window; an activity test; a negative test.
- **Sources:** none external; the 30-day window is our proposal.
- **Baseline:** [ ] No account deletion path exists, so there is nothing that could state this. The nearest stated behaviour is the workspace delete in `packages/core/src/workspace/delete.ts`: `WORKSPACE_DELETE_GRACE_DAYS` at :24, and `DELETE_COMPLETION_EFFECTS` at :91 with `recordDrops: 'all content'` and `recordKeeps: ['workspace_id', 'completed_at', 'actor']`. That object is the workspace, not the account, and it says nothing about the export window this entry proposes.
- **Arabic and RTL:** The window sentence uses Western digits.

### HIS-435 A member who deletes and returns

- **Parent / sub-features:** parent HIS-430, children HIS-435.1 to HIS-435.2
- **What it does:** States that a new account created later is a new member and does not inherit the old attribution.
- **Rules and edge cases:**
  1. A new account with the same name is a different member and is not linked to the old one.
  2. Content authored by the old account keeps the stored name and is not reattributed.
  3. An owner cannot merge the new account with the old attribution.
  4. A returning member's contributions list starts empty (HIS-290).
  5. The workspace does not notify anyone about the return.
  6. A test asserts no reattribution and an empty contributions list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/account/return.ts` (new).
- **Dependencies:** HIS-430, HIS-431, HIS-290.
- **Acceptance:**
  - [ ] A new account is a new member.
  - [ ] Old content is not reattributed.
  - [ ] No merge is offered.
  - [ ] The contributions list starts empty.
- **Test plan:** unit tests per rule; a reattribution test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for a returning member, and the schema makes the naive case a collision: `uniqueIndex('workspace_members_ws_email_idx').on(t.workspaceId, t.email)` (`packages/db/src/schema.ts:3931`) means a new account with the same email in the same workspace conflicts with the removed row, which stays in place with `removedAt` set and its state left `active` (`packages/db/src/repos/workspace-admin.ts:417`).
- **Arabic and RTL:** Names keep their own direction.
