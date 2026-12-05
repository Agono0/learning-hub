# 12.109 Failed requests and history

**Status:** reachable - `apps/web/src/lib/transport.ts` exists and the import graph reaches it; `apps/web/tests/transport-coalescing.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading the transport, the error taxonomy and the retry wrapper.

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
- **Baseline:** [ ] ['[x] no retry is in apiSend.', '[x] the lost reply case follows.']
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
- **Baseline:** [ ] ['[x] copy and rules are read.', '[~] per screen behavior was not read.']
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
- **Baseline:** [ ] ['[x] the state and the console line are read.', '[x] no banner use is checked by search of the caller list only.']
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
- **Baseline:** [ ] ['[x] apiDownload is read.', '[x] no log row is written by it.']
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
- **Baseline:** [ ] ['[x] the catch and the transport are both read.', '[x] 404 is an error in expectJson.']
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
- **Baseline:** [ ] ['[x] header and code agree.', '[x] no queue exists in the file.']
- **Arabic and RTL:** [x] both files read.
