# 15.2 Entitlements and plan limits

Header: repo read at branch head `fe7e1d88` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file is the full-template form of the plan rules sketched in `01-plan-limits-admin-export.md` (PLN-001 to PLN-007). Those entries stay where they are and keep their ids; this file states the mechanism behind them. No price appears in this file: prices live in the billing system and the UI reads them (PLN-005).

Read in the tree before writing:

- `packages/db/src/schema.ts` (136 tables) has no plan, subscription, entitlement, seat or billing table. `packages/core/src/ai/settings.ts` holds `aiApiKey` and AI settings on one settings row, and that is the closest thing to a quota record.
- `packages/db/src/limits.ts` is a row-limit guard (`MAX_ROW_LIMIT = 10_000`, `rowLimit`), not a plan limit table; it is named here so it is not mistaken for one.
- `packages/core/src/permissions/index.ts` is the capability model; entitlements sit beside it and are checked through it rather than in place of it.
- Settings are read through the existing settings table, which is where a cached plan state would live for offline reads.
- `../research/gap9-plan-limits-admin-export.md` and `../research/gap9c-limits-admin-export.md` are docs only; nothing in them was tested, no vendor limit or price is adopted here.

### ENT-001 One typed limit table, read by the app and the server

- **Parent / sub-features:** root of 15.2. Children ENT-002 (resolution), ENT-003 (enforcement). Related PLN-002, PLN-003.
- **What it does:** Every limit is a named, typed value in one table in core, with the plan it applies to and the unit it is measured in, and both the UI and the server read that table.
- **Rules and edge cases:**
  - 1. A limit is `{ key, unit, free, paid, hard }`, where `hard` says whether exceeding it blocks the action or only warns.
  - 2. The unit is one of `count`, `bytes`, `seconds`, `requests` or `seats`, and a limit whose unit is unclear is not added to the table.
  - 3. The table is the only source: a screen that shows a limit reads it, and a test fails when a number in the UI is not in the table (PLN-002).
  - 4. A limit key is stable and is never renamed; a retired key stays with a note so old audit entries still resolve.
  - 5. The server enforces the limit; the UI only displays it, so a modified client cannot raise a limit.
  - 6. A limit that applies only to a hosted service is marked hosted, and a local-only feature can never carry one (PLN-001).
  - 7. `Infinity` is written as a named sentinel, not a magic number, so a JSON round trip does not turn it into null.
  - 8. Every limit states what happens at it: blocked write, read-only, or throttle, and the wording matches the error the server returns.
  - 9. The table carries a version, so a change is visible in a diff and in the audit log.
  - 10. No number in the table is copied from a competitor's published page; each is `proposal` until measured.
- **Data:** `packages/core/src/plans/limits.ts` (a code table, not a database table), with a `limit_changes` audit row when a value changes (`new`).
- **API and events:** `GET /api/plans/limits` (`new`). Events `plan.limits.changed` (audit).
- **UI:** the usage screen and every place a limit is mentioned.
- **Repo placement:** core `packages/core/src/plans/limits.ts` (`new`), UI reader (`new`), tests (`new`).
- **Dependencies:** PLN-002, PLN-003, ENT-003.
- **Acceptance:**
  - [ ] A UI limit not in the table fails the test.
  - [ ] A retired key still resolves in old audit rows.
  - [ ] The sentinel survives a JSON round trip.
  - [ ] A local-only feature has no limit key.
  - [ ] A changed value writes an audit row.
- **Test plan:** a table-versus-UI parity test; a sentinel serialization test; an audit test; a hosted-only test.
- **Sources:** our design; PLN-002 states the requirement and this entry names the shape. No vendor number adopted.
- **Baseline:** `[ ]` no limit table exists; there is no plan concept in the schema at all.
- **Arabic and RTL:** Limit names and units are translated; the numbers use the reader's locale digits where the platform does, and the storage form stays ASCII.

### ENT-002 The plan resolves to an entitlement set, and the set is what is checked

