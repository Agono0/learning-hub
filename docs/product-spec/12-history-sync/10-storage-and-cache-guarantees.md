# 12.10 Storage and cache guarantees

**Status:** reachable - `packages/core/src/share-channels/transport.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-transport-limits.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/migrations/runner.ts` (one transaction per run, `schema_migrations` record, two drivers: better-sqlite3 on Node and sqlite-wasm in the webview), `packages/db/src/sync.ts` and `packages/core/src/share-channels/transport.ts`. Research used, in my own words and with raw credit only: `../research/sqlite-storage-guarantees-20.md` and `../research/http-conditional-caching-22.md`, both docs-derived summaries marked not independently tested, with reuse conditions unresolved. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

These entries state what the local database and the pull path may assume. They are deliberately narrow: they fix the guarantees we rely on and the ones we do not, so a later change does not quietly depend on behavior nobody checked.

### HIS-160 What we rely on from the local database

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-160.1 to HIS-160.3
- **What it does:** Lists the storage properties this area depends on, so a write path is designed against a stated set rather than an assumption about "the database handles it".
- **Rules and edge cases:**
  1. We rely on atomic commit for a single transaction: a committed transaction is durable and a failed one leaves no partial change. This is what HIS-052 (atomic restore) and the migration runner's single transaction already depend on.
  2. We rely on rollback: a statement that fails inside a transaction does not leave earlier statements of that transaction applied.
  3. We rely on one writer at a time with readers not blocked under write-ahead logging. The research summary describes WAL as the mode that gives this; our app opens the database in WAL mode and states it in diagnostics.
  4. We do not rely on multi-statement atomicity across two database files or across the database and the attachment store. Any operation spanning both is designed as a two-phase write with a recorded intent row (HIS-052).
  5. We do not rely on any behavior of a filesystem-level copy taken while the app is writing. A backup taken by copying the file is only valid when the app is closed, and the backup entry (HIS-050) states that.
  6. We do not rely on durability of an uncommitted write across a crash. A crash mid-transaction loses it, and that is the accepted behavior for every write path here.
  7. A `busy` or `locked` result is an expected condition, not an error: the write path retries with backoff up to 2 seconds total (proposal) and then reports a retryable failure to the UI.
  8. A disk-full failure is distinguished from a busy failure and never retried in a loop, because retrying a full disk cannot succeed.
  9. These are the properties we depend on, not a claim about every edge case of the storage engine. Anything not listed here is a gap to be researched before it is relied on.
  10. A test asserts that a forced failure inside a multi-statement transaction leaves no row from that transaction, which is the property in rule 2.
- **Data:** no new table. Diagnostics reports the journal mode and the schema version.
- **API and events:** database open path in `packages/db/src/index.ts`; retry helper in the write path.
- **UI:** diagnostics shows journal mode, schema version and last busy retry count.
- **Repo placement:** `packages/db/src/index.ts`, `packages/db/src/migrations/runner.ts` (unchanged contract).
- **Dependencies:** HIS-052, HIS-130, HIS-051.
- **Acceptance:**
  - [ ] A forced failure mid-transaction leaves no row from that transaction.
  - [ ] A busy database retries and succeeds within the stated budget in a test.
  - [ ] A disk-full failure is reported without a retry loop.
  - [ ] Diagnostics shows the journal mode.
- **Test plan:** unit tests with an injected failing statement and a locked database; a manual disk-full test on a small partition.
- **Sources:** `../research/sqlite-storage-guarantees-20.md` (own-word summary of the storage pages, raw credit only, not independently tested, reuse conditions unresolved). Properties are used as design constraints, not as quotes.
- **Baseline:** [~] The app uses SQLite through two drivers and one transaction per migration run. [ ] No stated guarantee list, no retry budget, no journal-mode diagnostics.
- **Arabic and RTL:** None. Diagnostics labels are localized; values are Latin tokens.

### HIS-161 Two writes that must agree

- **Parent / sub-features:** parent HIS-160, children HIS-161.1 to HIS-161.3
- **What it does:** States how an operation that writes both the database and something outside it (a file, an object store, a remote host) stays consistent, since the database cannot make them atomic together.
- **Rules and edge cases:**
  1. Every such operation writes an intent row first, in one transaction, with the intended effect and a state of `pending`.
  2. The outside write happens next. On success the intent row moves to `done` in a second transaction; on failure it moves to `failed` with a reason.
  3. A `pending` intent found at startup is resolved by checking the outside effect: if it exists, mark `done`; if not, mark `failed`. The check is idempotent.
  4. The outside write is designed to be idempotent by a key from the intent row, so a retry after a crash does not duplicate an object.
  5. No read path treats a `pending` intent as done. A pending attachment upload shows as pending, not as available.
  6. Intent rows older than 24 hours in `pending` are marked `failed` with reason `abandoned`, so a crash loop does not leave permanent pendings.
  7. An intent row is deleted when its operation is complete and the record is no longer needed, and the deletion is recorded in the same transaction as the state change.
  8. A failed outside write that has already left a partial object (an unreferenced upload) is cleaned by the sweep in COL-111, not by the intent row.
  9. This pattern is required for: attachment upload, channel publish, backup export and any restore that writes files.
  10. The pattern is not used for ordinary content writes, which are single-transaction and need no intent.
- **Data:** `write_intents` (id, kind, key, state, payload_ref, created_at, updated_at, error_code).
- **API and events:** helper in `packages/core/src/` marked `new`; startup resolver.
- **UI:** pending states are shown where they matter (an attachment not yet uploaded).
- **Repo placement:** `packages/db/src/schema.ts` (new table), helper in `packages/core/src/`.
- **Dependencies:** HIS-160, COL-111, HIS-125.
- **Acceptance:**
  - [ ] A crash between the two transactions is resolved on startup to `done` or `failed` correctly, proven by a forced-kill test.
  - [ ] A retry does not duplicate an object, proven by a count after two attempts.
  - [ ] A pending upload never renders as available.
  - [ ] An abandoned intent becomes `failed` after the window.
