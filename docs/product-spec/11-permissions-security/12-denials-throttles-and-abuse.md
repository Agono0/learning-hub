# 11.12 Denials, throttles and abuse signals

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

A denial is a response. These entries cover how often a caller may try, what it gets back, and how the workspace finds out that someone is trying.

### PRM-160 Rate limit keying

- **Parent / sub-features:** children PRM-161 (buckets), PRM-162 (response), PRM-168 (bulk)
- **What it does:** Every limiter is keyed by a stated tuple, so two callers cannot exhaust each other's allowance by accident and a shared address does not lock out a whole office.
- **Rules and edge cases:**
  - 1. The key is `(principal_kind, principal_id, action, target_id?)`, where `target_id` is present only for actions that name one, such as a share link or a page.
  - 2. An anonymous caller keys on the address plus a coarse fingerprint of the client, and never on the address alone for actions that a whole office shares.
  - 3. A signed-in caller keys on the principal, not the address, so moving networks does not reset an allowance and a shared network does not shrink it.
  - 4. A service principal keys on the token id, so two tokens from one integration have separate allowances.
  - 5. The key is hashed before storage, so a limiter store never holds an address or a token id in clear.
  - 6. A new action must declare its key parts in the route registry (PRM-087) or the build fails.
- **Data:** limiter store keys only; no product table.
- **API and events:** enforced in the route wrapper; a refusal returns the typed denial from PRM-088.
- **UI:** none.
- **Repo placement:** `packages/core/src/limits/keys.ts` (new), `packages/core/src/limits/index.ts` (new), `packages/core/src/leagues/authority.ts` shows the existing fixed-window pattern reused here.
- **Dependencies:** PRM-087, PRM-088, PRM-009.
- **Acceptance:**
  - [ ] The key tuple is fixed.
  - [ ] Anonymous keys are not address-only for shared actions.
  - [ ] Signed-in keys ignore the address.
  - [ ] Token keys use the token id.
  - [ ] Keys are hashed.
  - [ ] The route registry enforces declaration.
- **Test plan:** unit tests per principal kind, integration test with two tokens from one integration.
- **Sources:** our design; `RATE_LIMIT` and `RATE_WINDOW_MS` in `packages/core/src/leagues/authority.ts` show the current fixed window of 60 requests in 60 seconds, which this entry generalizes.
- **Baseline:** `[ ]` limits exist for league authority only.
- **Arabic and RTL:** No interface text.

### PRM-161 The bucket table

- **Parent / sub-features:** children PRM-161.1 (limits), PRM-161.2 (window), PRM-161.3 (change)
- **What it does:** Each limited action has one published bucket with a limit and a window, and the table is the only place those numbers live.
- **Rules and edge cases:**
  - 1. Buckets for release 1, all fixed windows (`proposal` values, to be tuned with real traffic): share link create 20 per hour, invite create 60 per hour, item export 10 per hour, audit export 5 per hour, vault unlock 20 per hour, sign-in 10 per hour, password reset 5 per hour, search 600 per hour, write requests 1,200 per hour.
  - 2. A bucket names its scope: `principal` or `address`, and the choice is recorded in the table.
  - 3. A limit change is a reviewed change with a note, because a looser limit is a security change.
  - 4. A bucket that is exceeded returns the typed denial with the retry time from PRM-162.
  - 5. The table is read by the code at build time, so a limit cannot differ between environments by accident.
  - 6. A bucket not in the table is unlimited, which is a deliberate default for reads and must be justified in review.