- **Parent / sub-features:** ENT-001. Children ENT-002.1 (resolution order), ENT-002.2 (cached state), ENT-002.3 (unknown state).
- **What it does:** A request is allowed by an entitlement set resolved from the workspace's current plan, plus any grant, minus any restriction, and every check reads that set rather than the plan name.
- **Rules and edge cases:**
  - 1. Resolution order is: default free set, then the plan's set, then an explicit grant (a trial, a support credit, a beta flag), then an explicit restriction, which always wins.
  - 2. A check reads the resolved set, so no code branches on a plan name; a test fails on a plan-name comparison outside the resolver.
  - 3. The resolved set is cached per workspace for a short window and invalidated on a plan change event, so a downgrade takes effect within that window and the UI says how long.
  - 4. When the plan cannot be resolved (billing system unreachable), the workspace keeps the last known set for a stated grace period, then falls back to free rather than to paid.
  - 5. Falling back never deletes data and never blocks reading (PLN-001).
  - 6. A grant has a reason, an author and an expiry, and it is listed where an admin can see it.
  - 7. A restriction is recorded with its reason so a support conversation can explain it.
  - 8. An unknown plan id resolves to free with a logged warning, not to the most permissive set.
  - 9. The set is a plain object of booleans and numbers, so it can be logged without leaking billing details.
  - 10. Changing the resolver is a reviewed change, because every check in the product passes through it.
