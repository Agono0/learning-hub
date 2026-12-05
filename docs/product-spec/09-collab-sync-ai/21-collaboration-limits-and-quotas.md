# 09.21 Collaboration limits and quotas

**Status:** reachable - `apps/web/src/server/handlers/notifications/log/route.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-bounded-body.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/core/src/share-channels/bounded-body.ts` (`MAX_ITEM_CONTENT_BYTES = 1 MiB`, `MAX_VERSIONS_PER_MANIFEST = 200`, `MAX_ITEMS_PER_VERSION = 10_000`, `MAX_CONTENT_DEPTH = 32`, `MAX_CONTENT_NODES = 100_000`), `packages/core/src/share-channels/engine.ts` (per-version `checksum`, cumulative size cap across versions), `apps/worker/src/validation.ts` (`ROOM_MAX_PARTICIPANTS = 50`, `WS_MAX_MESSAGE_CHARS = 4096`), `apps/worker/src/study-room.ts` (`MAX_REMEMBERED_JTIS = 1000`), `apps/web/src/server/handlers/notifications/log/route.ts` (`queryLimit(url.searchParams, 50, 200)`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Limits exist today as constants inside modules. A learner meets them as a failed publish, a rejected join or a silently shorter list, with no single place that says what the limit is. These entries make every collaboration limit one declared value, state what happens at the boundary, and put the number in front of the learner before it costs them work.

### COL-240 One declared list of collaboration limits

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-240.1 to COL-240.4
- **What it does:** Gives every collaboration limit a name, a value, a unit and a scope in one module, so the API, the UI and the error messages read the same number.
- **Rules and edge cases:**
  1. Each limit is declared once with a key, a value, a unit (count, bytes, seconds, characters) and a scope (per item, per version, per manifest, per room, per workspace, per member).
  2. Limits already in code keep their current values: 1 MiB per item content, 200 versions per manifest, 10,000 items per version, depth 32, 100,000 nodes, 50 room participants, 4,096 message characters, 1,000 remembered join tokens, 50 to 200 rows per page.
  3. A module that needs a limit imports it; it does not restate the number, so a change moves every reader at once.
  4. A limit has a human label and a short reason sentence, both translatable, used in errors and in the limits screen (COL-243).
  5. A limit value is served to clients through one read endpoint, so an older client shows the server's number rather than its build-time copy.
  6. The served list carries a version string; a client that sees a newer version refreshes its labels on the next screen open.
  7. A limit of zero or a negative value fails at startup, not at the first request.
  8. A test asserts every declared limit appears in the served list and that no handler hardcodes one of the declared numbers.
- **Data:** `collaboration_limits` declared in code (key, value, unit, scope, label, reason); no table.
- **API and events:** `GET /api/collab/limits` returns the list with a version string; event `limits.changed` on deploy.
- **UI:** consumed by every screen that shows a count or a size; no screen of its own.
- **Repo placement:** `packages/core/src/collab-limits/index.ts` (new), re-exported from `packages/core/package.json`; handler `apps/web/src/server/handlers/collab/limits/route.ts` (new); tests `packages/core/tests/collab-limits.test.ts` (new).
- **Dependencies:** HIS-122 (pending versions and applying a chain), COL-082 (capacity and a full room), COL-111 (upload limits and validation), COL-195 (scale), HIS-060 (bounded list queries).
- **Acceptance:**
  - [ ] Every limit in the list matches the constant the enforcing module uses.
  - [ ] The served list carries a version string.
  - [ ] A zero or negative value fails at startup.
  - [ ] A handler that hardcodes a declared number fails the test.
- **Test plan:** unit test over the declared list; a source-scan test that each declared number appears in exactly one place; a handler test for the served shape.
- **Sources:** none external.
- **Baseline:** [~] The numbers exist as separate constants in `bounded-body.ts`, `validation.ts` and `study-room.ts`; no shared declaration and no served list.
- **Arabic and RTL:** Labels and reason sentences are Arabic-ready strings; numbers stay Western digits, and a byte or character unit follows the number in both directions.

### COL-241 What happens at each limit

- **Parent / sub-features:** parent COL-240, children COL-241.1 to COL-241.4
- **What it does:** Fixes one behavior per limit: reject, trim with a warning, drop the oldest, or queue, so no limit fails in a way the learner cannot explain.
- **Rules and edge cases:**
  1. A hard limit rejects the whole operation with a message naming the limit, the value and the smallest change that fits: 1 MiB per item, 10,000 items per version, 50 room participants.
  2. A soft limit accepts the operation and trims with a visible warning: a request for more than 200 rows returns 200 and says more rows exist.
  3. The oldest-wins rule applies only where the data is disposable: a room remembers 1,000 join tokens and drops the oldest, and no learner-visible content is dropped this way.
  4. Nothing trims learner content silently. A rejected publish keeps the draft in the editor with the failing item marked.
  5. A rejection is atomic: a version that fails the size check writes no version, no changelog and no subscriber notification.
  6. A limit that would drop content the learner wrote asks first and never proceeds on a default.
  7. Repeated identical rejections within a minute collapse into one message, so a retry loop does not stack notices.
  8. Every rejection carries a machine code (`limit_items`, `limit_bytes`, `limit_depth`, `limit_nodes`, `limit_participants`, `limit_message_chars`) that the client maps to a localized message.
  9. A test asserts each code maps to exactly one message and that a rejected publish writes no version row.
- **Data:** rejection code on the error envelope; no new columns.
- **API and events:** error envelope gains `limitKey` and `limitValue`; no event on rejection.
- **UI:** inline message next to the failing field, plus a keep-draft action; no modal for a limit the learner can fix.
- **Repo placement:** validation in `packages/core/src/share-channels/engine.ts` and `packages/core/src/share-channels/bounded-body.ts`; message mapping in the web components under `apps/web/src/components/`.
- **Dependencies:** COL-240, HIS-122, COL-111, COL-082.
- **Acceptance:**
  - [ ] A rejected publish writes no version and notifies no subscriber.
  - [ ] A soft limit says more rows exist.
  - [ ] Every rejection carries a limit code.
  - [ ] The draft survives a rejection.
- **Test plan:** unit tests per code; handler test asserting no version row on rejection; UI test that the draft stays after a failed publish.
- **Sources:** none external.
- **Baseline:** [~] Schema validation rejects with `zod` messages today; there is no limit code, no localized mapping and no keep-draft path.
- **Arabic and RTL:** Messages are Arabic-ready; the number and its unit stay together, and a mixed sentence keeps the number in Western digits in both directions.

### COL-242 Quotas per workspace and per member

- **Parent / sub-features:** parent COL-240, children COL-242.1 to COL-242.3
- **What it does:** Adds a per-workspace and per-member ceiling on the things that grow without bound, so one workspace cannot exhaust a shared host.
- **Rules and edge cases:**
  1. Proposed limits (proposal): 500 published versions per workspace, 20,000 items per workspace, 5 GiB of item content per workspace, 50 workspaces per member.
  2. A quota counts live rows only; deleted items and versions stop counting on the next quota read, not on a nightly job.
  3. A member at their workspace ceiling can still join a workspace another person owns, because the quota is on ownership, not on membership.
  4. A workspace at 90 percent of any quota shows a warning once per day to owners, not to every member.
  5. A quota read is one aggregate query per workspace, cached for 60 seconds, and a write that crosses the line invalidates the cache.
  6. A quota rejection names the quota, the current use, the ceiling and the owner action that frees space.
  7. Two writes that would both cross the ceiling in the same second: the first commits, the second is rejected, and the decision happens inside the write transaction.
  8. A workspace that is over its quota after a ceiling reduction keeps its content readable; only new writes are refused (COL-244).
  9. A test asserts a quota rejection inside a transaction leaves no partial row.
- **Data:** `workspace_quotas` (workspace_id, key, used, ceiling, checked_at) as a cache; the authority stays the counted rows.
- **API and events:** `GET /api/collab/quota?workspaceId=`; events `quota.warning`, `quota.exceeded`.
- **UI:** settings screen section showing each quota as used of ceiling; warning banner for owners at 90 percent.
- **Repo placement:** `packages/core/src/quota/index.ts` (new); `packages/db/src/repos/quota.ts` (new); handler `apps/web/src/server/handlers/collab/quota/route.ts` (new); page `apps/web/app/settings/workspace/page.tsx` (new).
- **Dependencies:** COL-240, COL-241, COL-180 (workspace lifecycle), HIS-202 (retention).
- **Acceptance:**
  - [ ] Deleted content stops counting on the next read.
  - [ ] A quota rejection inside a transaction leaves no partial row.
  - [ ] Owners see the warning, members do not.
  - [ ] Over-quota content stays readable.
- **Test plan:** unit tests over the counting query; a concurrent-write test; a handler test for the quota shape.
- **Sources:** none external; the numbers are our proposals.
- **Baseline:** [ ] No quota exists; nothing counts workspace usage.
- **Arabic and RTL:** Sizes and counts use Western digits with a localized unit; the used-of-ceiling phrase is written as one translatable string.

### COL-243 Limits are shown before they are hit

- **Parent / sub-features:** parent COL-240, children COL-243.1 to COL-243.3
- **What it does:** Puts the live count next to the field that has a limit, so a learner sees the ceiling while writing rather than after a failed publish.
- **Rules and edge cases:**
  1. An item editor shows item count and content size against their limits once either passes half the limit.
  2. A publish screen shows versions used against 200 and total manifest size against its cap before the publish button is enabled.
  3. A room join screen shows participants against 50, and a full room offers the waitlist state (COL-087) instead of a dead end.
  4. A message box shows characters against 4,096 in the last 200 characters.
  5. A count that comes from the server is labeled with the time it was read, so a stale number is visible rather than trusted.
  6. A client that cannot read the limits endpoint hides the counters and keeps the enforcement, rather than showing a guessed number.
  7. The counters never block typing; the publish button is the only control that disables on a limit.
  8. A test asserts the counters appear at half the limit and not before.
- **Data:** counts read from `GET /api/collab/limits` plus a per-draft count computed locally.
- **API and events:** reuses COL-240's endpoint and COL-242's quota read.
- **UI:** `apps/web/src/components/collab/LimitMeter.tsx` (new); empty and loading states keep the field usable.
- **Repo placement:** component plus a small hook in `apps/web/src/components/collab/`; tests in `apps/web/tests/`.
- **Dependencies:** COL-240, COL-241, COL-242, COL-082.
- **Acceptance:**
  - [ ] Counters appear at half the limit.
  - [ ] A failed limits read hides counters and keeps enforcement.
  - [ ] Only the publish button disables on a limit.
- **Test plan:** component tests for the half-limit threshold and the failed-read state; a visual check of the meter in a narrow viewport.
- **Sources:** none external.
- **Baseline:** [ ] No limit is shown anywhere before the operation fails.
- **Arabic and RTL:** Counters place the number before the unit and mirror the meter fill from the right in RTL; digits stay Western.

### COL-244 Changing a limit without breaking what exists

- **Parent / sub-features:** parent COL-240, children COL-244.1 to COL-244.2
- **What it does:** States what happens to existing content when a limit drops, so a deploy never hides work a learner already made.
- **Rules and edge cases:**
  1. Raising a limit takes effect on the next request with no migration and no notice.
  2. Lowering a limit never deletes or hides existing content; it only refuses new writes that would cross the new value.
  3. A workspace already over a lowered ceiling is marked over-limit and shows the owner what to free, sorted by size.
  4. A lowered limit does not invalidate an existing published version; a subscriber keeps reading what was published under the old value.
  5. A limit change is recorded with the old value, the new value and the actor, in the settings history (HIS-220).
  6. A limit change is announced to workspace owners in the activity log, and members see it only if the change affects a control they use.
  7. A test asserts a lowered ceiling leaves an over-limit workspace readable and refuses only the next write.
- **Data:** limit change entries in `setting_changes` (HIS-220); no new table.
- **API and events:** event `limits.changed` with old and new values.
- **UI:** over-limit state on the workspace settings page with a size-sorted list.
- **Repo placement:** limit change path in the settings module; over-limit view on `apps/web/app/settings/workspace/page.tsx` (new).
- **Dependencies:** COL-240, COL-242, HIS-220.
- **Acceptance:**
  - [ ] A lowered limit deletes nothing.
  - [ ] An over-limit workspace stays readable.
  - [ ] The change is recorded with both values.
- **Test plan:** unit test for the over-limit read; a test that an existing published version still resolves after the change.
- **Sources:** none external.
- **Baseline:** [ ] Limits are constants with no change path and no over-limit state.
- **Arabic and RTL:** The over-limit sentence and the size-sorted list are Arabic-ready; sizes keep Western digits and a localized unit.

### COL-245 Limits inside shared channels and rooms

- **Parent / sub-features:** parent COL-240, children COL-245.1 to COL-245.3
- **What it does:** Applies the same declared limits to the shared-channel path, where a version keeps a full copy of its items and the totals add up across versions.
- **Rules and edge cases:**
  1. A version is capped at 10,000 items and 1 MiB per item content, checked before the version is written.
  2. A manifest is capped at 200 versions, and the sum of item content across all versions is capped at the same size as the wire body, so many just-under-cap items cannot add up past the transport.
  3. A publish that would exceed the cumulative cap is rejected with the amount to remove, not with a bare failure.
  4. A room accepts 50 participants; the 51st join gets the full-room state and never a silent drop.
  5. A room message over 4,096 characters is rejected with the character count, not truncated.
  6. A subscriber that receives a manifest over a cap treats it as invalid and keeps its last good version (COL-086).
  7. A test asserts the cumulative cap is enforced across versions, not only per version.
- **Data:** version `checksum` and item array bounds as declared in `ChannelVersionSchema`; no new columns.
- **API and events:** publish route returns the failing limit; no event on rejection.
- **UI:** publish screen shows items, size and versions used (COL-243); room shows the full state.
- **Repo placement:** `packages/core/src/share-channels/bounded-body.ts`, `packages/core/src/share-channels/engine.ts`, `apps/worker/src/validation.ts`, `apps/worker/src/study-room.ts`.
- **Dependencies:** COL-240, HIS-122, COL-082, COL-085, COL-086.
- **Acceptance:**
  - [ ] The cumulative cap is enforced across versions.
  - [ ] A 51st room join gets the full state.
  - [ ] An over-length message is rejected, not truncated.
  - [ ] An over-cap manifest is rejected by the subscriber.
- **Test plan:** unit tests at each boundary value (10,000, 200, 1 MiB, 50, 4,096); a cumulative-cap test with many small items; a transport test for the over-cap manifest.
- **Sources:** none external.
- **Baseline:** [x] `bounded-body.ts` and `engine.ts` enforce per-version and cumulative caps; `validation.ts` enforces room and message limits. No codes, labels or pre-write display.
- **Arabic and RTL:** Counts and sizes in messages are Arabic-ready with Western digits; the full-room state text is one translatable string.
