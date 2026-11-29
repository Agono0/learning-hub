# 15.19 Suspension and legal hold

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the states in which a workspace is still there but stopped: a suspension for abuse, for a billing failure beyond the stated grace, or for a legal hold, and what each state allows. Deleting a workspace is `04-admin-and-workspace-controls.md` (ADX-006); a failed payment's effect is `07-billing-hygiene-and-support.md` (BIL-004); retention is `08-retention-and-data-lifecycle.md` (RET-001); the operator path is `18-break-glass-access.md` (BGL-001).

Read in the tree before writing:

- `07-billing-hygiene-and-support.md` BIL-004 already states that a failed payment never locks a user out of their own data. Every rule in this file has to keep that true: suspension stops the hosted surface growing, never the person's access to what they already have.
- `packages/db/src/schema.ts` has no plan, workspace or state table, so a workspace state column is `[ ]` new with a migration placeholder.
- `02-entitlements-and-plan-limits.md` ENT-003 states that every hosted limit is enforced on the server and that the refusal says what to do; a suspension refusal uses the same refusal path with its own reason.
- `08-retention-and-data-lifecycle.md` RET-005 states two cases where deletion waits; a legal hold is a third and has to be stated here rather than left implicit.

### SUS-001 A suspension stops growth and keeps access, and the reason is one of four

- **Parent / sub-features:** root of 15.19. Children SUS-002 (legal hold), SUS-003 (reactivation and notice).
- **What it does:** A workspace can be suspended for one of four stated reasons, and in every case the members keep reading and exporting their own data while the hosted surface stops accepting new work.
- **Rules and edge cases:**
  - 1. The reasons are a closed list: reported abuse, a billing failure past the stated grace, a legal hold, or the owner's own request.
  - 2. Suspension stops new hosted writes and new public serving; it never blocks reading, searching, exporting, downloading invoices, or deleting one's own content.
  - 3. Local-first work continues on the user's own device (ENT-006) and the refusal appears only when a sync would write to the hosted surface.
  - 4. The state and its reason category are visible to every member, not only the owner, so nobody is left guessing why saving stopped.
  - 5. A suspended workspace keeps its seats and its data; nothing is pruned, and retention continues on its own schedule (RET-001) unless a legal hold says otherwise (SUS-002).
  - 6. Suspension is reversible by the same switch, and the switch names who can flip it per reason: the owner for their own request, an operator for abuse, and the billing path for a payment failure.
  - 7. A workspace cannot be suspended and deleted at once; the delete path requires the workspace to be out of suspension first, so a suspension cannot be used to skip the delete confirmation.
  - 8. A test suspends a workspace and asserts reads, export and invoice download still work while a hosted write is refused with the reason named.
  - 9. A test asserts every member can see the state and reason category.
  - 10. A test asserts a suspended workspace cannot be deleted until it is reactivated.
