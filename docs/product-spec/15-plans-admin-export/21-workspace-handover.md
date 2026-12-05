# 15.21 Handing a workspace over

**Status:** reachable - `packages/core/src/workspace/handover.ts` exists and the import graph reaches it; `packages/core/tests/c8-handover-surface.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what a workspace needs before its owner or its only admin walks away: the things that break quietly when nobody owns them, and the check the app runs to name them. Ownership transfer is `04-admin-and-workspace-controls.md` (ADX-004); roles are ADX-002; automations and their owner rule are `../14-forms-sites-automations/05-automation-engine.md` (AUE-001 rule 5); API keys are `../14-forms-sites-automations/07-public-api-and-keys.md` (PAPI-002); the billing contact is `16-billing-contact-and-tax-details.md` (BCT-001).

Read in the tree before writing:

- `packages/db/src/schema.ts` has no workspace, member, key or automation table, so the handover record is `[ ]` new with a migration placeholder.
- `05-automation-engine.md` AUE-001 rule 5 already pauses a rule whose owner leaves and lists it as needing an owner, which is the pattern this file extends to every other thing that can be orphaned.
- `07-public-api-and-keys.md` PAPI-002 gives a key an owner and a last-used time, which is the evidence a handover check needs to say whether a key is still in use.
- Nothing in the tree computes a handover state; the app has no notion of a workspace being unprepared for a change of hands.

### WHO-001 The handover check names every orphaned thing before anyone leaves

- **Parent / sub-features:** root of 15.21. Children WHO-002 (the checklist), WHO-003 (after the transfer).
- **What it does:** Before an owner or only admin is removed or transferred out, the app lists everything that would be left without a person: automations, API keys, webhooks, the billing contact, pending invites, verified domains and published sites.
- **Rules and edge cases:**
  - 1. The check runs against the person leaving and names each item with its name and its last-used time where one exists.
  - 2. Each item is one of three: transferable to a named remaining member, safe to disable, or needing a decision the app cannot make.
  - 3. An automation with no remaining owner is listed as paused by AUE-001 rule 5 and offered a transfer, not silently paused.
  - 4. An API key is listed with its last-used time, and a key unused for a stated period is offered for revocation rather than transfer, because a key belongs to a system, not to a person.
  - 5. A webhook endpoint is listed with its last delivery result, so a broken endpoint is visible before it becomes the next owner's problem.
  - 6. The billing contact, when it is the person leaving, must be replaced before the transfer proceeds, since an invoice cannot be addressed to someone who has gone.
  - 7. Pending invites are listed with their dates and can be revoked in place (INV-003).
  - 8. A test removes an owner with one automation, one key and one webhook and asserts all three are listed with the offered action.
  - 9. A test asserts the transfer is blocked while the billing contact is the leaving person.
  - 10. A test asserts an unused key is offered for revocation, not transfer.
- **Data:** a handover check computed on demand; no stored table beyond the transfer record.
- **API and events:** `GET /api/workspaces/:id/handover-check?principal=:id` (`new`). Events `handover.checked`.
- **UI:** the checklist shown inside the transfer flow.
- **Repo placement:** core `packages/core/src/workspace/handover.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-002, ADX-004, AUE-001, PAPI-002, WHK-002, BCT-001, INV-003.
- **Acceptance:**
  - [ ] The check names automations, keys, webhooks, billing contact, invites, domains and sites.
  - [ ] Each item has one of three outcomes and an offered action.
  - [ ] An unused key is offered for revocation.
  - [ ] A webhook is listed with its last delivery result.
  - [ ] The transfer is blocked while the leaving person is the billing contact.
- **Test plan:** a multi-item check test; a billing-contact block test; a key-revocation offer test; an invite-revoke test.
- **Sources:** our design; the owner-pause rule is AUE-001's.
- **Baseline:** `[ ]` no handover check exists.
- **Arabic and RTL:** The checklist is translated and mirrors; item names keep their own script.

### WHO-002 The checklist is one screen, and it can be finished in any order

