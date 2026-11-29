# 12.37 What an account deletion leaves in a shared workspace

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (author and owner columns on notes, comments, decks and attachments), HIS-294 (attribution after you leave), COL-214 (ownership when a member is removed), COL-183 (transferring ownership), HIS-203 (retention and export). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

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
- **Baseline:** [ ] No stated behaviour exists for shared content when an account is deleted.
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
- **Baseline:** [~] Authored rows store an author id only; no stored display name survives deletion.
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
- **Baseline:** [ ] Ownership points at a member row and has no workspace fallback.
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
- **Baseline:** [ ] No stated behaviour exists for mentions of a deleted member.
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
- **Baseline:** [ ] The account deletion path states nothing about personal history or shared activity entries.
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
- **Baseline:** [ ] No rule exists for a member who deletes and returns.
- **Arabic and RTL:** Names keep their own direction.
