# 11.33 Legal hold

A hold is the one control that overrides a person's wish to delete. These entries set who may place one, what it freezes, and how it ends.

### PRM-370 Placing a hold

- **Parent / sub-features:** children PRM-371 (deletion), PRM-373 (scope), PRM-379 (limits)
- **What it does:** A hold is placed by a workspace owner with a written reason and a named matter, and it takes effect immediately.
- **Rules and edge cases:**
  - 1. Only an owner may place a hold, and the action requires a step-up proof (PRM-351).
  - 2. A hold needs a matter reference and a reason of at least 20 characters, and both are shown to anyone who later asks why something could not be deleted.
  - 3. A hold is workspace scoped by default, and a hold on a person's own account requires the account owner's own action.
  - 4. Placing a hold notifies every workspace owner and the affected people, once, with the scope.
  - 5. A hold does not grant anyone access to content they could not already read; it only prevents removal.
  - 6. A test asserts that a member cannot place a hold and that a hold without a matter reference is refused.
- **Data:** `legal_holds` (new): `id`, `workspace_id`, `scope`, `scope_id`, `matter_ref`, `reason`, `placed_by`, `placed_at`, `released_at`.
- **API and events:** `POST /api/workspaces/:id/holds`; audit `hold.placed`.
- **UI:** The compliance section with the hold list and the placement form.
- **Repo placement:** `packages/core/src/compliance/holds.ts` (new), `apps/web/src/server/handlers/workspaces/holds/route.ts` (new).
- **Dependencies:** PRM-351, PRM-110, PRM-150.
- **Acceptance:**
  - [ ] Only owners place holds.
  - [ ] A matter reference and a 20 character reason are required.
  - [ ] Holds are workspace scoped by default.
  - [ ] Owners and affected people are notified once.
  - [ ] A hold grants no access.
  - [ ] The member refusal test exists.
- **Test plan:** handler tests for permission and validation, UI test for the form.
- **Sources:** our design.
- **Baseline:** `[ ]` no hold exists.
- **Arabic and RTL:** The matter reference is free text and keeps its own direction; the reason field is right-aligned.

### PRM-371 A hold stops deletion

- **Parent / sub-features:** parent PRM-370; children PRM-372 (edits)
- **What it does:** While a hold applies, deletion is refused for the held items, and the refusal names the matter so a person is not left guessing.
- **Rules and edge cases:**
  - 1. A delete of a held item is refused with `held` and the matter reference, and nothing is removed.
  - 2. A bulk delete that includes one held item removes the others and reports the held one separately, so one hold does not block an entire cleanup.
  - 3. Deleting a whole collection containing a held item is refused entirely, because partial collection deletion would surprise the person.
  - 4. Deleting the workspace is refused while any hold applies, and the refusal names the holds.
  - 5. A scheduled deletion (an account closure) is paused by a hold and resumes if the hold is released before the closure completes.
  - 6. A test asserts the refusal code, the bulk behavior and the collection behavior.
- **Data:** none new; the hold check reads `legal_holds`.
- **API and events:** refusal code `held`; audit `hold.delete_refused` with a count.
- **UI:** The refusal message with the matter reference and a link to the hold.
- **Repo placement:** `packages/core/src/compliance/holds.ts` (new).
- **Dependencies:** PRM-370, PRM-230, PRM-210.
- **Acceptance:**
  - [ ] Single deletes are refused by name.
  - [ ] Bulk deletes remove the rest and report the held item.
  - [ ] Collection deletes are refused entirely.
  - [ ] Workspace deletion is refused while held.
  - [ ] Scheduled closures pause.
  - [ ] The three behavior tests exist.
- **Test plan:** handler tests for each case, unit test for the bulk split.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is one Arabic sentence that includes the matter reference as written.

### PRM-372 A hold does not freeze edits

