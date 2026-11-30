# 16.34 Diagnostics and logs

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover local logs, redaction, sharing logs, traces, error codes and cache diagnostics. Core native work is 16.3.

### LOG-001 Local diagnostic log

- **Parent / sub-features:** LOG-000 diagnostics. Children LOG-002 to LOG-008.
- **What it does:** The app keeps a bounded local log of events and errors with no user content.
- **Rules and edge cases:**
  1. Log holds 5 MB or 7 days, whichever is smaller (proposal).
  2. Entries have time, level, area and code.
  3. No captured text, titles or URLs are written.
  4. The log is readable in settings.
  5. Clear is one action.
  6. Nothing is sent without a user action.
- **Data:** local file.
- **API and events:** none.
- **UI:** a log viewer.
- **Repo placement:** `packages/core/src/diag/log.ts` (new), tests `packages/core/tests/log.test.ts` (new)
- **Dependencies:** WNM-008, CHR-008
- **Acceptance:**
  - [ ] Bounds hold.
  - [ ] No content in log.
  - [ ] Viewer exists.
  - [ ] Nothing sent.
- **Test plan:** unit with a leak test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LOG-002 Redaction rules

- **Parent / sub-features:** LOG-001.
- **What it does:** A redaction layer strips known sensitive fields before anything is logged.
- **Rules and edge cases:**
  1. Fields on a deny list are dropped.
  2. Strings over 200 characters are cut.
  3. URLs keep host only.
  4. Ids are kept.
  5. A test logs fake content and searches the file.
  6. New fields default to dropped.
- **Data:** rules.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/diag/redact.ts` (new), tests `packages/core/tests/redact.test.ts` (new)
- **Dependencies:** LOG-001
- **Acceptance:**
  - [ ] Deny list works.
  - [ ] URLs host only.
  - [ ] Leak test passes.
  - [ ] Default drop.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LOG-003 Share logs with support

- **Parent / sub-features:** LOG-001.
- **What it does:** A user can export the redacted log and read it before sharing.
- **Rules and edge cases:**
  1. Export is a text file.
  2. A preview is shown first.
  3. Sharing uses the normal share sheet.
  4. Log lines about other users do not exist.
  5. Size is under 200 KB.
  6. No automatic upload.
- **Data:** file.
- **API and events:** none.
- **UI:** an export action.
- **Repo placement:** `packages/core/src/diag/share-log.ts` (new), tests `packages/core/tests/share-log.test.ts` (new)
- **Dependencies:** LOG-001
- **Acceptance:**
  - [ ] Preview first.
  - [ ] Under 200 KB.
  - [ ] No auto upload.
  - [ ] Text file.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LOG-004 Performance traces on request

- **Parent / sub-features:** LOG-001.
- **What it does:** A debug switch records timings for screens and sync for 10 minutes, then stops.
- **Rules and edge cases:**
  1. Off by default.
  2. Stops itself after 10 minutes.
  3. Only timings and counts.
  4. Saved into the same log.
  5. The switch says what is recorded.
  6. Never enabled by a link.
- **Data:** timing events.
- **API and events:** none.
- **UI:** a debug switch.
- **Repo placement:** `packages/core/src/diag/perf-trace.ts` (new), tests `packages/core/tests/perf-trace.test.ts` (new)
- **Dependencies:** IRQ-001
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Self stops.
  - [ ] Only timings.
  - [ ] Not link enabled.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LOG-005 Error codes catalog

- **Parent / sub-features:** LOG-001.
- **What it does:** Each error has a stable code, a plain message and a documented cause.
- **Rules and edge cases:**
  1. Codes are stable ids.
  2. Messages follow HFB-005 order.
  3. The catalog is a file used by UI and docs.
  4. Unknown errors use a generic code.
  5. Codes are not reused.
  6. A test finds undocumented codes.
- **Data:** catalog.
- **API and events:** none.
- **UI:** details link.
- **Repo placement:** `packages/core/src/diag/codes.ts` (new), tests `packages/core/tests/codes.test.ts` (new)
- **Dependencies:** HFB-005
- **Acceptance:**
  - [ ] Stable codes.
  - [ ] Catalog exists.
  - [ ] Undocumented test.
  - [ ] Not reused.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LOG-006 Sync diagnostics

- **Parent / sub-features:** LOG-001.
- **What it does:** A sync page shows last success, pending count and last error code.
- **Rules and edge cases:**
  1. Shows times in the user's zone.
  2. Pending count links to the queue.
  3. Last error shows its code and fix text.
  4. A force sync action exists.
  5. No payload data is shown.
  6. Works offline showing cached state.
- **Data:** status.
- **API and events:** none.
- **UI:** a sync page.
- **Repo placement:** `packages/core/src/diag/sync.ts` (new), tests `packages/core/tests/sync.test.ts` (new)
- **Dependencies:** ONM-003
- **Acceptance:**
  - [ ] Times shown.
  - [ ] Error fix text.
  - [ ] Force sync.
  - [ ] No payload data.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LOG-007 Storage and cache diagnostics

- **Parent / sub-features:** LOG-001.
- **What it does:** A page lists cache sizes by area with a clear cache action that never touches user data.
- **Rules and edge cases:**
  1. Areas: thumbnails, offline, search index.
  2. Sizes in MB with one decimal.
  3. Clear shows what is lost.
  4. User data is never in the list.
  5. Index rebuild is separate.
  6. Numbers refresh on open.
- **Data:** computed.
- **API and events:** none.
- **UI:** a cache page.
- **Repo placement:** `packages/core/src/diag/cache.ts` (new), tests `packages/core/tests/cache.test.ts` (new)
- **Dependencies:** CHR-003, QRY-007
- **Acceptance:**
  - [ ] Areas listed.
  - [ ] Never user data.
  - [ ] Clear explains.
  - [ ] Rebuild separate.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LOG-008 Diagnostics privacy test

- **Parent / sub-features:** LOG-001.
- **What it does:** Tests assert that logs and exports contain no user content across main flows.
- **Rules and edge cases:**
  1. Fixtures use marker strings.
  2. Flows: capture, read, ink, share.
  3. Search the log and exports for markers.
  4. Failures block merge.
  5. Test list names flows.
  6. Runs in CI.
- **Data:** tests.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/diag/privacy-test.ts` (new), tests `packages/core/tests/privacy-test.test.ts` (new)
- **Dependencies:** LOG-002, CLN-008
- **Acceptance:**
  - [ ] Markers searched.
  - [ ] Four flows.
  - [ ] Failures block.
  - [ ] CI.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
