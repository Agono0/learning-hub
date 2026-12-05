# 11.40 Machine identities

**Status:** reachable - `packages/core/src/permissions/index.ts` exists and the import graph reaches it; `packages/core/tests/review.test.ts` imports it; not driven in a browser.

Scripts, integrations, and CI jobs act in a workspace without a person behind them. These entries treat them as their own kind of principal, with narrower powers and louder logging.

### PRM-440 A machine identity is its own principal

- **Parent / sub-features:** children PRM-441 (narrowing), PRM-442 (rotation), PRM-443 (audit), PRM-449 (review)
- **What it does:** A machine identity is a named non-human principal that holds a subset of one workspace's permissions and is owned by a named person.
- **Rules and edge cases:**
  - 1. Each machine identity has a name, an owner, a workspace, a permission subset, a creation time, and an optional end date.
  - 2. The owner must be a member of the workspace and is the only person who can change or revoke it, unless an owner of the workspace takes over.
  - 3. The permission subset can never include member management, role changes, billing, workspace deletion, or audit export.
  - 4. A machine identity has no profile, no notifications, no inbox, and no ability to be mentioned.
  - 5. It cannot be added to a group as a member and cannot hold a delegation.
  - 6. If the owner leaves the workspace, the identity is suspended until another owner adopts it.
  - 7. The limit is 20 machine identities per workspace, raised for enterprise on request.
- **Data:** `machine_identities` table with the fields above and a status of active, suspended, or revoked.
- **API and events:** create, update, revoke, and list; `machine_identity.changed` on each transition.
- **UI:** A machine identities page in the workspace settings, under integrations.
- **Repo placement:** `packages/core/src/permissions/machine-identity.ts` (new), `apps/web/src/app/workspace/[id]/settings/machines.tsx` (new).
- **Dependencies:** PRM-050, PRM-433, PRM-449.
- **Acceptance:**
  - [ ] All six fields are required.
  - [ ] The owner is a member at creation.
  - [ ] The four excluded permissions are refused.
  - [ ] No profile or notification surface exists for it.
  - [ ] It cannot join a group or hold a delegation.
  - [ ] An ownerless identity is suspended.
  - [ ] The limit is enforced.
- **Test plan:** handler tests for each excluded permission and for the ownerless case.
- **Sources:** our design.
- **Baseline:** `[ ]` no machine identity table exists; `packages/core/src/permissions/index.ts` defines permissions for human members only.
- **Arabic and RTL:** The page title uses "الهويات الآلية" and the owner name keeps its own direction inside the Arabic row.

### PRM-441 Narrowing what a machine identity can do

- **Parent / sub-features:** parent PRM-440
- **What it does:** A machine identity holds the smallest set of permissions that lets its job run, and every request is checked against that set on each call.
- **Rules and edge cases:**
  - 1. The permission picker offers only read and write permissions on items and folders, plus search, and nothing else.
  - 2. A machine identity can be limited to a folder subtree, and then it cannot read outside it even for search results.
  - 3. The check runs on every request; there is no cache for a machine identity beyond the single request.
  - 4. A permission the workspace turns off later, such as public links, is removed from every machine identity at once.
  - 5. A machine identity acting on an item records itself as the actor, never its owner.
  - 6. A request outside its subset is refused with a code and a message that names the identity's limit, and the refusal is logged.
  - 7. A machine identity cannot read the vault, private notes, or direct messages under any subset.
- **Data:** the permission subset and the folder scope on the identity row.
- **API and events:** the permission check path takes a principal kind of machine.
- **UI:** The picker with the excluded list greyed out with a reason.
- **Repo placement:** `packages/core/src/permissions/machine-identity.ts` (new).
- **Dependencies:** PRM-440, PRM-310.
- **Acceptance:**
  - [ ] Only item and folder permissions can be chosen.
  - [ ] A folder scope blocks search results outside it.
  - [ ] No cross request cache exists.
  - [ ] A workspace level off switch removes the permission everywhere.
  - [ ] The actor is the identity.
  - [ ] Refusals are logged.
  - [ ] The vault is unreachable.
- **Test plan:** handler tests per permission and per scope, a test that the actor field is the identity.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is one Arabic sentence naming the identity and the limit.

### PRM-442 Secrets, rotation, and the one shown moment

