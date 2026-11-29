# 17.68 Capture error classification and retry

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how failed capture uploads are classified and retried, grounded in `packages/core/src/errors/index.ts`, `packages/core/tests/errors.test.ts` and `apps/web/src/lib/transport-retry.ts` (read). Offline capture is 17.41.

### RTY-001 Error classification for capture
- **Parent / sub-features:** RTY-000 retry. Children RTY-002, RTY-003.
- **What it does:** Every failed capture request is classified once into the shared taxonomy so the toast, the status list and the retry button speak with one voice.
- **Rules and edge cases:**
  1. Verified in `classifyError(err, {online})`: the order is offline first (when `online` is false), then HTTP status, then error name or message, then unknown.
  2. Verified status map: 404 gives `not_found`; 401 and 403 give `unauthorized`; 400 and 422 give `validation`; any 500 or above gives `server`; 408 gives `timeout`. Status 429, 409 and 413 have no branch and fall through to `unknown`, which can retry (gap).
  3. Verified: an abort, timeout or 'timed out' error gives `timeout`; quota or storage gives `storage`; 'failed to fetch' or network errors give `offline` even when the browser says online.
  4. Verified `canRetry`: true for offline, server, timeout, storage and unknown; false for not_found, validation and unauthorized.
  5. Gap for capture: add `rate_limited` (429, retry after the `Retry-After` header, proposal), `conflict` (409, no blind retry) and `too_large` (413, no retry, tell the limit: `DEFAULT_JSON_BODY_BYTES` 1048576 bytes, verified in an earlier read of `apps/web/src/lib/api.ts`).
  6. Rule: the headline never contains server text; the server text goes to `detail` only (verified by the test 'never leaks server detail into the headline').
  7. Rule: the capture status list shows the `title` and `recovery` of the code and a Retry button only when `canRetry`.
