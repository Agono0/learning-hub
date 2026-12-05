# 11.27 Cached permission decisions and how stale they may be

**Status:** reachable - `packages/core/src/permissions/cache.ts` exists and the import graph reaches it; `packages/core/tests/permissions-cache.test.ts` imports it; not driven in a browser.

Every screen and every request needs a permission answer, and asking the database each time is too slow. These entries cover what may be cached, for how long, and what happens when a cached answer is older than the change it should reflect.

### PRM-310 The cache key is the full question

- **Parent / sub-features:** children PRM-311 (invalidation), PRM-318 (key hygiene)
- **What it does:** A cached decision is stored under a key that contains every input that could change the answer, so two different questions can never share an entry.
- **Rules and edge cases:**
  - 1. The key is the tuple of actor id, workspace id, resource type, resource id and permission id, joined in a fixed order and hashed.
  - 2. A decision about a collection (`workspace.read_items`) is keyed separately from a decision about one item, because the answer differs when the item is restricted.
  - 3. Guest and anonymous actors use the same key shape with a null actor id and a separate namespace, so a guest entry never serves a member.
  - 4. The key includes the policy version of the workspace, so a policy edit that bumps the version misses the whole old set instead of needing a walk.
  - 5. A key built from a partial tuple is a bug and the resolver refuses it rather than filling the gap with a default.
  - 6. A test asserts that a member decision and a guest decision for the same resource id land under different keys.
- **Data:** In-process map plus an optional shared store: `key`, `decision`, `basis`, `computed_at`, `expires_at`, `policy_version`.
- **API and events:** none public; the resolver is internal.
- **UI:** none.
- **Repo placement:** `packages/core/src/permissions/cache.ts` (new), tests `packages/core/tests/permissions-cache.test.ts` (new).
- **Dependencies:** PRM-009, PRM-102, PRM-104, PRM-302.
- **Acceptance:**
  - [ ] The key is the documented tuple.
  - [ ] Collection and item decisions are keyed apart.
  - [ ] Guests have their own namespace.
  - [ ] The policy version is part of the key.
  - [ ] A partial tuple is refused.
  - [ ] The member and guest key test exists.