- **Parent / sub-features:** parent PRM-440
- **What it does:** A machine identity authenticates with a secret that is shown once, stored hashed, and rotated on a schedule.
- **Rules and edge cases:**
  - 1. The secret is shown once at creation and once at each rotation, and never again.
  - 2. Only a hash of the secret is stored, and the hash uses the same scheme as session tokens.
  - 3. A secret has a maximum life of 90 days, and the identity page shows days remaining.
  - 4. Two secrets can be active at once for a rotation window of 24 hours, so a job can switch without a gap.
  - 5. The old secret stops working at the end of the window or when the owner ends it, whichever comes first.
  - 6. A secret found in a public place is a revocation event: the owner revokes it in one action and the identity keeps working with its other secret if it has one.
  - 7. Secrets never appear in the audit log, in exports, or in support bundles.
- **Data:** hashed secret, created at, expires at, and a rotation window flag.
- **API and events:** create secret, rotate, revoke; `machine_identity.secret_rotated` without the secret value.
- **UI:** The one shown moment with a copy button and a warning that it cannot be shown again.
- **Repo placement:** `packages/core/src/permissions/machine-secret.ts` (new).
- **Dependencies:** PRM-440, PRM-350.
- **Acceptance:**
  - [ ] The secret is shown once.
  - [ ] Only a hash is stored.
  - [ ] The 90 day maximum is enforced.
  - [ ] Two secrets work for the 24 hour window.
  - [ ] The old secret stops at the window end.
  - [ ] Revocation is one action.
  - [ ] No secret appears in the log or a bundle.
- **Test plan:** handler tests for the window and the expiry, a scan test that the audit table never holds a secret.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning sentence is Arabic and the secret itself stays left to right in a copy field.

### PRM-443 Machine actions in the audit log

- **Parent / sub-features:** parent PRM-440
- **What it does:** A machine action is logged like a person's, with the identity as the actor and its owner as the responsible person.
- **Rules and edge cases:**
  - 1. The audit row names the identity and carries the owner id in the on-behalf field.
  - 2. The row carries the request id, the route, and the outcome.
  - 3. A machine identity's rows are filterable by identity and by owner.
  - 4. The volume rule applies: identical machine actions within one minute collapse into one row with a count, because a job can write thousands.
  - 5. A collapsed row keeps the first and last timestamps and the count.
  - 6. The owner sees a weekly summary of their identities' actions while any identity is active.
  - 7. A revoke event and every action in the 24 hours before it are kept for 400 days, longer than the normal retention, because a revocation often follows an incident.
- **Data:** identity id and owner id columns on the audit table.
- **API and events:** the audit read endpoints accept an identity filter.
- **UI:** The audit view with an identity column and the collapse indicator.
- **Repo placement:** `packages/core/src/permissions/audit.ts`, `packages/core/src/db/schema.ts`.
- **Dependencies:** PRM-433, PRM-440, PRM-100.
- **Acceptance:**
  - [ ] The identity is the actor and the owner is on behalf.
  - [ ] Request id, route, and outcome are recorded.
  - [ ] Both filters work.
  - [ ] Collapsing applies at one minute.
  - [ ] A collapsed row keeps first, last, and count.
  - [ ] The weekly summary exists.
  - [ ] The 400 day retention for revoke windows is enforced.
- **Test plan:** handler test for the collapse, a retention test with a clock.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no identity or owner columns.
- **Arabic and RTL:** The collapse indicator reads as a count in Arabic with the word for repetition.

### PRM-444 Rate limits for machine principals

- **Parent / sub-features:** parent PRM-440; children PRM-120
- **What it does:** A machine identity has its own rate limits, separate from any person's, so a runaway job cannot exhaust a workspace.
- **Rules and edge cases:**
  - 1. The default limit is 600 requests per minute per identity, with a burst of 100.
  - 2. The limit is per identity, not per workspace, so two jobs do not share one budget.
  - 3. A limit hit returns the retry after value and does not consume a person's budget.
  - 4. Three limit hits in an hour raise a notice to the owner that names the identity and the route.
  - 5. A sustained hit for a day suspends the identity and tells the owner how to raise the limit.
  - 6. An enterprise workspace can raise the limit up to 6,000 per minute, recorded as a setting change.
  - 7. The limit response is the standard throttle shape, and it never reveals another identity's usage.
- **Data:** a per identity counter in the limiter store, with a one minute window.
- **API and events:** a `429` with retry after and a machine readable code.
- **UI:** The identity page shows current usage and the limit.
- **Repo placement:** `packages/core/src/permissions/machine-limit.ts` (new).
- **Dependencies:** PRM-440, PRM-120.
- **Acceptance:**
  - [ ] The default limit and burst are stated.
  - [ ] The budget is per identity.
  - [ ] A person's budget is untouched.
  - [ ] The three hit notice exists.
  - [ ] The day long suspension exists.
  - [ ] The enterprise ceiling is 6,000.
  - [ ] No cross identity usage is revealed.