- **Data:** the table in this entry.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/limits/table.ts` (new).
- **Dependencies:** PRM-160, PRM-025, PRM-134.
- **Acceptance:**
  - [ ] Every listed bucket has a limit, window and scope.
  - [ ] Changes are reviewed.
  - [ ] Exceeding returns the typed denial.
  - [ ] Unlimited actions are justified.
- **Test plan:** unit test asserting each bucket is enforced, review checklist for changes.
- **Sources:** our design.
- **Baseline:** `[ ]` no bucket table.
- **Arabic and RTL:** No interface text; the denial sentence that reaches people is owned by PRM-167.

### PRM-162 Retry-After and the cooldown response

- **Parent / sub-features:** children PRM-162.1 (header), PRM-162.2 (body), PRM-162.3 (clock)
- **What it does:** A throttled response says when to try again, in a header and in a sentence, and the number is computed from the server clock rather than guessed by the client.
- **Rules and edge cases:**
  - 1. The response carries `Retry-After` in whole seconds, rounded up, plus a `retry_at` field in the body as an ISO timestamp.
  - 2. The status is 429 for a throttle and 403 for a permission denial; the two are never mixed.
  - 3. The sentence says how long to wait in the largest whole unit that fits, such as "about a minute" for 45 seconds, so it is readable without arithmetic.
  - 4. The countdown shown in the interface comes from `retry_at` compared with the local clock, and a skew beyond 30 seconds falls back to the sentence alone.
  - 5. A retry before `retry_at` is refused again and does not extend the window, so a client that hammers does not prolong its own wait.
  - 6. The cooldown applies per bucket, so being throttled on export does not block editing.
- **Data:** limiter store.
- **API and events:** 429 with `Retry-After`; error body `{code: 'throttled', retry_at, bucket}`.
- **UI:** The interface shows the sentence and a disabled action until `retry_at`.
- **Repo placement:** `packages/core/src/limits/response.ts` (new), `apps/web/src/lib/api/errors.ts`.
- **Dependencies:** PRM-161, PRM-088, PRM-167.
- **Acceptance:**
  - [ ] Both header and body carry the time.
  - [ ] 429 and 403 are distinct.
  - [ ] The sentence uses the largest whole unit.
  - [ ] A skewed clock falls back.
  - [ ] Early retries do not extend the window.
  - [ ] Buckets are independent.
- **Test plan:** unit tests on the rounding and the sentence, integration test on early retry, manual script (throttle export and confirm editing still works).
- **Sources:** our design.
- **Baseline:** `[ ]` no throttled response shape.
- **Arabic and RTL:** The Arabic sentence uses the same unit rule with Arabic unit words, and no digit if the wait is under a minute.

### PRM-163 When the limiter store is unavailable

- **Parent / sub-features:** children PRM-163.1 (fail mode), PRM-163.2 (per bucket), PRM-163.3 (signal)
- **What it does:** If the limiter store cannot be reached, the most sensitive buckets fail closed and the rest fail open, and the state is reported rather than hidden.
- **Rules and edge cases:**
  - 1. Fail closed: sign-in, password reset, vault unlock, share link create, invite create, audit export.
  - 2. Fail open: reads, search, ordinary writes, with a local in-memory limiter that applies the same numbers per process.
  - 3. The in-memory limiter is per process, so a multi-process deployment multiplies the effective limit; the entry records that and the bucket table marks those buckets as `degraded_ok`.
  - 4. A fail-closed bucket returns 503 with a sentence saying the service is unavailable, not a permission denial, so a person does not think they were refused.
  - 5. A health signal flips when more than 10 percent of limiter calls fail in one minute, and the admin page shows it.
  - 6. The switch is automatic and does not need a deploy.
- **Data:** limiter store health.
- **API and events:** 503 with `code: 'limiter_unavailable'`; a health endpoint reports the state.
- **UI:** An admin banner while degraded.
- **Repo placement:** `packages/core/src/limits/store.ts` (new), health route in `apps/web/src/app/api/health/`.
- **Dependencies:** PRM-161, PRM-162.
- **Acceptance:**
  - [ ] Six buckets fail closed.
  - [ ] The rest fail open with a local limiter.
  - [ ] A closed bucket returns 503, not 403.
  - [ ] The health signal flips at 10 percent.
  - [ ] The switch is automatic.
- **Test plan:** integration test with the store stopped, manual script (stop the store and sign in).
- **Sources:** our design.
- **Baseline:** `[ ]` no limiter store abstraction.
- **Arabic and RTL:** The 503 sentence is Arabic and does not blame the person.

### PRM-164 The enumeration timing budget

- **Parent / sub-features:** children PRM-164.1 (budget), PRM-164.2 (paths), PRM-164.3 (test)
- **What it does:** The sensitive lookup paths answer within a stated time range whether or not the target exists, so the delay does not become an oracle.
- **Rules and edge cases:**
  - 1. The budget is a floor of 120 ms and a ceiling of 400 ms for invite lookup, account existence check and share link resolution (`proposal`).
  - 2. A path that finds nothing is padded to the floor with a wait, and a path that finds something is served as soon as it is ready, so the difference stays inside the range.
  - 3. The pad is added only on the not-found path, never on the found path, because slowing every real request would be a cost with no gain.
  - 4. A test samples 200 requests of each kind and asserts that the medians are within 30 ms of each other.
  - 5. The budget is measured on the server before the response is written, not including network time.
  - 6. A path that cannot meet the ceiling is listed with a reason rather than silently exceeding it.
- **Data:** no table.
- **API and events:** the three paths named above.
- **UI:** none.
- **Repo placement:** `packages/core/src/security/timing.ts` (new), tests `packages/core/tests/timing-enumeration.test.ts` (new).
- **Dependencies:** PRM-085, ENC-012.
- **Acceptance:**
  - [ ] The floor and ceiling are stated.
  - [ ] Padding applies only to not-found.
  - [ ] The sampling test exists.
  - [ ] Exceptions are listed.
- **Test plan:** the sampling test in CI with a generous tolerance, manual script (time both cases with a local client).
- **Sources:** our design; the constant-time comparison helper in `packages/core/src/crypto-sync.ts` is the code-level analogue this entry extends to network timing.
- **Baseline:** `[ ]` no timing pad.
- **Arabic and RTL:** No interface text.

### PRM-165 Escalating lockout for repeated denials

- **Parent / sub-features:** children PRM-165.1 (ladder), PRM-165.2 (scope), PRM-165.3 (unlock)
- **What it does:** Repeated denied attempts on a sensitive action move through a fixed ladder of waits, and the wait applies to the principal rather than to the whole workspace.
- **Rules and edge cases:**
  - 1. Ladder: 5 denials in 10 minutes triggers a 1 minute wait, 10 triggers 15 minutes, 20 triggers 1 hour, 40 triggers 24 hours (`proposal`).
  - 2. The ladder applies to sign-in, vault unlock, password reset and share link passphrase attempts.
  - 3. The wait applies to the principal and to the target, so an attacker who rotates addresses still hits the target's ladder.
  - 4. A successful attempt resets the counter for that principal, and the reset is recorded with the time.
  - 5. An owner can clear a lockout for a member, which writes an audit event naming the actor and the reason.
  - 6. A lockout never deletes or rotates anything; it only refuses attempts, so clearing it restores access without a recovery flow.
- **Data:** `lockouts` (new): `principal_kind`, `principal_id`, `target_id`, `level`, `until`, `cleared_by`, `cleared_reason`.
- **API and events:** the ladder is checked in the same wrapper as PRM-160; audit `lockout.applied`, `lockout.cleared`.
- **UI:** The lockout sentence names the remaining time; the admin member view shows an active lockout with a clear action.
- **Repo placement:** `packages/core/src/limits/lockout.ts` (new), `apps/web/src/app/(admin)/members/`.
- **Dependencies:** PRM-160, PRM-044, ENC-044.
- **Acceptance:**
  - [ ] Four ladder levels.
  - [ ] The target carries its own ladder.
  - [ ] Success resets and is recorded.
  - [ ] Owner clearing is audited.
  - [ ] Nothing is deleted by a lockout.
- **Test plan:** unit tests per level, integration test with rotating addresses, manual script (clear a lockout as an owner).
- **Sources:** our design; the vault attempt limit in ENC-044 is the local analogue and this entry applies the same idea server side.
- **Baseline:** `[ ]` no lockout table.
- **Arabic and RTL:** The remaining-time sentence uses whole units and no digits under one minute.

### PRM-166 Denial telemetry and alerts

- **Parent / sub-features:** children PRM-166.1 (counters), PRM-166.2 (thresholds), PRM-166.3 (privacy)
- **What it does:** Denials are counted per action and per outcome, and a spike produces an alert to the workspace owner rather than sitting in a log nobody reads.
- **Rules and edge cases:**
  - 1. Counters: denied attempts, throttled responses, lockouts applied, by action and by day.
  - 2. An alert fires when denials for one action exceed 20 times the trailing 7-day hourly average (`proposal`), or when 5 distinct principals are locked out in one hour.
  - 3. The alert names the action and the counts and never names the principals to anyone but owners.
  - 4. Counters carry no addresses and no item titles, only ids where an id is needed to group.
  - 5. An alert is sent at most once per action per hour, so a sustained attack does not flood the owner.
  - 6. The counters are stored in the product database and not sent to a third party, which keeps PRM-057 true.
- **Data:** `denial_counters` (new): `day`, `action`, `outcome`, `count`, `workspace_id`.
- **API and events:** a daily rollup job; audit `alert.denials`.
- **UI:** A security section on the admin page showing the top actions by denial count.
- **Repo placement:** `packages/core/src/limits/telemetry.ts` (new), `apps/web/src/app/(admin)/security/`.
- **Dependencies:** PRM-047, PRM-045, PRM-057.
- **Acceptance:**
  - [ ] Four counters.
  - [ ] Both alert thresholds are stated.
  - [ ] Alerts name no principals to non-owners.
  - [ ] No addresses or titles in counters.
  - [ ] One alert per action per hour.
- **Test plan:** unit test on threshold math, integration test with a seeded spike, manual script (read the security section).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 3 covers denial logging as a distinct record type, used here as an idea.
- **Baseline:** `[ ]` denials are logged per event but not counted.
- **Arabic and RTL:** The alert email is authored in Arabic and keeps numbers in the app's digit style.

### PRM-167 One denial sentence per cause, and nothing more

- **Parent / sub-features:** children PRM-167.1 (causes), PRM-167.2 (no detail), PRM-167.3 (no advice)
- **What it does:** A refusal maps to one of four causes and each cause has exactly one sentence, so the wording cannot leak which check failed.
- **Rules and edge cases:**
  - 1. Causes: not signed in, no permission, throttled, target missing. Four sentences, no fifth.
  - 2. The sentence never says which capability was missing, which role the person has, or which policy refused, unless the person is an owner or admin viewing their own trace (PRM-148).
  - 3. The sentence never suggests a workaround such as asking the owner, because that turns a refusal into a social engineering script.
  - 4. The same sentence is used on every surface for the same cause, including API responses in the `message` field, so a client cannot distinguish by wording.
  - 5. The copy lives in the catalog (PRM-060) and a test asserts there are exactly four denial strings.
  - 6. A new cause needs an entry here and a review, since each addition is a new oracle.
- **Data:** no table.
- **API and events:** error body `message` comes from the catalog by cause.
- **UI:** The four sentences on every surface.
- **Repo placement:** `apps/web/src/i18n/`, `packages/core/src/errors/catalog.ts`.
- **Dependencies:** PRM-088, PRM-085, PRM-060.
- **Acceptance:**
  - [ ] Exactly four causes and four sentences.
  - [ ] No capability, role or policy detail for non-admins.
  - [ ] No workaround advice.
  - [ ] The count is asserted by a test.
- **Test plan:** catalog test on the count, manual script (trigger each cause and read the copy).
- **Sources:** our design.
- **Baseline:** `[ ]` denial copy is per-handler today.
- **Arabic and RTL:** Each sentence is authored in Arabic and kept to one line at 320 px.

### PRM-168 Bulk and batch operations throttle separately

- **Parent / sub-features:** children PRM-168.1 (separate bucket), PRM-168.2 (partial), PRM-168.3 (count)
- **What it does:** A bulk action counts as its own bucket and applies its own ceiling, and a partially throttled batch reports what was done and what was not.
- **Rules and edge cases:**
  - 1. Bulk share, bulk move, bulk delete and bulk export each have a bucket with a limit of 10 batches per hour and 500 items per batch (`proposal`).
  - 2. A batch over the item ceiling is refused whole, not truncated, so a person never wonders which half happened.
  - 3. A batch that is throttled mid-way stops at the last completed item and returns the ids that succeeded, in order.
  - 4. The client shows the succeeded and failed counts and offers a retry for the failed ids only.
  - 5. Bulk operations do not consume the single-item bucket, so a person who did 20 single shares can still run a batch.
  - 6. A retry of the failed ids is idempotent, and an item already processed is reported as succeeded rather than processed twice.
- **Data:** no new table.
- **API and events:** bulk routes return `{succeeded: [], failed: []}`; typed denial carries the same shape when throttled.
- **UI:** A result summary with two counts and a retry action.
- **Repo placement:** `packages/core/src/limits/bulk.ts` (new), `apps/web/src/app/(app)/bulk/`.
- **Dependencies:** PRM-161, PRM-162, PRM-027.
- **Acceptance:**
  - [ ] Four bulk buckets.
  - [ ] Over-ceiling batches are refused whole.
  - [ ] Partial results name both sets.
  - [ ] Single-item buckets are separate.
  - [ ] Retry is idempotent.
- **Test plan:** integration test with a throttled batch, manual script (run a batch of 600 items).
- **Sources:** our design.
- **Baseline:** `[ ]` bulk routes have no limits.
- **Arabic and RTL:** The summary uses two labelled counts in Arabic and does not rely on word order to say which is which.

### PRM-169 Bypass list and its audit

- **Parent / sub-features:** children PRM-169.1 (who), PRM-169.2 (scope), PRM-169.3 (visibility)
- **What it does:** A short bypass list exists for load tests and support, is limited to named principals, expires, and is visible to owners.
- **Rules and edge cases:**
  - 1. A bypass entry names a principal id, the buckets it covers, the actor who added it and an expiry of at most 24 hours.
  - 2. A bypass never covers sign-in, password reset or vault unlock, because those are the buckets an attacker would most want to bypass.
  - 3. An expired entry stops applying on the next evaluation and is deleted by a daily job.
  - 4. Every bypassed request writes an audit event with the entry id, so a load test is visible in the log.
  - 5. Owners see the active bypass list on the admin security page; members do not.
  - 6. A bypass entry cannot be added by a service token, only by a signed-in admin.
- **Data:** `limit_bypasses` (new): `id`, `principal_id`, `buckets`, `added_by`, `expires_at`.
- **API and events:** `POST /api/admin/limit-bypasses`, `DELETE /api/admin/limit-bypasses/:id`; audit `bypass.added`, `bypass.used`, `bypass.removed`.
- **UI:** A table on the admin security page with an expiry column.
- **Repo placement:** `packages/core/src/limits/bypass.ts` (new), `apps/web/src/app/(admin)/security/`.
- **Dependencies:** PRM-161, PRM-166, PRM-123.
- **Acceptance:**
  - [ ] Entries name principal, buckets, actor and expiry.
  - [ ] Three sensitive buckets are excluded.
  - [ ] Expiry is enforced and cleaned.
  - [ ] Every use is audited.
  - [ ] Service tokens cannot add entries.
- **Test plan:** integration test with an expired entry, manual script (add a bypass and watch the audit).
- **Sources:** our design.
- **Baseline:** `[ ]` no bypass mechanism.
- **Arabic and RTL:** The admin table headers are Arabic and the bucket names stay in Latin script as identifiers.