- **Test plan:** unit test for key building and refusal, handler test that a guest request never reads a member entry.
- **Sources:** our design; `packages/core/src/permissions/index.ts` (verified, PERMISSION_IDS and statuses).
- **Baseline:** `[ ]` no cache module exists; `packages/core/src/permissions/` holds only `index.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-311 What invalidates a cached decision

- **Parent / sub-features:** parent PRM-310; children PRM-314 (fan-out), PRM-319 (metrics)
- **What it does:** A write that could change an answer removes the entries it could affect, in the same transaction that makes the change.
- **Rules and edge cases:**
  - 1. The invalidation runs inside the same database transaction as the write, so a reader never sees the new row with the old decision.
  - 2. Triggers and their scope: a role change clears every entry for the actor in that workspace; a resource share change clears entries for that resource; a policy edit bumps the workspace policy version, which retires the whole set at once.
  - 3. Removing a member clears that actor's entries and the entries of anyone whose answer depended on the member's group membership.
  - 4. A failed invalidation rolls back the write, because serving a wrong answer is worse than failing the edit.
  - 5. Deleting a resource clears its entries and any collection entry that could have counted it.
  - 6. A test asserts that a role downgrade followed immediately by a read returns the narrower answer.
- **Data:** `permission_invalidation` (new): `id`, `workspace_id`, `scope`, `scope_id`, `created_at`, `applied_at`.
- **API and events:** audit `permission.cache_invalidated` with scope and count, no per-key detail.
- **UI:** none.
- **Repo placement:** `packages/core/src/permissions/cache.ts` (new), `packages/db/src/repos/permission-cache.ts` (new).
- **Dependencies:** PRM-310, PRM-009, PRM-104.
- **Acceptance:**
  - [ ] Invalidation shares the write transaction.
  - [ ] Five triggers are implemented with their scope.
  - [ ] Group membership is covered.
  - [ ] A failed invalidation rolls back.
  - [ ] Resource delete clears collection entries.
  - [ ] The downgrade test exists.
- **Test plan:** unit tests per trigger, handler test for the downgrade sequence, a manual script editing a role and reloading.
- **Sources:** our design.
- **Baseline:** `[ ]` no invalidation path exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-312 The hard ceiling on a cached answer

- **Parent / sub-features:** parent PRM-310; children PRM-313 (writes)
- **What it does:** A cached decision expires on its own even when nothing invalidated it, so a missed invalidation cannot keep an old answer alive indefinitely.
- **Rules and edge cases:**
  - 1. The ceiling is 60 seconds for an allow and 60 seconds for a deny, stated as a proposal; it is a config value, not a literal in the resolver.
  - 2. The ceiling applies per entry from `computed_at`, not from last use, so a hot entry is recomputed as often as a cold one.
  - 3. Recompute is synchronous for a request that is about to mutate and asynchronous for a read that can show the old answer with a stale marker.
  - 4. A workspace may lower the ceiling in settings, not raise it above 60 seconds.
  - 5. A decision computed from a policy version that no longer matches is discarded on read, before the ceiling is considered.
  - 6. A test asserts that an entry past its ceiling is never returned, even with no invalidation event.
- **Data:** `expires_at` on the entry, `settings.permission_cache_seconds` (proposal, default 60, range 5 to 60).
- **API and events:** none public.
- **UI:** The setting appears in workspace settings under advanced, with the range.
- **Repo placement:** `packages/core/src/permissions/cache.ts` (new), settings in `packages/db/src/schema.ts` (verified, settings table family).
- **Dependencies:** PRM-310, PRM-311.
- **Acceptance:**
  - [ ] The ceiling is 60 seconds by proposal.
  - [ ] It counts from compute time.
  - [ ] Recompute differs for reads and writes.
  - [ ] The setting cannot exceed the ceiling.
  - [ ] A stale policy version discards the entry.
  - [ ] The ceiling test exists.
- **Test plan:** unit test with a fake clock, settings test for the range, manual script with a lowered ceiling.
- **Sources:** our design; the 3 day prompt throttle in `packages/core/src/permissions/index.ts` is a different timer and is not reused here (verified).
- **Baseline:** `[ ]` no TTL exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-313 A write never trusts a cached allow

- **Parent / sub-features:** parent PRM-312; children PRM-317 (basis)
- **What it does:** Any request that changes data resolves the permission again from stored state, ignoring the cache for the decision itself.
- **Rules and edge cases:**
  - 1. The mutation path calls the resolver with `fresh: true`, which reads the actor, the resource and the policy and writes the result back to the cache.
  - 2. The cost is bounded: one resolver read per mutation, and the mutation already holds a transaction.
  - 3. A read-only request may use a cached allow or deny, and a read that used an entry older than 15 seconds carries `stale: true` in the response envelope.
  - 4. Batch mutations resolve once per resource, not once per row, and the batch fails as a whole if any row is denied.
  - 5. Background workers use the fresh path too, because they act on data written by other sessions.
  - 6. A test asserts that a mutation denied by fresh state succeeds with the same inputs when the cached entry is the only difference removed.
- **Data:** none new; `stale` flag on the response envelope.
- **API and events:** response envelope field `stale`, documented per route.
- **UI:** A stale read shows a quiet refresh affordance rather than an error.
- **Repo placement:** `packages/core/src/permissions/index.ts` (verified), `apps/web/src/server/handlers/` mutation helpers (verified area).
- **Dependencies:** PRM-310, PRM-312.
- **Acceptance:**
  - [ ] Mutations resolve fresh.
  - [ ] One resolver read per mutation.
  - [ ] Reads may serve a cached answer with the stale flag.
  - [ ] Batches resolve once per resource.
  - [ ] Workers use the fresh path.
  - [ ] The fresh-versus-cached test exists.
- **Test plan:** handler tests for read and write paths, a batch test, a worker test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` resolves decisions but has no cache to bypass (verified).
- **Arabic and RTL:** The stale affordance label is Arabic and right-aligned like other inline controls.

### PRM-314 Telling other sessions the answer changed

- **Parent / sub-features:** parent PRM-311; children PRM-315 (offline)
- **What it does:** When a decision changes, the sessions and devices of the affected person are told, so an open screen does not keep offering an action that will now fail.
- **Rules and edge cases:**
  - 1. The signal names the scope, not the decision: `role_changed`, `share_removed`, `policy_changed`, `membership_removed`.
  - 2. Delivery is best effort over the existing realtime channel; a device that is offline learns the change on its next request.
  - 3. A `membership_removed` signal signs the session out rather than refreshing it.
  - 4. The signal is sent after the transaction commits, never before, so a client cannot refetch and read the old row.
  - 5. Clients refetch the affected screen's permission set once, with a 500 ms coalescing window, so a bulk share edit does not cause a request storm.
  - 6. A test asserts that a removed member's open tab signs out within one signal.
- **Data:** `permission_signal` (new, ephemeral): `id`, `actor_id`, `scope`, `scope_id`, `created_at`; not retained after delivery.
- **API and events:** realtime event `permissions.changed`; audit `permission.signal_sent`.
- **UI:** Screens refetch permission state and disable actions that are gone.
- **Repo placement:** `packages/core/src/permissions/signals.ts` (new), `apps/web/src/platform/realtime.ts` (verified area).
- **Dependencies:** PRM-311, PRM-104.
- **Acceptance:**
  - [ ] Signals name the scope only.
  - [ ] Delivery is best effort.
  - [ ] Removal signs out.
  - [ ] Signals follow commit.
  - [ ] Coalescing is 500 ms.
  - [ ] The sign-out test exists.
