# 15.15 A downgrade that lands over the limit

Header: repo read at branch head `8c2f6111` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the case where a workspace's plan shrinks below what it is already using: what the app says before the change, what it does to the data after it, and how the state clears. The limit table and its server enforcement are `02-entitlements-and-plan-limits.md` (ENT-001 to ENT-003); seats are ENT-004; the mid-period proration is BIL-002; retention keeps running on its own schedule (`08-retention-and-data-lifecycle.md`, RET-001).

Read in the tree before writing:

- `packages/db/src/limits.ts` has `MAX_ROW_LIMIT = 10_000` and `rowLimit(limit, fallback, max)`; it is a read cap, not a plan limit, and nothing in the tree maps a plan to a row count.
- `packages/db/src/schema.ts` has no plan, subscription or entitlement table, so every plan state here is `[ ]` new with a migration placeholder.
- `packages/core/src/readiness/`, `packages/core/src/practice/` and the deck paths all read through `packages/db/src/limits.ts`, which means one enforcement point can apply a read-only state consistently instead of each screen deciding.
- `02-entitlements-and-plan-limits.md` rule 3 states that a downgrade takes effect within the cache window and that the UI says how long. This file states what the workspace looks like once it has.
- `08-retention-and-data-lifecycle.md` RET-005 states two cases where deletion waits; an over-limit state is deliberately not a third, and that is stated here rather than left to be discovered.

### DGL-001 An over-limit workspace goes read-only in the affected area, and nothing is deleted

- **Parent / sub-features:** root of 15.15. Children DGL-002 (what is named first), DGL-003 (getting back under).
- **What it does:** When a plan change leaves a workspace using more than the new limit allows, the affected area stops accepting new items and keeps everything it has, readable and exportable.
- **Rules and edge cases:**
  - 1. The over-limit state is computed from the same typed limit table the app and server already read (ENT-001, ENT-002), so a screen and a refusal can never disagree about whether the workspace is over.
  - 2. Read-only means reads, search, export and deletion still work; it means creation and growth stop, and the refusal names the limit and the way out (ENT-003 rule).
  - 3. Nothing is deleted to fit a smaller plan, ever, and the downgrade confirmation says so in those words.
  - 4. Retention keeps running on its own schedule while the workspace is over its limit (RET-001), and the over-limit notice states that, because a user who assumes a downgrade pauses deletion would be wrong.
  - 5. Editing an existing item is allowed when the edit does not grow the counted thing; a bulk edit that would grow it is refused as a whole rather than partly applied.
  - 6. Sharing and publishing already-published items keep working, since stopping them would break pages other people rely on; creating new public items stops.
  - 7. Seats behave the same way: existing members stay, and inviting or accepting a new member is refused with the seat limit named (ENT-004).
  - 8. The state is per area, not per workspace: a workspace over its storage limit can still create members, and one over its seat limit can still create content.
  - 9. Local-first work is unaffected (ENT-006): a user's own device keeps working and the over-limit refusal appears when a sync would grow the counted thing.
  - 10. A test downgrades a workspace with more items than the new limit and asserts the count is unchanged after the change.
  - 11. A test asserts reads, export and deletion still work and that creation is refused with the limit named.
  - 12. A test asserts retention still deletes on schedule while over the limit.
  - 13. A test asserts an edit that does not grow the counted thing is allowed.
- **Data:** the plan and entitlement rows (`new`), and a derived over-limit state that is not stored but computed per request.
- **API and events:** refusals carry a typed reason (`limit_exceeded` with the limit name) from the existing refusal path. Events `workspace.over_limit.entered`, `workspace.over_limit.cleared`.
- **UI:** a stated banner on the affected area, the over-limit notice, and the billing screen's explanation.
- **Repo placement:** core `packages/core/src/entitlements/over-limit.ts` (`new`), the read cap path (`[~]` exists in `packages/db/src/limits.ts`), tests (`new`).
- **Dependencies:** ENT-001, ENT-002, ENT-003, ENT-004, ENT-006, RET-001, BIL-002.
- **Acceptance:**
  - [ ] The over-limit state comes from the same table the refusals use.
  - [ ] Nothing is deleted to fit the plan.
  - [ ] Retention still runs on schedule and the notice says so.
  - [ ] Published items keep working.
  - [ ] The state is per area, not per workspace.
  - [ ] A non-growing edit is allowed.
- **Test plan:** a count-unchanged test; a read-export-delete test; a retention-while-over test; a non-growing-edit test; a per-area test.
- **Sources:** our design. Nothing here adopts a vendor's plan limits or overage pricing.
- **Baseline:** `[ ]` no plan or entitlement layer exists.
- **Arabic and RTL:** The banner and refusal are translated; the limit name is a translated phrase, not a raw identifier.

### DGL-002 The screen before the change names what will be affected, in a stated order