- **Data:** `workspace_entitlements(workspace_id, plan_id, grants JSON, restrictions JSON, resolved_at, source)` (`new`), migration number placeholder.
- **API and events:** `GET /api/plans/current` (`new`). Events `plan.changed`, `plan.grant.added`, `plan.restriction.added`.
- **UI:** a plan panel showing the plan, active grants with expiry, and restrictions with reasons.
- **Repo placement:** core `packages/core/src/plans/resolve.ts` (`new`), repo `packages/db/src/repos/entitlements.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-001, PLN-004, PRM-003.
- **Acceptance:**
  - [ ] No plan-name comparison exists outside the resolver.
  - [ ] A restriction wins over a grant.
  - [ ] An unreachable billing system falls back to free after the grace period, never to paid.
  - [ ] An unknown plan id resolves to free and logs.
  - [ ] A downgrade takes effect within the stated window.
- **Test plan:** a resolution-order test; a plan-name grep test; an outage simulation; an unknown-id test; an invalidation test.
- **Sources:** our design; PLN-004 states the downgrade requirement.
- **Baseline:** `[ ]` no plan or entitlement resolution exists.
- **Arabic and RTL:** The plan panel mirrors; plan names are product names and are not translated.

### ENT-003 Every hosted limit is enforced on the server, and the refusal says what to do

- **Parent / sub-features:** ENT-001. Children ENT-003.1 (check point), ENT-003.2 (message), ENT-003.3 (no partial writes).
- **What it does:** A write that would pass a hosted limit is refused before it changes anything, with a message that names the limit, the current usage and the action that resolves it.
- **Rules and edge cases:**
  - 1. The check runs before the write, in the handler, using the same limit table the UI reads.
  - 2. A refusal changes nothing: no partial row, no orphan attachment, no half-written file.
  - 3. The message names the limit, the usage and the way forward (upgrade, delete, wait for the reset), and never only says "limit reached".
  - 4. A batch write is refused whole, not item by item, when it would cross a hard limit; the refusal states how many items fit.
  - 5. A soft limit warns once per session and records the warning, so it is not repeated on every save.
  - 6. A read is never refused by a hosted limit, only a write, because reading your own data is not a hosted service (PLN-001).
  - 7. Enforcement is idempotent: a retried request that was refused stays refused with the same code, so a client can act on it.
  - 8. The refusal carries the same error shape as every other API failure (PAPI-005) with a limit-specific code.
  - 9. The check is skipped for a local-only path, and a test proves a local write succeeds with every hosted limit exceeded.
  - 10. A limit check that itself fails (the usage store is unreachable) allows the write and logs, because a metering outage must not stop the product; the log is the signal to fix it.
- **Data:** reads `workspace_entitlements` and the usage meters (USE-001).
- **API and events:** all hosted write routes. Events `plan.limit.refused` (audit only, sampled).
- **UI:** the refusal banner with the usage and the action.
- **Repo placement:** core `packages/core/src/plans/enforce.ts` (`new`), handler middleware (`new`), tests (`new`).
- **Dependencies:** ENT-001, ENT-002, USE-001, PAPI-005.
- **Acceptance:**
  - [ ] A refused write leaves no partial state.
  - [ ] The message names the limit, the usage and the action.
  - [ ] A batch is refused whole with a stated fit count.
  - [ ] A read is never refused.
  - [ ] A local write succeeds with every hosted limit exceeded.
  - [ ] A metering outage allows the write and logs.
- **Test plan:** a partial-write test; a message content test; a batch test; a local-path test; a store-outage test.
- **Sources:** our design; PLN-003 and PLN-007 state the behavior at a limit.
- **Baseline:** `[ ]` no enforcement exists.
- **Arabic and RTL:** The refusal message is translated and keeps the limit's number in the reader's digits; no direction-specific layout.

### ENT-004 A seat is a member with a stated role, and guests are not seats

- **Parent / sub-features:** ENT-002. Children ENT-004.1 (who counts), ENT-004.2 (role change), ENT-004.3 (removal).
- **What it does:** The rule for who counts as a billable seat is written once and tested, covering roles, guests and a role change in the middle of a period.
- **Rules and edge cases:**
  - 1. The counting rule is a function, not a query scattered through the code, so the same answer appears on the usage screen, in the refusal and in the invoice (PLN-020).
  - 2. Which roles count is stated in one table next to the roles (PRM-003); a viewer who can only read does not silently become billable.
  - 3. A guest with access to a single page does not count (PRM-005).
  - 4. A pending invite does not count until accepted, and the invite screen says so.
  - 5. A role change mid-period is recorded with the date, and the billing period is prorated by the billing system, not by the spec (BIL-002).
  - 6. A removed member stops counting at removal, and their private pages follow ADM-002.
  - 7. A suspended member still counts, because the seat is reserved; the usage screen says so.
  - 8. The count is a single number with a per-member breakdown behind it, and the two always agree.
  - 9. A count that disagrees with the billing system's count is surfaced as a mismatch with both numbers, not silently reconciled.
  - 10. The rule is a table test over every role and guest state, so a new role cannot ship without a row.
- **Data:** reads members and roles; `seat_count_snapshots(workspace_id, count, breakdown JSON, taken_at)` (`new`).
- **API and events:** `GET /api/plans/seats` (`new`). Events `plan.seats.changed`.
- **UI:** the members screen showing which members count and which do not, with the reason.
- **Repo placement:** core `packages/core/src/plans/seats.ts` (`new`), tests (`new`).
- **Dependencies:** PLN-020, PRM-003, PRM-005, ADM-001.
- **Acceptance:**
  - [ ] A viewer does not become billable.
  - [ ] A guest does not count.
  - [ ] A pending invite does not count until accepted.
  - [ ] The count and the breakdown agree.
  - [ ] A new role without a table row fails the test.
  - [ ] A mismatch with billing is shown, not hidden.
- **Test plan:** a role-and-guest table test; an invite test; a role-change test; a mismatch display test.
- **Sources:** our design; PLN-020 states the requirement and this entry makes it a function.
- **Baseline:** `[ ]` no seat counting exists.
- **Arabic and RTL:** Role names are translated; the count is a number and reads in the reader's digits.

### ENT-005 A trial ends without taking anything away

- **Parent / sub-features:** ENT-002. Children ENT-005.1 (start), ENT-005.2 (end), ENT-005.3 (repeat).
- **What it does:** A trial grants the paid entitlement set for a stated period, and when it ends the workspace returns to free with its data intact and hosted extras read-only.
- **Rules and edge cases:**
  - 1. A trial is a grant with an expiry (ENT-002 rule 6), not a separate plan, so the resolver needs no special case.
  - 2. The end date is shown from the first day of the trial, not only at the end.
  - 3. Ending a trial never deletes data and never blocks reading; hosted publishing and hosted AI stop, and the UI says which stopped.
  - 4. A second trial for the same workspace is refused by default and can be granted by support with a reason, recorded as a grant.
  - 5. A trial started from a modified client is refused on the server; the start is a server decision with an audit row.
  - 6. The remaining days are shown in the app on each launch during the last week, once per day, not as a modal on every screen.
  - 7. Ending a trial while a hosted export is running lets the export finish, because stopping it would lose the user's data.
  - 8. A trial does not change seat counting (ENT-004); a member over the free seat limit becomes read-only on hosted features, not locked out of the workspace.
  - 9. The trial length is `proposal` and lives in the limit table, not in code.
  - 10. The end-of-trial state is tested by moving a fixed clock past the expiry, not by waiting.
- **Data:** the grant row in `workspace_entitlements` (`new`).
- **API and events:** `POST /api/plans/trial` (`new`). Events `plan.trial.started`, `plan.trial.ended`.
- **UI:** a trial banner with the end date and what stops.
- **Repo placement:** core `packages/core/src/plans/trial.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-002, ENT-001 (trial length lives in the limit table), ENT-004.
- **Acceptance:**
  - [ ] The end date is visible from day one.
  - [ ] After expiry, reading still works and hosted writes are refused with the stated message.
  - [ ] A second trial is refused by default.
  - [ ] A running export finishes.
  - [ ] The expiry test uses a fixed clock.