- **Test plan:** handler test with a fake realtime bus, UI test for action disabling, manual script with two tabs.
- **Sources:** our design.
- **Baseline:** `[ ]` no permission signal exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-315 A device that has been offline

- **Parent / sub-features:** parent PRM-314; children PRM-313 (writes)
- **What it does:** An offline device may read what it already holds, and it may not act on a cached allow once it reconnects without a fresh answer.
- **Rules and edge cases:**
  - 1. Offline reads are limited to content the device already has, and the UI marks the state as offline rather than showing an empty list.
  - 2. A queued mutation made offline is held as a draft, not applied, and it resolves fresh when connectivity returns.
  - 3. If the fresh answer denies, the draft is kept with a `denied_on_reconnect` reason so the person can copy their words out.
  - 4. A device offline longer than 7 days must do a full permission refetch before it may mutate, stated as a proposal.
  - 5. An offline device never serves a permission answer to another device; there is no peer cache.
  - 6. A test asserts that a draft created offline is not applied when the reconnect answer is a deny.
- **Data:** draft rows carry `created_offline` and `denied_on_reconnect`; `devices.last_seen_at`.
- **API and events:** audit `draft.denied_on_reconnect`.
- **UI:** The offline banner and the draft list with the reason.
- **Repo placement:** `packages/core/src/permissions/offline.ts` (new), `apps/native/src-tauri/` (verified area).
- **Dependencies:** PRM-313, PRM-314.
- **Acceptance:**
  - [ ] Offline reads are limited and marked.
  - [ ] Offline mutations are drafts.
  - [ ] A denial keeps the words.
  - [ ] The 7 day rule exists.
  - [ ] No peer cache.
  - [ ] The draft denial test exists.
- **Test plan:** unit test for the draft state machine, manual script with airplane mode.
- **Sources:** our design.
- **Baseline:** `[ ]` no offline permission handling exists.
- **Arabic and RTL:** The banner is Arabic and right-aligned, and the reason line reads as a sentence, not a code.

### PRM-316 Caching a deny

- **Parent / sub-features:** parent PRM-310; children PRM-312 (ceiling)
- **What it does:** A deny is cached for a short time so a blocked client cannot turn one denial into a load spike, and it is cleared the moment the person is granted access.
- **Rules and edge cases:**
  - 1. Deny entries use the same 60 second ceiling as allows and are never cached longer.
  - 2. A deny that comes from a policy rule with a review date is recomputed on the review date at the latest.
  - 3. A grant, a role change or a new share clears the deny entries for that actor and resource immediately.
  - 4. A repeated denied request within the ceiling returns the same denial reason, so the person does not see the reason change between two clicks.
  - 5. Denials for a nonexistent resource are not cached, because existence itself is information and can change.
  - 6. A test asserts that a grant made after a deny is honoured on the next request, not after the ceiling.
- **Data:** deny entries share the entry table with `decision = deny` and `reason`.
- **API and events:** audit `permission.denied` for the first denial in a window, not each repeat.
- **UI:** The denial message with its reason.
- **Repo placement:** `packages/core/src/permissions/cache.ts` (new).
- **Dependencies:** PRM-310, PRM-311, PRM-312.
- **Acceptance:**
  - [ ] Denies share the ceiling.
  - [ ] Review-date rules recompute.
  - [ ] Grants clear denies.
  - [ ] The reason is stable within the ceiling.
  - [ ] Missing resources are not cached.
  - [ ] The grant-after-deny test exists.
- **Test plan:** unit tests for each rule, handler test for reason stability.
- **Sources:** our design; `packages/core/src/permissions/index.ts` defines denial statuses (verified).
- **Baseline:** `[~]` statuses exist in `packages/core/src/permissions/index.ts`; caching of denials does not (verified).
- **Arabic and RTL:** Denial reasons are short Arabic sentences; any count inside them uses Western digits, matching the rest of the UI.

### PRM-317 A decision records what it was based on

- **Parent / sub-features:** parent PRM-313; children PRM-311 (invalidation)
- **What it does:** Each computed decision stores the inputs that produced it, so an audit reader can tell whether an action was allowed by a role, a share or an exception.
- **Rules and edge cases:**
  - 1. The basis records the winning source (`role`, `share`, `exception`, `ownership`) and the id of that source.
  - 2. The basis is written to the audit event for a mutation, so the log answers why without recomputing history.
  - 3. A cached allow never contributes a basis on its own; the basis travels with the entry and is only used when the entry is used.
  - 4. If two sources both allow, the recorded basis is the narrowest one, so a later revocation of the broad source does not look like it removed access.
  - 5. The audit event stores ids only, not names, so a rename does not rewrite history.
  - 6. A test asserts that a member with both a role and a share records the share as the basis.