- **Test plan:** limiter tests with a fake clock for each threshold.
- **Sources:** our design.
- **Baseline:** `[ ]` no per identity limiter exists.
- **Arabic and RTL:** The usage line uses Arabic digits with the unit spelled out.

### PRM-445 Machine identities and shared links

- **Parent / sub-features:** parent PRM-441; children PRM-290
- **What it does:** A machine identity can use a shared link that already exists but cannot create or widen one.
- **Rules and edge cases:**
  - 1. Creating a share link requires a person, and the create endpoint refuses a machine principal.
  - 2. A machine identity can read through an existing link only when the link is unexpired, unrevoked, and inside its folder scope.
  - 3. It cannot change a link's visibility, expiry, or password.
  - 4. It cannot invite anyone to a workspace or an item.
  - 5. Reading through a link as a machine records the identity as the actor and the link id on the row.
  - 6. A link revoked after a machine read does not undo the read, and the row stays.
  - 7. A machine read through a link is counted against the link's own limits, not the identity's, so a link with a view cap still applies.
- **Data:** none new; the audit row carries the link id.
- **API and events:** the share create and update endpoints refuse a machine principal.
- **UI:** The link panel is read only when viewed by a machine session, which only the identity page shows.
- **Repo placement:** `packages/core/src/permissions/machine-identity.ts` (new).
- **Dependencies:** PRM-290, PRM-440.
- **Acceptance:**
  - [ ] Creation is refused for a machine.
  - [ ] Reads work only through a live link inside scope.
  - [ ] No change to visibility, expiry, or password.
  - [ ] No invites.
  - [ ] The link id is on the row.
  - [ ] The link's own view cap applies.
- **Test plan:** handler tests for each refusal and for the cap.
- **Sources:** our design.
- **Baseline:** `[~]` share links exist per `packages/core/src/share/index.ts` with the `lh-share/v1` envelope; no principal kind check.
- **Arabic and RTL:** The refusal names the action in Arabic.

### PRM-446 When a machine identity is compromised

- **Parent / sub-features:** parent PRM-442
- **What it does:** A leaked machine secret is handled with one action, a stated blast radius, and a record of what the identity did while it was loose.
- **Rules and edge cases:**
  - 1. Revoking an identity ends every secret at once and stops every request within the limiter window, which is at most one minute.
  - 2. The revoke page shows what the identity could reach, so the owner sees the blast radius before confirming.
  - 3. After revoking, the owner gets a list of items the identity wrote in the previous 24 hours, with links.
  - 4. Content the identity created stays, and the owner can restore previous versions from item history.
  - 5. The workspace owner gets a notice when a machine identity is revoked, because a revocation can mean an incident.
  - 6. A revoked identity can be recreated with the same name, and the new one starts with no permissions until set.
  - 7. The revoke event is immutable and appears in the audit export.
- **Data:** a revoke reason and a blast radius snapshot stored with the revoke event.
- **API and events:** `machine_identity.changed` with a revoked status; a notice to the workspace owner.
- **UI:** The revoke confirmation with the reach summary and the 24 hour write list.
- **Repo placement:** `packages/core/src/permissions/machine-identity.ts` (new).
- **Dependencies:** PRM-442, PRM-443, PRM-444.
- **Acceptance:**
  - [ ] Revoke ends all secrets at once.
  - [ ] Requests stop within one minute.
  - [ ] The reach summary shows before confirmation.
  - [ ] The 24 hour write list is produced.
  - [ ] Previous versions are restorable.
  - [ ] The workspace owner is notified.
  - [ ] The revoke event is immutable.
- **Test plan:** handler test for the revoke, a fixture test for the write list.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation names the identity and the count of reachable items in Arabic.

### PRM-447 Machines in a personal workspace

- **Parent / sub-features:** parent PRM-440
- **What it does:** A personal workspace allows machine identities but keeps them inside the same limits as a team workspace, with no shortcut for the owner.
- **Rules and edge cases:**
  - 1. A personal workspace can hold up to three machine identities.
  - 2. The owner is the only person who can create one, and there is no second owner to adopt an orphan.
  - 3. If the account is deleted, every machine identity in it is revoked at deletion, with a 30 day grace for a restore.
  - 4. A machine identity in a personal workspace can never be given access to another workspace's items.
  - 5. The permission subset is the same list, with the same four exclusions.
  - 6. The audit view for a personal workspace shows machine rows in the same list, marked.
  - 7. A restore within the grace period brings back the identities in a suspended state, and the owner re-enables them one by one.
