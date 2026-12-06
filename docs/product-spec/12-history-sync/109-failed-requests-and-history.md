# 12.109 Failed requests and history

**Status:** reachable - `apps/web/src/lib/transport.ts` exists and the import graph reaches it; `apps/web/tests/transport-coalescing.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 3873ff8b by reading `apps/web/src/lib/transport.ts` (962 lines: `apiGet`, `apiSend`, `apiDownload`, `fetchWithTimeout`, `expectJson`), `apps/web/src/lib/transport-retry.ts` (84 lines, GET-only), `packages/core/src/errors/index.ts` (`classifyError` and its `COPY` map), `apps/web/src/lib/read-cache.ts`, `apps/web/src/components/AppShell.tsx` (the storage warning) and `apps/web/src/components/share/` (the hosted lookup).

Read of the six entries below: the behaviour each one states mostly exists, but none of them is one test per rule, and the retry half of HIS-1155 is not in the file the entry names. They are marked `[~]` with the gap that keeps them there, not `[x]`.

### HIS-1150 A failed send leaves no history

- **Parent / sub-features:** parent HIS-1000, children HIS-1150.1 to HIS-1150.2
- **What it does:** States what a failed write records.
- **Rules and edge cases:**
  1. A send that throws records nothing on the client.
  2. A server that failed before writing leaves no row.
  3. A server that wrote and then lost the reply leaves a row the screen does not know about.
  4. Because sends are never retried, the member sees one failure and decides.
  5. Retrying by hand can add a second row for a create call.
  6. Idempotent creates are proposed for the write routes.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast.
- **Repo placement:** `apps/web/src/lib/transport.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `apiSend` (`apps/web/src/lib/transport.ts:685`) sends, parses and throws; it writes no queue row, no log row and no local record, and `SEND_METHODS` has no retry path. The retry wrapper next to it is GET-only (`apps/web/src/lib/transport-retry.ts` header: "Mutating calls (POST/PUT/PATCH/DELETE) are NEVER auto-retried"), so rule 4 holds by construction. Rule 3 (the server wrote and the reply was lost) follows from that shape and was not run. Rule 6 is still a proposal: `apiSend` sends no idempotency key, so a hand retry of a create can still add a second row. No test asserts any of the six rules.
- **Arabic and RTL:** [x] apiSend read; the lost reply case is reasoned, not run.

### HIS-1151 What a member sees after a failed read

- **Parent / sub-features:** parent HIS-1000, children HIS-1151.1 to HIS-1151.2
- **What it does:** States the visible result of read failures.
- **Rules and edge cases:**
  1. An offline read shows the offline title and says the loaded data is kept.
  2. A server failure shows the server title with the try again hint.
  3. After one retry the screen shows the last error.
  4. A deleted item shows the not found text and no retry button.
  5. History lists that fail keep their last loaded rows when the screen does so (not read per screen).
  6. The detail is available for copying when present.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast.
- **Repo placement:** `apps/web/src/lib/transport.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The words exist in `packages/core/src/errors/index.ts`: `COPY` holds a title and a recovery for every `AppErrorCode` (offline "You're offline", server "The server hit a problem", not_found "That item doesn't exist (or was deleted)", each with `canRetry`), and `classifyError` picks one from the status, the error name or the message. `apiGetRetry` throws the last failure with that classification attached, which is rule 3. Rule 5 (a failed list keeps its last rows) is per screen and was not read. No per-rule test.
- **Arabic and RTL:** [~] errors read; each screen was not.

### HIS-1152 History across a restart in memory mode

- **Parent / sub-features:** parent HIS-1000, children HIS-1152.1 to HIS-1152.2
- **What it does:** States the loss case.
- **Rules and edge cases:**
  1. With in-memory storage, a version history, a sync log and a trash entry vanish at restart.
  2. The warning is only a console line; the interface can subscribe to the state.
  3. A screen that shows a banner for this is proposed.
  4. A backup file saved before the restart can restore the data.
  5. A merge from a backup then adds the rows back.
  6. A browser build does not have this case.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast.
- **Repo placement:** `apps/web/src/lib/transport.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `hubStoragePersistent()` and `onHubStoragePersistence` are in `apps/web/src/lib/transport.ts:299` and report null until the worker is ready, false when it fell back to memory. The banner this entry proposed as future work exists: `apps/web/src/components/AppShell.tsx:713` subscribes and renders a warning when the value is false, so rule 3 is built. Rules 4 and 5 (a backup saved before the restart restores the rows; a merge adds them back) rest on `mergeBackup` in `packages/db/src/sync.ts` and were not run here. No test asserts the six rules as one case each.
- **Arabic and RTL:** [~] hubStoragePersistent callers were not read.