- **Test plan:** integration tests with a forced kill between phases; an idempotency count test.
- **Sources:** none external. The pattern follows from rule 4 of HIS-160, which is grounded in the storage summary.
- **Baseline:** [ ] No intent rows exist. Uploads and exports are not built.
- **Arabic and RTL:** None in the mechanism; pending labels are localized where shown.

### HIS-162 Reusing a stored response when pulling

- **Parent / sub-features:** parent HIS-160, children HIS-162.1 to HIS-162.3
- **What it does:** States when a channel pull may reuse what it already fetched, so a repeated pull is cheap without ever showing a learner stale content as current.
- **Rules and edge cases:**
  1. A pull stores the manifest response with its validators (ETag or Last-Modified) and its freshness information, and revalidates with a conditional request when it is stale.
  2. A `304` answer reuses the stored body and updates the stored freshness, without re-parsing items or writing rows.
  3. A response with no explicit freshness information is treated as immediately stale and revalidated on every pull, rather than guessed fresh.
  4. A stored response whose validator no longer matches is discarded whole; there is no partial reuse of items.
  5. A stored response is reused only for the same origin and path that produced it, following the host binding rule in HIS-124.
  6. A `Vary` header that names a request header we send (for example an auth or accept header) makes the stored response reusable only for an identical value of that header, so two learners' responses are never shared.
  7. Revalidated content that is unchanged still writes `lastSyncAt` and an `already-current` sync record (HIS-125), so the learner sees that the app checked.
  8. A `304` never changes `seenVersion`; only an applied version does.
  9. The cache is per channel and capped at the newest 3 stored manifest responses (proposal), because only the current one is useful.
  10. A pull never serves a stored response to a request made offline as if it were fresh; offline reads come from applied local items, not from an HTTP cache.
- **Data:** local `http_cache` (url, validator, freshness_at, vary_key, body, byte_size).
- **API and events:** pull path in `packages/core/src/share-channels/transport.ts`.
- **UI:** the sync record list shows `already-current` with the check time.
- **Repo placement:** `packages/core/src/share-channels/transport.ts` (extend), local table in `packages/db/src/schema.ts`.
- **Dependencies:** HIS-121, HIS-124, HIS-125.
- **Acceptance:**
  - [ ] A second pull within freshness issues no conditional request in a test with a fake host.
  - [ ] A `304` produces an `already-current` record and no item writes.
  - [ ] A response with no freshness information is revalidated every pull.
  - [ ] A differing `Vary` header value produces no reuse.
- **Test plan:** transport tests with a fake host serving ETag, 304 and `Vary` cases; a body-write counter to prove no item writes on 304.
- **Sources:** `../research/http-conditional-caching-22.md` (own-word summary of the 304, freshness and reuse headers, raw credit only, not independently tested, reuse conditions unresolved).
- **Baseline:** [~] Conditional requests exist. `packages/core/src/share-channels/transport.ts:431` sends `if-none-match` when the caller passes `opts.ifNoneMatch`, and `:361` keeps a 304 out of the redirect branch; the engine's comments at `:27`, `:107` and `:124` describe the 304 path, and the comment at `:153` says a test helper honors conditional fetches so the coordinator tests cover it. [ ] Missing: any freshness or expiry handling beyond the version checksum, and no HTTP cache layer.
- **Arabic and RTL:** None in the mechanism; the sync record line is localized.

### HIS-163 What the cache may never do

- **Parent / sub-features:** parent HIS-160, children HIS-163.1 to HIS-163.3
- **What it does:** Lists the ways a stored response could mislead a learner, and rules each one out, so the cache cannot become a source of stale or cross-account content.
- **Rules and edge cases:**
  1. A stored response is never reused across accounts. The cache key includes the account, even for a public channel, because the response may carry per-account fields.
  2. A stored response is never served after its origin's TLS state changes from valid to invalid; a certificate failure clears the entry rather than reusing it.
  3. A stored response is never reused for a channel whose host binding changed (HIS-124), because that is a different host.
  4. A cache entry is cleared when the learner unsubscribes (HIS-127) and when the channel is removed.
  5. A `304` is not treated as proof that content is unchanged on the server's side beyond the response it describes; item-level changes still come only from applied versions.
  6. A cache entry is never included in an export or a backup, because it is derived data (HIS-136).
  7. A cache entry is cleared when the app's payload version changes, since the stored body may be in an older shape.
  8. A stored response is never used to answer a permission question: access is decided by local permission state, not by what a host returned.
  9. Clearing the cache is available in settings and is safe: the next pull refetches.
  10. A test asserts that two accounts pulling the same public channel never share a stored body.
- **Data:** `http_cache.account_id` as part of the key.
- **API and events:** cache clear path; settings action.
- **UI:** a "clear downloaded channel data" action in settings.
- **Repo placement:** transport cache module, settings UI.
- **Dependencies:** HIS-162, HIS-124, HIS-127, HIS-136.
- **Acceptance:**
  - [ ] Two accounts never share a stored body, proven by a key assertion.
  - [ ] Unsubscribing clears the entry.
  - [ ] A payload version change clears entries.
  - [ ] Clearing the cache leaves local items intact.
- **Test plan:** unit tests on the cache key and the clear paths; an export test asserting no cache rows.
- **Sources:** none external. The list follows from HIS-162 and the host binding rule.
- **Baseline:** [ ] No cache exists.
- **Arabic and RTL:** The settings action and its consequence line are localized.
