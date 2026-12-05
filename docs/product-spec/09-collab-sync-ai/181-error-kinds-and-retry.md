# 09.181 Error kinds and retry

**Status:** reachable - `apps/web/src/lib/transport-retry.ts` exists and the import graph reaches it; `apps/web/tests/transport-retry.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/core/src/errors/index.ts and apps/web/src/lib/transport-retry.ts in full.

### COL-1840 Error kinds a member sees

- **Parent / sub-features:** parent COL-1700, children COL-1840.1 to COL-1840.2
- **What it does:** States the eight error kinds and their copy.
- **Rules and edge cases:**
  1. The kinds are offline, server, not found, validation, unauthorized, timeout, storage and unknown.
  2. Offline reads: You're offline, and says what was loaded is kept.
  3. Server says the server hit a problem and to wait and try again.
  4. Not found says the item does not exist or was deleted and to refresh the list.
  5. Validation says the input needs a small fix; unauthorized says to sign in again.
  6. Storage says it could not save to this device and that the current session work is safe.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast or banner.
- **Repo placement:** `packages/core/src/errors/index.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] COPY holds these texts.', '[x] all eight kinds exist.']
- **Arabic and RTL:** [x] errors/index.ts read.

### COL-1841 Which kind a failure gets

- **Parent / sub-features:** parent COL-1700, children COL-1841.1 to COL-1841.2
- **What it does:** States the order of classification.
- **Rules and edge cases:**
  1. Offline wins over everything when the browser reports no connection.
  2. Then the status: 404 not found; 401 and 403 unauthorized; 400 and 422 validation; 500 and above server; 408 timeout.
  3. Then names and messages: abort or timed out is timeout; quota or storage is storage.
  4. A failed fetch or network error while online is also offline.
  5. Anything else is unknown and keeps its message as the detail.
  6. A status such as 409 or 429 therefore falls to unknown.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast or banner.
- **Repo placement:** `packages/core/src/errors/index.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] classifyError order is read.', '[x] 409 has no case.']
- **Arabic and RTL:** [x] classifyError read.

### COL-1842 Retry rules for reads

- **Parent / sub-features:** parent COL-1700, children COL-1842.1 to COL-1842.2
- **What it does:** States when a read is tried again.
- **Rules and edge cases:**
  1. Only reads retry; send calls never do.
  2. A kind retries only when its copy says it can: offline, server, timeout, storage and unknown.
  3. Not found, validation and unauthorized never retry.
  4. The core limit is 2 attempts, so a read gets one retry.
  5. The wait before the retry is 800 ms and doubles each time, capped at 15 seconds.
  6. The wrapper default is 3 attempts, but the core check stops at 2, so the extra attempt is never used.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast or banner.
- **Repo placement:** `apps/web/src/lib/transport-retry.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] shouldRetry and nextRetryMs are read.', '[x] the wrapper default is read.']
- **Arabic and RTL:** [x] transport-retry.ts read in full.

### COL-1843 The error a read finally throws

- **Parent / sub-features:** parent COL-1700, children COL-1843.1 to COL-1843.2
- **What it does:** States the shape after retries fail.
- **Rules and edge cases:**
  1. The thrown error carries the kind, the recovery text, whether a retry can help and the detail.
  2. The title is the message.
  3. The status is copied when the last failure had one.
  4. The original failure is kept as the cause.
  5. A screen shows the title and the recovery text and a retry button only when a retry can help.
  6. A caller can set the attempt count; 1 means no retry.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast or banner.
- **Repo placement:** `apps/web/src/lib/transport-retry.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the wrapper builds this error.', '[x] attempts option is read.']
- **Arabic and RTL:** [x] transport-retry.ts read.

### COL-1844 Worker start and failure

- **Parent / sub-features:** parent COL-1700, children COL-1844.1 to COL-1844.2
- **What it does:** States the app worker life cycle.
- **Rules and edge cases:**
  1. The worker starts on first use and every call waits for its ready message.
  2. A start failure rejects all waiting calls and the failure sticks: later calls fail at once with the same error.
  3. A worker error or a message that cannot be read fails every call in flight with Hub worker failed.
  4. A failure of one request only rejects that request.
  5. The worker is stopped after a terminal failure.
  6. There is no automatic restart; the member reloads.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast or banner.
- **Repo placement:** `apps/web/src/lib/transport.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] workerPhase handling is read.', '[x] failWorker is read.']
- **Arabic and RTL:** [x] transport.ts read in full.

### COL-1845 Storage that does not survive a restart

- **Parent / sub-features:** parent COL-1700, children COL-1845.1 to COL-1845.2
- **What it does:** States the in-memory case.
- **Rules and edge cases:**
  1. The worker reports whether storage is persistent when it is ready.
  2. When it fell back to memory a warning is logged and the state is false.
  3. A screen can read the state or subscribe to it.
  4. The state is null in a browser, where the server file is always persistent.
  5. Data in memory is lost on restart, so nothing syncs from it later.
  6. On page hide the app tells the worker to close the database so the data is saved.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast or banner.
- **Repo placement:** `apps/web/src/lib/transport.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] hubStoragePersistent and the pagehide hook are read.', '[x] null outside the worker.']
- **Arabic and RTL:** [x] transport.ts read in full.