### HIS-1153 Backup download as a history source

- **Parent / sub-features:** parent HIS-1000, children HIS-1153.1 to HIS-1153.2
- **What it does:** States what the download keeps.
- **Rules and edge cases:**
  1. A backup file is saved through the download helper.
  2. The file name comes from the server header.
  3. A cancelled save leaves no file and no error.
  4. A failed download throws the shared error and no file is written.
  5. The saved path is returned in the app only.
  6. Nothing records that a backup was made (proposal: a log row).
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast.
- **Repo placement:** `apps/web/src/lib/transport.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `apiDownload` (`apps/web/src/lib/transport.ts:877`) fetches the bytes, takes the name from `content-disposition` and falls back to `fallbackName`, returns null when the save dialog is cancelled (Tauri) and `''` in the browser, and writes no log row anywhere. Rules 1 to 5 are read in that function; rule 6 (nothing records that a backup was made) is still a proposal. No test asserts a rule.
- **Arabic and RTL:** [x] apiDownload read.

### HIS-1154 Hosted lookup 404 in the channel detail page

- **Parent / sub-features:** parent HIS-1000, children HIS-1154.1 to HIS-1154.2
- **What it does:** Re-states the failed lookup with the transport read.
- **Rules and edge cases:**
  1. A 404 from the host lookup throws HubApiError with the status 404.
  2. The page catches every error and goes on to the local store.
  3. So a missing hosted channel and a down server look the same to the member.
  4. The page shows the local copy if there is one.
  5. With none, the page shows its not found text.
  6. No retry runs on this path.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast.
- **Repo placement:** `apps/web/src/lib/transport.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `expectJson` and `throwForStatus` build one `HubApiError` for both transports, so a 404 arrives as an error with `status: 404` and no separate not-found value (rule 1). The hosted lookup catches it and falls back to the local store in the share panels (`apps/web/src/components/share/HostingPanel.tsx`, `CollectionsPanel.tsx`), which is rules 2 and 4. Rule 3 (a missing channel and a down server look the same) is a consequence of that catch and was not run; rule 6 (no retry on this path) holds because nothing here calls `apiGetRetry`. No test asserts a rule.
- **Arabic and RTL:** [x] detail page and transport read; COL-1772 is corrected to match.

### HIS-1155 Reads and writes treated differently

- **Parent / sub-features:** parent HIS-1000, children HIS-1155.1 to HIS-1155.2
- **What it does:** States the split in one place.
- **Rules and edge cases:**
  1. Reads retry once on offline, server, timeout or unknown failures.
  2. Writes never retry.
  3. History is mostly written, so a failed write is shown once and left to the member.
  4. A failed read can recover by itself.
  5. This split is stated in the file header and followed by the code.
  6. A queue for writes that failed offline is proposed, with ids to avoid double rows.
- **Data:** none.
- **API and events:** UI network seam.
- **UI:** error toast.
- **Repo placement:** `apps/web/src/lib/transport.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The split exists, but not in the file this entry names. Reads retry through `apiGetRetry` in `apps/web/src/lib/transport-retry.ts`: at most `RETRY_MAX_ATTEMPTS` (2) attempts, `shouldRetry` only for offline, server, timeout and unknown failures, exponential backoff from `@learning-hub/core/errors`. Writes never retry: `apiSend` has no retry path and `transport-retry.ts` is GET-only, so rules 1 to 4 hold. Rule 5 is now false as written: the header of `transport.ts` no longer states the split, `transport-retry.ts` does. Rule 6 is half built: `packages/core/src/pages/offline-queue.ts` queues page edits with a monotonic `seq`, sends one change per page and keeps a rejected row with its reason, but there is no idempotency key, so a create retried by hand can still double. `apps/web/tests/transport-retry.test.ts` covers the read half only.
- **Arabic and RTL:** [x] both files read.