- **Data:** the workspace type on the identity row, used for the limits.
- **API and events:** the create endpoint applies the personal limit of three.
- **UI:** The machine page in a personal workspace shows the lower limit.
- **Repo placement:** `packages/core/src/permissions/machine-identity.ts` (new).
- **Dependencies:** PRM-440, PRM-130.
- **Acceptance:**
  - [ ] The personal limit is three.
  - [ ] Only the owner creates one.
  - [ ] Deletion revokes all of them.
  - [ ] No cross workspace access.
  - [ ] The same four exclusions apply.
  - [ ] The audit list marks machine rows.
  - [ ] A restore brings them back suspended.
- **Test plan:** handler tests for the limit and the deletion path.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limit notice is one Arabic sentence.

### PRM-448 Machine identities and the API surface

- **Parent / sub-features:** parent PRM-441; children PRM-125
- **What it does:** The API accepts a machine secret only on the routes its subset covers, and says so in its own documentation.
- **Rules and edge cases:**
  - 1. A request with a machine secret on a route outside its subset gets the same refusal shape as a person's denial, with the machine code.
  - 2. The API reference marks every route with whether a machine principal may call it.
  - 3. A route added later defaults to person only until someone marks it, so a new route cannot silently open to machines.
  - 4. The OpenAPI document carries the principal kinds per route, so a client generator sees the limit.
  - 5. A machine secret in a query string is refused, and the refusal says to use the header, because a query string lands in logs.
  - 6. Webhook deliveries never carry a machine secret, only the workspace signing key.
  - 7. A machine call that would page through more than 10,000 rows is refused and told to use the export route, which a machine cannot call.
- **Data:** a principal kinds list per route in the route registry.
- **API and events:** the refusal codes and the OpenAPI extension field.
- **UI:** none.
- **Repo placement:** `apps/api/src/routes/registry.ts` (new), `packages/core/src/permissions/machine-identity.ts` (new).
- **Dependencies:** PRM-125, PRM-440.
- **Acceptance:**
  - [ ] The refusal shape matches a person's denial.
  - [ ] Every route is marked in the reference.
  - [ ] A new route defaults to person only.
  - [ ] The OpenAPI field exists.
  - [ ] Query string secrets are refused.
  - [ ] Webhooks never carry a machine secret.
  - [ ] The 10,000 row ceiling is enforced.
- **Test plan:** a route registry test that every route has a mark, an OpenAPI snapshot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no route registry with principal kinds exists.
- **Arabic and RTL:** Developer facing, English only, and the rule is noted so the reference is not translated.

### PRM-449 Reviewing machine identities

- **Parent / sub-features:** parent PRM-440
- **What it does:** Every machine identity appears in the access review with its owner, its permissions, and its last use.
- **Rules and edge cases:**
  - 1. The review row shows the name, the owner, the permissions, the folder scope, the last used time, and the secret's expiry.
  - 2. An identity unused for 60 days is marked and proposed for revocation, not revoked automatically.
  - 3. An identity whose owner has left is marked as orphaned and blocked from use until adopted.
  - 4. An identity with more permissions than its last 30 days of use needed is marked as over-wide, with the unused permissions named.
  - 5. The reviewer's decision is kept with a reason, and the next review shows the previous decision.
  - 6. The export includes machine rows in the same file with a kind column.
  - 7. A review that includes machine identities cannot be closed while one is orphaned and undecided.
- **Data:** derived from the audit table and the identity rows, no new storage.
- **API and events:** the review list endpoint includes machine rows.
- **UI:** The review table with the kind column and the three marks.
- **Repo placement:** `apps/web/src/app/workspace/[id]/security/review.tsx` (new).
- **Dependencies:** PRM-220, PRM-443, PRM-440.
- **Acceptance:**
  - [ ] All six columns are shown.
  - [ ] The 60 day unused mark exists and does not auto revoke.
  - [ ] The orphaned mark blocks use.
  - [ ] The over-wide mark names unused permissions.
  - [ ] Previous decisions are shown.
  - [ ] The export carries the kind column.
  - [ ] Closure is blocked while an orphan is undecided.
- **Test plan:** fixture tests for each mark, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` the review feature does not exist; `packages/core/src/review.ts` is the study-session module and is unrelated.
- **Arabic and RTL:** Column headers are Arabic and identity names keep their own direction.