- **Data:** `workspaces.state` (`active`, `suspended`, `legal_hold`), `state_reason`, `state_changed_at`, `state_changed_by` (`new`).
- **API and events:** `POST /api/workspaces/:id/suspend` and `/reactivate` (`new`). Events `workspace.suspended`, `workspace.reactivated`.
- **UI:** a banner for every member, and the owner's control.
- **Repo placement:** core `packages/core/src/workspace/state.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-004, ENT-003, ENT-006, RET-001, ADX-006.
- **Acceptance:**
  - [ ] The reasons are a closed list of four.
  - [ ] Reads, export and invoice download keep working.
  - [ ] Local work continues and the refusal appears on sync.
  - [ ] Every member sees the state and reason category.
  - [ ] A suspended workspace cannot be deleted.
- **Test plan:** a read-export-still-works test; a write-refusal test; a member-visibility test; a delete-blocked test.
- **Sources:** our design; the no-lockout rule is BIL-004's.
- **Baseline:** `[ ]` no workspace state exists.
- **Arabic and RTL:** The banner and reason categories are translated; the owner's control mirrors.

### SUS-002 A legal hold is narrower, stated, and outlasts everything else

- **Parent / sub-features:** SUS-001. Children SUS-002.1 (what it freezes), SUS-002.2 (who can lift it).
- **What it does:** A legal hold freezes deletion and retention for a workspace while leaving reading and export available to its members, and it is the only state that overrides the retention schedule.
- **Rules and edge cases:**
  - 1. A legal hold is set by an operator with a recorded authority reference and an end date or an explicit open-ended flag; there is no hold without one of the two.
  - 2. While a hold is in force, retention deletion (RET-001) and export-archive expiry (RET-004) are paused for that workspace, and the pause is visible on the retention screen rather than silent.
  - 3. Members keep reading and exporting; a hold is not a lockout and never becomes one.
  - 4. A hold blocks deletion of the workspace, of responses, and of anything else a member would normally be able to delete, and the refusal says a hold is in force without disclosing the authority reference.
  - 5. The authority reference is visible only to operators, not to members or to the owner, and the member-facing text names the state without the reason.
  - 6. Lifting a hold requires the same authority as setting it, and lifting resumes retention from the moment of lifting rather than retroactively deleting what would have expired, with the catch-up stated.
  - 7. A test sets a hold and asserts retention deletes nothing and the retention screen shows the pause.
  - 8. A test asserts a member's delete is refused without disclosing the authority reference.
  - 9. A test lifts a hold and asserts retention resumes and the catch-up is stated.
- **Data:** `legal_holds(id, workspace_id, authority_ref, opened_at, ends_at, opened_by, lifted_at)` (`new`).
- **API and events:** internal only. Events `legal_hold.opened`, `legal_hold.lifted`.
- **UI:** the member banner's neutral wording, the retention screen's pause, and the internal hold record.
- **Repo placement:** core `packages/core/src/workspace/legal-hold.ts` (`new`), tests (`new`).
- **Dependencies:** SUS-001, RET-001, RET-004, BGL-001.
- **Acceptance:**
  - [ ] A hold requires an authority reference and an end date or an open-ended flag.
  - [ ] Retention and archive expiry pause and the pause is visible.
  - [ ] Members keep reading and exporting.
  - [ ] Deletions are refused without disclosing the reference.
  - [ ] Lifting resumes retention with the catch-up stated.
- **Test plan:** a retention-pause test; a delete-refusal test; a lift-resume test; a visibility test.
- **Sources:** our design.
- **Baseline:** `[ ]` no hold exists.
- **Arabic and RTL:** The member banner is a translated neutral phrase; the internal record is English-only.

### SUS-003 The notice names the state, the reason category and what still works

- **Parent / sub-features:** SUS-001. Children SUS-003.1 (notice), SUS-003.2 (repeat).
- **What it does:** When a workspace's state changes, every member gets one notice that names the state, the reason category, what still works and, where there is one, when it ends.
- **Rules and edge cases:**
  - 1. The notice is one message per state change, not a daily reminder, and the banner carries the standing reminder instead.
  - 2. It names the reason category in plain words: reported abuse, payment, legal, or the owner's request.
  - 3. It states what still works, in the same words the banner uses, so a member is not left to discover it.
  - 4. It states the end date when there is one, and says plainly when there is not.
  - 5. It never names another member, an amount owed, or an authority reference.
  - 6. A reactivation notice is one message as well, and it does not repeat the earlier one's text.
  - 7. A member who joined after the suspension gets the banner and not the notice, because the notice belongs to the moment of change.
  - 8. A test suspends and asserts one notice per member naming state, reason category and what works.
  - 9. A test asserts the notice names no amount and no other member.
  - 10. A test joins a member during suspension and asserts they see the banner and receive no notice.
- **Data:** the notice record from the notification path (`[~]` exists in `notification_log`).
- **API and events:** part of the state change. Events `workspace.state.notice_sent`.
- **UI:** the notice and the banner.
- **Repo placement:** core `packages/core/src/workspace/state-notice.ts` (`new`), tests (`new`).
- **Dependencies:** SUS-001, NTF-001, BIL-004.
- **Acceptance:**
  - [ ] One notice per state change, not a repeat.
  - [ ] Reason category in plain words.
  - [ ] What still works is stated.
  - [ ] End date stated or its absence stated.
  - [ ] No amount, other member or authority reference.
- **Test plan:** a one-notice test; a content test; a late-joiner test.
- **Sources:** our design.
- **Baseline:** `[~]` the notification log exists; no state notices are sent.
- **Arabic and RTL:** The notice is translated and right-aligned; amounts are absent by design.