- **Test plan:** a clock-advance test; a repeat-trial test; an export-continuation test; a banner frequency test.
- **Sources:** our design; PLN-004 states the lapse behavior.
- **Baseline:** `[ ]` no trial exists.
- **Arabic and RTL:** The banner mirrors; the date uses the reader's locale format.

### ENT-006 Plan state is visible offline and never blocks local work

- **Parent / sub-features:** ENT-002. Children ENT-006.1 (cached state), ENT-006.2 (staleness), ENT-006.3 (no lockout).
- **What it does:** The app caches the resolved entitlement set locally so it can show the right state offline, and an expired or missing cache never blocks a local feature.
- **Rules and edge cases:**
  - 1. The cached set lives in the existing settings store with the time it was resolved.
  - 2. A hosted action taken offline is queued or refused with a message that says it needs a connection, and never pretends to have succeeded.
  - 3. Local features do not read the cache at all, because they have no entitlement (PLN-001).
  - 4. When the cache is older than its window, the app shows hosted state as unknown rather than as free, so a paid user is not told they lost features while offline.
  - 5. A queued hosted action that is refused when the connection returns tells the user then, with the reason, and does not lose the draft.
  - 6. A plan change received while offline is applied on the next successful resolve, and the UI states when it last synced.
  - 7. A signed-out or newly installed client has no cache and treats hosted features as unavailable until the first resolve, which the UI says.
  - 8. The cache never contains a payment method or an invoice line, only the resolved set and its timestamp.
  - 9. Clearing local data clears the cache and does not affect the plan on the server.
  - 10. A test runs the app with the cache removed and with a stale cache, and asserts local features work in both.
- **Data:** settings row holding `{ entitlements, resolvedAt }` (`[~]` existing settings table).
- **API and events:** none; reads the resolve result.
- **UI:** a sync line on the plan panel with the last resolve time.
- **Repo placement:** core `packages/core/src/plans/cache.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-002, SET-001.
- **Acceptance:**
  - [ ] Local features work with no cache.
  - [ ] A stale cache shows hosted state as unknown, not free.
  - [ ] A queued hosted action that is refused keeps the draft and explains.
  - [ ] The cache holds no payment data.
  - [ ] The plan panel shows the last resolve time.
- **Test plan:** a no-cache run; a stale-cache run; a queue-refusal test; a cache-content test.
- **Sources:** our design; the settings store is the existing place for this.
- **Baseline:** `[ ]` no cached plan state exists.
- **Arabic and RTL:** The sync line is translated; the timestamp uses the reader's locale.