- **Parent / sub-features:** parent PRM-371; children PRM-373 (scope)
- **What it does:** A hold prevents removal, not editing, and the version history keeps what was there when the hold was placed.
- **Rules and edge cases:**
  - 1. Editing a held item is allowed, because a hold is about preservation of records, not about freezing work.
  - 2. The version that existed when the hold was placed is pinned and cannot be pruned (ENC-273), so the held state is recoverable.
  - 3. The pinned version is marked in the history list as `held_state` with the hold's matter reference.
  - 4. Releasing the hold unpins that version and it ages out under the normal rules.
  - 5. A hold does not prevent a share from being removed, so access can still be narrowed while content is preserved.
  - 6. A test asserts that the held-state version survives 201 further edits and that release unpins it.
- **Data:** `record_versions.pinned_reason` value `held_state`.
- **API and events:** audit `hold.version_pinned`.
- **UI:** The history list with the held-state marker.
- **Repo placement:** `packages/core/src/compliance/holds.ts` (new), `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** PRM-371, ENC-273, PRM-030.
- **Acceptance:**
  - [ ] Editing stays allowed.
  - [ ] The held-state version is pinned.
  - [ ] The marker names the matter.
  - [ ] Release unpins it.
  - [ ] Shares can still be removed.
  - [ ] The 201-edit test exists.
- **Test plan:** unit test with a version fixture, UI test for the marker.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is an Arabic label with the matter reference as written.

### PRM-373 What a hold covers

- **Parent / sub-features:** parent PRM-370; children PRM-374 (transparency)
- **What it does:** A hold covers a workspace, a collection subtree, a set of items, or a person's messages, and the scope is one of those four shapes.
- **Rules and edge cases:**
  - 1. Four scope shapes: workspace, collection subtree, item list, and a person's messages in a workspace.
  - 2. A collection subtree hold follows items added later, so moving an item into a held subtree holds it too.
  - 3. An item-list hold covers exactly the listed ids and does not follow copies.
  - 4. A person-messages hold covers direct messages in that workspace and not messages in other workspaces.
  - 5. Scope changes require a new hold; a hold is never edited, so the history of what was held stays clean.
  - 6. A test asserts that an item moved into a held subtree becomes held and that an item-list hold does not follow a copy.
- **Data:** `legal_holds.scope` values `workspace`, `subtree`, `items`, `person_messages`; `scope_id`.
- **API and events:** none beyond placement.
- **UI:** The scope picker with the four shapes.
- **Repo placement:** `packages/core/src/compliance/holds.ts` (new).
- **Dependencies:** PRM-370, PRM-240, PRM-150.
- **Acceptance:**
  - [ ] Four scope shapes exist.
  - [ ] Subtree holds follow additions.
  - [ ] Item holds do not follow copies.
  - [ ] Person holds are workspace scoped.
  - [ ] Holds are never edited.
  - [ ] The subtree test exists.
- **Test plan:** unit tests per scope shape, handler test for the picker validation.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The four shapes are Arabic labels, each one or two words.

### PRM-374 The person on hold can see it

- **Parent / sub-features:** parent PRM-373; children PRM-375 (release)
- **What it does:** A person whose content is held sees that a hold applies and the matter reference, without being told anything about the investigation behind it.
- **Rules and edge cases:**
  - 1. The affected person sees a banner on the held items naming the matter reference and the date.
  - 2. The banner says deletion is paused and who to ask, and it does not name the requester beyond the matter reference.
  - 3. A person cannot remove the banner, but it does not block reading or editing.
  - 4. The person's own data export includes the hold rows that apply to them.
  - 5. A workspace-wide hold shows the banner to every member, because every member's content is in scope.
  - 6. A test asserts that the banner names the matter and that the export includes the hold row.
- **Data:** none new.
- **API and events:** none.
- **UI:** The held banner and the export section.
- **Repo placement:** `apps/web/src/components/held-banner.tsx` (new).
- **Dependencies:** PRM-373, PRM-210.
- **Acceptance:**
  - [ ] The banner names the matter and the date.
  - [ ] It says who to ask.
  - [ ] It cannot be dismissed.
  - [ ] The export includes hold rows.
  - [ ] Workspace holds show to all members.
  - [ ] The export test exists.
- **Test plan:** UI test for the banner, handler test for the export content.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The banner is Arabic and places the matter reference as written inside the sentence.

### PRM-375 Reviewing and releasing a hold

- **Parent / sub-features:** parent PRM-374; children PRM-376 (requests)
- **What it does:** A hold is reviewed every 90 days and released by an owner with a reason, and release never deletes anything by itself.
- **Rules and edge cases:**
  - 1. Every hold appears in a review queue at 90 days, stated as a proposal, and the queue shows age and scope.
  - 2. Review can extend (with a new reason), or release; there is no silent expiry, because a lapsed hold would surprise everyone.
  - 3. Release requires an owner and a reason, and writes the release time.
  - 4. Release does not delete anything; items return to the normal retention rules and age out from their own timestamps.
  - 5. Releasing a hold that is the only thing blocking a scheduled closure lets the closure resume on its next check.
  - 6. A test asserts that a hold past 90 days appears in the queue and that release deletes nothing.
- **Data:** `legal_holds.reviewed_at`, `released_by`, `release_reason`.
- **API and events:** `POST /api/workspaces/:id/holds/:id/release`; audit `hold.reviewed`, `hold.released`.
- **UI:** The review queue with extend and release.
- **Repo placement:** `packages/core/src/compliance/holds.ts` (new), `apps/worker/src/` (verified area).
- **Dependencies:** PRM-371, PRM-230..
- **Acceptance:**
  - [ ] The queue exists at 90 days by proposal.
  - [ ] Extend needs a new reason.
  - [ ] No silent expiry.
  - [ ] Release needs an owner and a reason.
  - [ ] Release deletes nothing.
  - [ ] The release test exists.
- **Test plan:** unit test with a fake clock, handler test for release permissions.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The queue rows are Arabic with the age in days.

### PRM-376 Holds and requests from the person

- **Parent / sub-features:** parent PRM-375; children PRM-379 (limits)
- **What it does:** A deletion or erasure request that meets a hold is answered honestly: the request is recorded, the held part is refused, and the person is told why.
- **Rules and edge cases:**
  - 1. The request is recorded with its scope and the hold that blocked it.
  - 2. Everything outside the hold is deleted, so a request is partly fulfilled rather than wholly refused.
  - 3. The response names the matter reference and the fact that a legal obligation is the reason, without naming the requester.
  - 4. When the hold is released, the earlier request is not replayed automatically; the person is told they may ask again, because a year-old request may no longer be what they want.
  - 5. A person cannot waive a hold by consent, and the refusal says so once.
  - 6. A test asserts partial deletion, the response fields, and that release does not replay the request.
- **Data:** `deletion_requests.blocked_by_hold_id`.
- **API and events:** audit `hold.request_blocked`.
- **UI:** The request status page with the held section.
- **Repo placement:** `packages/core/src/compliance/holds.ts` (new), `packages/core/src/compliance/requests.ts` (new).
- **Dependencies:** PRM-371, PRM-210..
- **Acceptance:**
  - [ ] The request is recorded.
  - [ ] The rest is deleted.
  - [ ] The reason names the matter, not the requester.
  - [ ] Release does not replay the request.
  - [ ] Consent cannot waive a hold.
  - [ ] The partial deletion test exists.
- **Test plan:** handler test for the partial path, unit test for the replay refusal.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The status page is Arabic and separates the deleted count from the held count.

### PRM-377 Holds across accounts

- **Parent / sub-features:** parent PRM-370; children PRM-373 (scope)
- **What it does:** A hold in one workspace does not follow a person into another, and a hold on a person's own account covers only that account.
- **Rules and edge cases:**
  - 1. Each workspace places its own hold; there is no product-wide hold that one workspace can place on another.
  - 2. An account-level hold covers the person's own vault and their messages, and it requires the person's own confirmation unless a documented legal process is in force, which is handled outside the product.
  - 3. Content a person copied from a held workspace into their own vault is not held, because the copy is a new record.
  - 4. A person who leaves a workspace with a hold on their messages keeps the hold on those messages, which remain in the workspace.
  - 5. Two workspaces holding the same person produce two independent holds with two matter references.
  - 6. A test asserts that a hold in one workspace does not block deletion in another.
- **Data:** none new.
- **API and events:** none.
- **Repo placement:** `packages/core/src/compliance/holds.ts` (new).
- **Dependencies:** PRM-373, PRM-240.
- **UI:** None directly; the hold appears in each account's own hold list.
- **Acceptance:**
  - [ ] Holds are per workspace.
  - [ ] Account holds need the person's confirmation or an outside process.
  - [ ] Copies are not held.
  - [ ] Departing members keep the hold on their messages.
  - [ ] Two workspaces make two holds.
  - [ ] The cross-workspace test exists.
- **Test plan:** handler test for the cross-workspace case, unit test for copies.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each hold names its own workspace, and the two references are shown side by side.

### PRM-378 The record of a hold

- **Parent / sub-features:** parent PRM-370; children PRM-375 (release)
- **What it does:** Placement, review and release are audit events that survive the hold, and the hold's own rows are kept after release for the workspace audit retention.
- **Rules and edge cases:**
  - 1. Events: placed, reviewed, extended, released, delete refused, request blocked.
  - 2. Each event carries the matter reference and the scope, never the content of a held item.
  - 3. Released holds stay in the hold list marked released, with their dates, so a later reader can see the whole story.
  - 4. The hold list is readable by owners and admins with the compliance permission, and by nobody else.
  - 5. A person can see the events that concern their own content through their own activity view.
  - 6. A test asserts that a released hold still appears in the list and that no item content appears in any hold event.
- **Data:** `legal_holds` rows kept after release; audit events.
- **API and events:** `GET /api/workspaces/:id/holds`.
- **UI:** The hold list with released entries and the audit filter.
- **Repo placement:** `packages/core/src/compliance/holds.ts` (new), `packages/db/src/repos/audit.ts` (verified area).
- **Dependencies:** PRM-150, PRM-110..
- **Acceptance:**
  - [ ] Six event kinds exist.
  - [ ] No content in events.
  - [ ] Released holds stay listed.
  - [ ] The list needs the compliance permission.
  - [ ] The person sees their own events.
  - [ ] The released-hold test exists.
- **Test plan:** handler tests for the list and permissions, unit test for the event fields.
- **Sources:** our design.
- **Baseline:** `[~]` the audit repo exists; no hold rows are written (verified).
- **Arabic and RTL:** Released entries carry an Arabic label and both dates in the interface calendar.

### PRM-379 What a hold cannot preserve

- **Parent / sub-features:** parent PRM-370
- **What it does:** The spec states the limits of a hold, so nobody promises a court that the product preserves more than it can.
- **Rules and edge cases:**
  - 1. A hold cannot preserve content the service never had, such as a draft never saved or a record on a device that never synced.
  - 2. It cannot preserve a copy the person made outside the product before the hold.
  - 3. It cannot recover content deleted before the hold was placed, unless it is still inside the version history window.
  - 4. It cannot preserve encrypted content whose key no longer exists, and a lost key is a lost record regardless of a hold.
  - 5. It cannot stop an authorized person from reading held content they already had access to; a hold is not a seal.
  - 6. A test asserts the limits text lists these five points and that the placement form links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the compliance section.
- **Repo placement:** `packages/core/src/compliance/holds.ts` (new).
- **Dependencies:** PRM-370, PRM-372, ENC-050.
- **Acceptance:**
  - [ ] Unsaved and unsynced content is named.
  - [ ] Outside copies are named.
  - [ ] Prior deletions are named.
  - [ ] Lost keys are named.
  - [ ] Reading is not stopped.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.