- **Data:** `AppError {code, title, recovery, canRetry, detail?}` and 8 codes (verified); proposed extra codes `rate_limited`, `conflict`, `too_large`.
- **API and events:** Functions `classifyError`, `appError`, `appErrorSchema` (exist).
- **UI:** A capture row shows an icon, the title, the recovery line and Retry or no button.
- **Repo placement:** `packages/core/src/packages/core/src/errors/index.ts (exists), capture status list (new).ts` (new), tests `packages/core/tests/index.ts (exists), capture status list (new).test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] A 404 shows no Retry button.
  - [ ] A 500 shows Retry.
  - [ ] A 413 says the size limit and shows no Retry.
  - [ ] A 429 waits the header time before retrying.
  - [ ] No server message appears in a title.
- **Test plan:** Existing tests in `packages/core/src/errors/index.ts`, `packages/core/tests/errors.test.ts` and `apps/web/src/lib/transport-retry.ts` (read) ('offline context wins over everything', 'maps HTTP statuses to the honest taxonomy', 'classifies network failures as offline even when navigator claims online', 'classifies timeouts and storage quota failures', 'never leaks server detail into the headline', 'copy is always present and actionable', 'survives null/undefined errors'). New: `status_429_rate_limited`, `status_409_conflict_no_retry`, `status_413_too_large_no_retry`, `capture_row_retry_button_matches_canretry`.
- **Sources:** `packages/core/src/errors/index.ts`, `packages/core/tests/errors.test.ts` and `apps/web/src/lib/transport-retry.ts` (read).
- **Baseline:** `[x]` the taxonomy and eight codes exist with tests (`packages/core/src/errors/index.ts`, verified). Capture list, extra codes 429, 409, 413 are `[ ]`.
- **Arabic and RTL:** All titles and recovery lines exist in Arabic.

### RTY-002 Retry policy and its real limit
- **Parent / sub-features:** RTY-001, RTY-000.
- **What it does:** The retry policy is a single function; this entry states what it really does and what a capture upload needs on top.
- **Rules and edge cases:**
  1. Verified constants: `RETRY_MAX_ATTEMPTS` 2, `RETRY_BASE_MS` 800, `RETRY_CAP_MS` 15000; `nextRetryMs(attempt)` is 800 times 2 to the power attempt minus 1, capped: attempt 1 gives 800, 2 gives 1600, 3 gives 3200, 4 gives 6400, 5 gives 12800, 6 gives 15000.
  2. Verified: `shouldRetry(error, attempt)` returns false when `attempt >= 2`, so only one retry happens (attempt 1 fails, wait 800 ms, attempt 2 fails, stop).
  3. Verified conflict in `apiGetRetry` (`apps/web/src/lib/transport-retry.ts`): its comment says 'capped at 2 attempts' and the option default is `attempts ?? 3`, but the loop asks `shouldRetry` which stops at 2, so the real maximum is 2 calls; the default 3 never takes effect. Fix: make the default `RETRY_MAX_ATTEMPTS`.
  4. Verified: `apiGetRetry` is GET only; POST, PUT, PATCH and DELETE are never auto retried because a retry can double commit. The function is not called anywhere in `apps/web/src` outside its own file and a comment in `use-api-error.ts` (verified by grep), so it is unused today.
  5. Rule for capture: an upload is a POST, so it uses the client id of OFL-004 (idempotent) and may retry up to 5 times with the 800 ms doubling backoff and 25 percent jitter (proposal); without a client id it never retries.
  6. Rule: no retry while the page is hidden for more than 60 seconds; resume on `online` or visible (proposal).
  7. Rule: a `Retry-After` header beats the computed delay.
- **Data:** Constants above (verified). Attempt record `{captureId, attempt, nextAt, lastCode}` (proposal).
- **API and events:** Functions `shouldRetry`, `nextRetryMs`, `apiGetRetry` (exist).
- **UI:** Status list line 'Retrying in 2 seconds (attempt 2 of 5)'.
- **Repo placement:** `packages/core/src/packages/core/src/errors/index.ts (exists), apps/web/src/lib/transport-retry.ts (exists).ts` (new), tests `packages/core/tests/transport-retry.ts (exists).test.ts` (new)
- **Dependencies:** RTY-001, OFL-004
- **Acceptance:**
  - [ ] nextRetryMs gives 800, 1600, 3200, 6400, 12800, 15000 for attempts 1 to 6.
  - [ ] apiGetRetry makes exactly 2 calls on two server failures.
  - [ ] A capture upload with a client id retries up to 5 times and stops on a 400.
  - [ ] A capture upload without a client id makes 1 call.
  - [ ] Retry-After 30 overrides the delay.
- **Test plan:** Existing tests: 'retries only what can succeed' and 'caps attempts and backs off exponentially with a ceiling' (`packages/core/tests/errors.test.ts`, read). New: `apigetretry_two_calls_max`, `apigetretry_default_matches_policy`, `post_never_retried_without_client_id`, `post_with_client_id_retries_5`, `retry_after_header_wins`, `hidden_60s_pauses_retry`.
- **Sources:** `packages/core/src/errors/index.ts`, `packages/core/tests/errors.test.ts` and `apps/web/src/lib/transport-retry.ts` (read).
- **Baseline:** `[~]` the policy and a GET wrapper exist (verified); the wrapper is unused, its default conflicts with the policy, and POST retry with idempotency is `[ ]`.
- **Arabic and RTL:** No direction handling.

### RTY-003 Retry user experience
- **Parent / sub-features:** RTY-001, RTY-002.
- **What it does:** What the user sees while a capture retries, and what stays safe in the meantime.
- **Rules and edge cases:**
  1. Rule: the capture is saved locally before any request (OFL-001), so a failed upload never loses text; the recovery line for offline already promises 'nothing was lost' (verified copy) and that must be true.
  2. Rule: while retrying, the item shows 'Waiting to upload' and the next attempt time; after the last attempt it shows the error title and a Retry button when `canRetry`.
  3. Rule: a manual Retry starts a fresh count of attempts.
  4. Rule: items that failed with `validation` or `too_large` show 'Edit' instead of Retry, because retrying cannot fix them.
  5. Rule: `unauthorized` stops all uploads and shows one sign in prompt, not one per item.
  6. Rule: the status line is a polite live region and announces only state changes (queued, uploaded, failed), not each countdown tick.
  7. Rule: a bulk Retry all button retries only items whose code can retry, oldest first (OFL-003).
- **Data:** Per item `{state: queued|retrying|failed|uploaded, lastCode, attempts, nextAt}` (proposal).
- **API and events:** Events `capture.retry_scheduled`, `capture.retry_manual`, `capture.failed {code}`.
- **UI:** Status list rows, Retry all button, one sign in banner.
- **Repo placement:** `packages/core/src/apps/web capture status screen (new).ts` (new), tests `packages/core/tests/web capture status screen (new).test.ts` (new)
- **Dependencies:** RTY-002, OFL-008
- **Acceptance:**
  - [ ] An offline capture shows 'Waiting to upload' and survives a reload.
  - [ ] A 400 shows Edit, not Retry.
  - [ ] Three items failing with 401 show one banner.
  - [ ] Retry all skips validation failures.
  - [ ] The countdown is not announced every second.
- **Test plan:** Tests (new): `offline_item_survives_reload`, `validation_failure_shows_edit`, `three_401_one_banner`, `retry_all_skips_non_retryable`, `countdown_not_announced_per_tick`, `manual_retry_resets_attempts`.
- **Sources:** `packages/core/src/errors/index.ts` (read) and our design.
- **Baseline:** `[ ]` no capture status list exists; the error copy it needs exists (verified).
- **Arabic and RTL:** Status text and buttons exist in Arabic; countdown digits follow the language setting.