- **Data:** `basis_source`, `basis_id` on entries; `audit_events.basis_source`, `audit_events.basis_id`.
- **API and events:** audit fields on every permissioned mutation.
- **UI:** The audit row shows the source kind with a link to it.
- **Repo placement:** `packages/core/src/permissions/index.ts` (verified), `packages/db/src/repos/audit.ts` (verified area).
- **Dependencies:** PRM-313, PRM-150.
- **Acceptance:**
  - [ ] Four basis kinds exist.
  - [ ] Mutations record the basis.
  - [ ] Cached entries carry their basis.
  - [ ] The narrowest source wins.
  - [ ] Ids only, no names.
  - [ ] The narrowest-basis test exists.
- **Test plan:** unit test for basis selection, handler test for the audit fields, UI test for the link.
- **Sources:** our design; `docs/product-spec/11-permissions-security/04-audit-log.md` for the event shape.
- **Baseline:** `[ ]` no basis is recorded today.
- **Arabic and RTL:** The basis label is an Arabic noun with the id in Western digits.

### PRM-318 Keys do not cross workspaces or accounts

- **Parent / sub-features:** parent PRM-310
- **What it does:** A cache entry belongs to one workspace and one account, and a bug in key building cannot serve one workspace's decision inside another.
- **Rules and edge cases:**
  - 1. Every lookup asserts that the workspace id in the key matches the workspace id on the request, and a mismatch is an error, not a miss.
  - 2. A person in two workspaces has separate entries per workspace, even for the same resource type and permission.
  - 3. The shared store is partitioned by workspace id at the storage layer, not only in the key string.
  - 4. Switching workspace in the UI drops the in-process map, so a screen cannot render the previous workspace's answer while loading.
  - 5. A test asserts that a resource id reused across two workspaces yields independent decisions.
  - 6. An impersonation or support session gets its own namespace and never writes to the impersonated person's entries.
- **Data:** partition column `workspace_id` on the shared store.
- **API and events:** audit `permission.cache_mismatch` at error level when an assertion fires.
- **UI:** Workspace switch clears cached permission state.
- **Repo placement:** `packages/core/src/permissions/cache.ts` (new), `apps/web/src/components/workspace-switcher.tsx` (verified area).
- **Dependencies:** PRM-310, PRM-314.
- **Acceptance:**
  - [ ] Mismatch is an error.
  - [ ] Entries are per workspace.
  - [ ] Storage is partitioned.
  - [ ] Switching clears state.
  - [ ] The reused-id test exists.
  - [ ] Support sessions have their own namespace.
- **Test plan:** unit test for the assertion, handler test for cross-workspace ids, UI test for the switch.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists to partition.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-319 Measuring how stale answers get

- **Parent / sub-features:** parent PRM-311; children PRM-312 (ceiling)
- **What it does:** The service reports cache hit rate, age of served entries and invalidation lag, so a stale answer is caught by a metric instead of by a person.
- **Rules and edge cases:**
  - 1. Metrics: hit rate by permission id, p95 age of a served entry, invalidation to first miss latency, and count of assertions fired.
  - 2. The staleness budget is p95 age under 20 seconds for allows and under 20 seconds for denies, stated as a proposal.
  - 3. An alert fires when p95 age passes 45 seconds for 10 minutes, because that means invalidation is not landing.
  - 4. Invalidation lag above 5 seconds is logged with the scope, so a slow trigger is identifiable.
  - 5. Metrics carry permission id and workspace tier, never actor id, so the dashboard cannot be used to watch a person.
  - 6. A test asserts the metric names and that no actor id label is emitted.
- **Data:** counters and histograms only; no per-actor series.
- **API and events:** internal metrics endpoint; no audit event.
- **UI:** The internal dashboard panel.
- **Repo placement:** `packages/core/src/permissions/cache.ts` (new), `apps/worker/src/` (verified area) for the alert check.
- **Dependencies:** PRM-311, PRM-312.
- **Acceptance:**
  - [ ] Four metrics exist.
  - [ ] The budget is stated as a proposal.
  - [ ] The alert threshold is 45 seconds for 10 minutes.
  - [ ] Lag above 5 seconds is logged.
  - [ ] No actor id labels.
  - [ ] The label test exists.
- **Test plan:** unit test for metric emission, a manual dashboard check.
- **Sources:** our design.
- **Baseline:** `[ ]` no permission metrics exist.
- **Arabic and RTL:** no direction-specific behavior.
