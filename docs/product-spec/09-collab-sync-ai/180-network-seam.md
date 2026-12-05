# 09.180 The network seam

**Status:** reachable - `apps/web/src/lib/transport.ts` exists and the import graph reaches it; `apps/web/tests/transport-coalescing.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading apps/web/src/lib/transport.ts in full.

### COL-1830 One error for every failed request

- **Parent / sub-features:** parent COL-1700, children COL-1830.1 to COL-1830.2
- **What it does:** States how a non success response becomes an error.
- **Rules and edge cases:**
  1. Any status outside 200 to 299 throws HubApiError with the status.
  2. The message is the error field of the JSON body; if absent, the message field; if absent, Request failed followed by the status in brackets.
  3. A detail field is kept on the error; a text detail is added to the message after a colon.
  4. A body that is not JSON becomes the first 300 characters of the text as the message.
  5. An empty body gives the status message.
  6. The browser path and the app worker path build the same error.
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
- **Baseline:** [ ] ['[x] throwForStatus holds all of these.', '[x] both paths call it.']
- **Arabic and RTL:** [x] transport.ts read in full.

### COL-1831 Two ways to reach the same routes

- **Parent / sub-features:** parent COL-1700, children COL-1831.1 to COL-1831.2
- **What it does:** States the browser path and the app path.
- **Rules and edge cases:**
  1. In a browser the calls are plain fetch to the same relative api paths.
  2. In the desktop app, or in a build of the static export target, the calls go to a worker that holds the database.
  3. The same bundle can run in plain Chromium for tests when the static target is set.
  4. Calls carry the path and the query separately to the worker.
  5. Bodies are turned to text before they cross, so the handlers see the same request.
  6. Upload files cross as transferred buffers.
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
- **Baseline:** [ ] ['[x] usesHubWorker is read.', '[x] splitPath and serialization are read.']
- **Arabic and RTL:** [x] transport.ts read in full.

### COL-1832 Send calls and their methods

- **Parent / sub-features:** parent COL-1700, children COL-1832.1 to COL-1832.2
- **What it does:** States what the send helper accepts.
- **Rules and edge cases:**
  1. The send helper accepts POST, PUT, PATCH and DELETE only; any other method throws at once.
  2. A JSON body is optional; with none, no content type is sent in the browser.
  3. The result is the parsed JSON; an empty body gives nothing back.
  4. A network failure throws the fetch error unchanged, not a HubApiError.
  5. A send call is never retried by this helper.
  6. A sync, a subscribe and a decide all go through this call.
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
- **Baseline:** [ ] ['[x] the method list and the body rule are read.', '[x] the fetch failure path is plain.']
- **Arabic and RTL:** [x] apiSend read.

### COL-1833 Streams from the AI chat

- **Parent / sub-features:** parent COL-1700, children COL-1833.1 to COL-1833.2
- **What it does:** States how a streamed reply is read.
- **Rules and edge cases:**
  1. A stream call posts JSON and hands decoded text pieces to the caller as they arrive.
  2. The x-session-id header, when present, goes to the optional session callback.
  3. A non success status throws the shared error before any piece is read.
  4. A response with no body throws no stream body.
  5. In the app, a complete reply to a stream request is treated as one piece when ok, and as an error when not.
  6. The stream is not resumed after a cut.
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
- **Baseline:** [ ] ['[x] both paths are read.', '[x] the app path handles a failed handler.']
- **Arabic and RTL:** [x] apiStream and the worker handler read.

### COL-1834 Saving a file from an api route

- **Parent / sub-features:** parent COL-1700, children COL-1834.1 to COL-1834.2
- **What it does:** States how a download is saved.
- **Rules and edge cases:**
  1. The file name comes from the content-disposition header, else the fallback name given.
  2. A non success status throws the shared error.
  3. In a browser the file is saved through a temporary link and the result is an empty string.
  4. In the app a save dialog opens and the file is written to the chosen path.
  5. If the member cancels the dialog the result is null and nothing is written.
  6. The result is the saved path in the app.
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
- **Baseline:** [ ] ['[x] apiDownload and expectBytes are read.', '[x] cancel returns null.']
- **Arabic and RTL:** [x] apiDownload read.

### COL-1835 Raw response access

- **Parent / sub-features:** parent COL-1700, children COL-1835.1 to COL-1835.2
- **What it does:** States the escape hatch for odd calls.
- **Rules and edge cases:**
  1. The raw helper returns a real Response in both modes.
  2. In the app the Response is built from the worker reply: status, headers and body.
  3. A request with a body, or a method other than GET, collects stream pieces into the body.
  4. A GET with no body is not streamed.
  5. A binary reply is used as bytes when the text is empty.
  6. It does not throw for a non success status; the caller checks ok.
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
- **Baseline:** [ ] ['[x] hubFetch is read.', '[x] the browser path is a plain fetch.']
- **Arabic and RTL:** [x] hubFetch read.