- **Parent / sub-features:** WHO-001. Children WHO-002.1 (order), WHO-002.2 (partial states).
- **What it does:** The handover screen lets each item be resolved in place and in any order, keeps what is done, and states what still blocks the transfer.
- **Rules and edge cases:**
  - 1. Each item has its own action on the same screen, and resolving one does not lose the state of the others.
  - 2. The screen states which items block the transfer and which are advisory, so an owner knows what must be done before leaving and what can be left.
  - 3. A partially resolved handover is remembered against the transfer, so an interrupted handover does not start over.
  - 4. A blocking item that cannot be resolved because there is no eligible member says so, and offers to invite someone (INV-001) rather than dead-ending.
  - 5. Resolving an item is recorded with who did it and when, since a handover is often done by someone other than the leaving person.
  - 6. A test resolves three items in a different order and asserts all three stick and the blocking set updates.
  - 7. A test leaves the screen and returns and asserts the resolved items are still resolved.
  - 8. A test with no eligible member asserts the invite offer appears instead of a dead end.
- **Data:** `handover_transfers(id, workspace_id, from_principal, to_principal, state, items JSON, updated_at)` (`new`).
- **API and events:** `PATCH /api/workspaces/:id/handover/:transferId` (`new`). Events `handover.item_resolved`.
- **UI:** the single handover screen.
- **Repo placement:** core `packages/core/src/workspace/handover.ts` (`new`), the transfer screen (`new`), tests (`new`).
- **Dependencies:** WHO-001, ADX-004, INV-001.
- **Acceptance:**
  - [ ] Items resolve in place and in any order.
  - [ ] Blocking and advisory items are distinguished.
  - [ ] A partial handover is remembered.
  - [ ] No eligible member offers an invite, not a dead end.
  - [ ] Each resolution records who and when.
- **Test plan:** an out-of-order test; a resume test; a no-member test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no handover screen exists.
- **Arabic and RTL:** The screen is translated and mirrors; statuses are translated words, not colour alone.

### WHO-003 After the transfer, the workspace states who owns what

- **Parent / sub-features:** WHO-001. Children WHO-003.1 (the summary), WHO-003.2 (the leftover list).
- **What it does:** When the transfer completes, the workspace shows one summary of who now owns each thing, and anything still unowned is listed on the workspace's health screen until someone takes it.
- **Rules and edge cases:**
  - 1. The summary names the owner, the billing contact, and the owner of each automation and key that was transferred.
  - 2. Anything advisory that was left unresolved appears on the health screen with its age, and stays there until it is resolved or dismissed with a reason.
  - 3. Dismissing an item records the reason and the person, and the item stops appearing without being deleted from the record.
  - 4. The summary is available afterwards, so a new owner joining six months later can read what the handover did.
  - 5. A workspace with no owner after a transfer is impossible by construction (ADX-004 keeps one owner), and the summary states the single owner rather than a list.
  - 6. A test completes a transfer and asserts the summary names the new owner and each transferred item's owner.
  - 7. A test leaves an advisory item and asserts it appears on the health screen with its age.
  - 8. A test dismisses an item and asserts the reason is recorded and the item stops appearing.
- **Data:** the transfer record's summary and the health-screen items (`new`).
- **API and events:** `GET /api/workspaces/:id/handover/:transferId/summary` (`new`). Events `handover.completed`.
- **UI:** the summary and the health screen.
- **Repo placement:** core `packages/core/src/workspace/handover.ts` (`new`), the health screen (`new`), tests (`new`).
- **Dependencies:** WHO-001, WHO-002, ADX-004, `09-admin-reporting-and-health.md` (RPT-001).
- **Acceptance:**
  - [ ] The summary names the owner and each transferred item's owner.
  - [ ] Leftover items appear on the health screen with their age.
  - [ ] A dismissal records its reason and stops the item appearing.
  - [ ] The summary stays available afterwards.
  - [ ] The summary states a single owner.
- **Test plan:** a summary test; a leftover-age test; a dismissal-record test.
- **Sources:** our design.
- **Baseline:** `[ ]` no summary or health items exist.
- **Arabic and RTL:** The summary is translated and mirrors; names keep their own script.