- **Parent / sub-features:** DGL-001. Children DGL-002.1 (preview), DGL-002.2 (confirmation).
- **What it does:** Before a downgrade is confirmed the owner sees which areas will go over, by how much, and what will stop working, so the choice is made with the numbers in front of them.
- **Rules and edge cases:**
  - 1. The preview lists each area the new plan constrains, with current usage, the new limit, and the difference, in the same units the usage screen uses (USE-001).
  - 2. The list is ordered by what hurts most first: seats, then storage, then anything that stops a public page working, and the order is stated rather than implied.
  - 3. Anything that will stop working is named as a sentence, not an icon, so a downgrade that breaks a published page cannot be mistaken for a cosmetic change.
  - 4. The preview states what stays: reads, export, deletion and already-published items.
  - 5. The confirmation requires the owner, and a non-owner admin sees the preview with a stated reason that only the owner can confirm (ADX-002).
  - 6. The preview is generated from current usage at the moment it is shown, and if usage changed by the time of confirmation the difference is shown again rather than silently committed.
  - 7. The timing is stated: when the change takes effect, which for a scheduled downgrade is the period end (BIL-002), and the preview says which period.
  - 8. A test renders a preview for a workspace over seats and over storage and asserts both are listed with units and differences.
  - 9. A test asserts a non-owner cannot confirm and sees why.
  - 10. A test changes usage between preview and confirm and asserts the difference is shown again.
- **Data:** derived from usage and entitlement rows; the confirmation is recorded in the audit log (ADX-005).
- **API and events:** `POST /api/billing/downgrade/preview` (`new`). Events `billing.downgrade.previewed`, `billing.downgrade.confirmed`.
- **UI:** the preview sheet with the ordered list and the confirm action.
- **Repo placement:** core `packages/core/src/entitlements/downgrade-preview.ts` (`new`), tests (`new`).
- **Dependencies:** DGL-001, USE-001, ENT-004, BIL-002, ADX-002, ADX-005.
- **Acceptance:**
  - [ ] Every constrained area is listed with current, limit and difference in usage-screen units.
  - [ ] The order is stated and starts with what hurts most.
  - [ ] What stops working is a sentence.
  - [ ] What stays is stated.
  - [ ] Only an owner can confirm, and the reason is shown.
  - [ ] A usage change between preview and confirm is shown again.
- **Test plan:** a two-area preview test; a non-owner test; a changed-usage test; an effective-date test.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview path exists.
- **Arabic and RTL:** Units and numbers use the locale's format; the ordered list mirrors.

### DGL-003 Getting back under the limit is stated, and the state clears on its own

- **Parent / sub-features:** DGL-001. Children DGL-003.1 (the ways out), DGL-003.2 (clearing).
- **What it does:** The over-limit banner states the concrete ways to get back under, and the state clears by itself as soon as usage is under the limit again, with no support step.
- **Rules and edge cases:**
  - 1. The ways out are listed in the order that suits the user: remove or archive what is not needed, export and then delete, or move up a plan; each is a link to the place it happens.
  - 2. Deleting from an over-limit area is allowed and is the recommended route, so the state never traps a user who wants to comply.
  - 3. Archiving counts the same as deleting for the counted thing only when the archive is outside the counted area, and the banner says which it is.
  - 4. The state clears within the same cache window the plan change uses (ENT-002 rule 3), and the banner says how long, so a user who deleted enough is not left staring at a stale refusal.
  - 5. The clear event is recorded with the usage at the time, so a support question about a stuck banner has an answer.
  - 6. A workspace that moves back up a plan clears the state immediately rather than waiting for the window.
  - 7. No support action is needed to clear the state, and the support catalogue does not list one (`13-support-actions-catalogue.md`).
  - 8. A test deletes enough to get under and asserts the state clears within the stated window.
  - 9. A test moves up a plan and asserts the state clears at once.
  - 10. A test asserts deletion is possible while over the limit and that archiving's effect matches what the banner said.
- **Data:** the clear event (`new`), and usage read at clear time.
- **API and events:** `GET /api/workspaces/:id/over-limit` returning the ways out and the window. Events `workspace.over_limit.cleared`.
- **UI:** the banner's ways-out list and the cleared state.
- **Repo placement:** core `packages/core/src/entitlements/over-limit.ts` (`new`), tests (`new`).
- **Dependencies:** DGL-001, ENT-002, XAR-001, ADX-006.
- **Acceptance:**
  - [ ] The ways out are ordered and each links to where it happens.
  - [ ] Deletion is possible while over the limit.
  - [ ] Archiving's effect matches what the banner says.
  - [ ] The clear happens within the stated window, or at once on an upgrade.
  - [ ] The clear is recorded with the usage at the time.
- **Test plan:** a delete-to-clear test; an upgrade-clears test; an archive-effect test; a recorded-clear test.
- **Sources:** our design.
- **Baseline:** `[ ]` no over-limit state exists to clear.
- **Arabic and RTL:** The ways-out list is translated and mirrors; the links keep their target labels.
