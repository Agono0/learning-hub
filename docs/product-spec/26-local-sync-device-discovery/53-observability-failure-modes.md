# 26. Local sync: observability failure modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per observability failure mode. The observability spec lives in 15-observability and 31-debug-and-telemetry; these entries cover when logging and telemetry themselves fail.

### LSYN-143 Telemetry buffer overflow

- **Parent / sub-features:** 31-debug-and-telemetry.
- **What it does:** When telemetry arrives faster than it drains.
- **Rules and edge cases:**
  1. The in-memory telemetry buffer caps at 1000 events (proposal); overflow drops oldest (new rule).
  2. Overflow itself records a single overflow event with the dropped count (new rule).
  3. Overflow never blocks or slows sync paths; telemetry is best-effort (new rule).
  4. Buffer state appears in the diagnostics bundle (new rule).
- **Data:** Bounded buffer.
- **API and events:** Overflow event.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** 31-debug-and-telemetry entries.
- **Acceptance:**
  - [ ] Floods drop old events without impacting sync.
- **Test plan:** Telemetry flood rig.
- **Sources:** Cap is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-144 Telemetry opt-out mid-session

- **Parent / sub-features:** LSYN-143.
- **What it does:** Opting out while things are in flight.
- **Rules and edge cases:**
  1. Opt-out stops new telemetry immediately and purges the unsent buffer (new rule).
  2. In-flight sends complete or abort; nothing sends after acknowledgment (new rule).
  3. Opt-out is per install and persists across restarts (new rule).
  4. Observability needed for support shifts to on-demand diagnostics export instead (aligns with 15-observability) (new rule).
- **Data:** Opt-out flag.
- **API and events:** None.
- **UI:** Settings toggle.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** LSYN-143.
- **Acceptance:**
  - [ ] Nothing sends after opt-out.
- **Test plan:** Opt-out mid-stream.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toggle strings localized.

### LSYN-145 Log rotation and disk bounds

- **Parent / sub-features:** LSYN-143.
- **What it does:** Keeping logs from eating the disk.
- **Rules and edge cases:**
  1. Logs rotate at 10 MB (proposal) keeping 3 generations (proposal) (new rule).
  2. Rotation is atomic; a crash mid-rotation never loses the current log (new rule).
  3. Total log footprint caps at rotation size times generations, verified in tests (new rule).
  4. Storage pressure (LSYN-096) may trim generations early (new rule).
- **Data:** Rotated log files.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** LSYN-096, LSYN-143.
- **Acceptance:**
  - [ ] Log footprint never exceeds the cap.
- **Test plan:** Long-run log growth.
- **Sources:** Sizes are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-146 PII redaction failures

- **Parent / sub-features:** LSYN-143.
- **What it does:** Making sure redaction actually redacts.
- **Rules and edge cases:**
  1. Redaction runs at log-write time, not at export time (new rule).
  2. The redactor handles paths, names, addresses and identifiers per the LSYN-040 privacy rules (new rule).
  3. A redaction regression is release-blocking; the test suite includes a PII canary corpus (new rule).
  4. Redaction failures found in the wild trigger a retroactive purge process (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** LSYN-040, LSYN-143.
- **Acceptance:**
  - [ ] Canary corpus passes on every build.
- **Test plan:** PII canary suite.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Canary corpus includes Arabic strings.

### LSYN-147 Offline diagnostics queue

- **Parent / sub-features:** LSYN-143.
- **What it does:** Diagnostics when there is no internet.
- **Rules and edge cases:**
  1. Telemetry and reports queue locally while offline (new rule).
  2. The queue caps at 7 days (proposal) or 1000 events (proposal), whichever first; overflow drops oldest (new rule).
  3. Queued data sends on next connectivity, respecting metered rules (LSYN-080) (new rule).
  4. The queue is encrypted at rest with device keys (new rule).
- **Data:** Queued events.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** LSYN-080, LSYN-143.
- **Acceptance:**
  - [ ] Offline queues bound and send later.
- **Test plan:** Offline soak then reconnect.
- **Sources:** Bounds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-148 Clock skew in logs

- **Parent / sub-features:** LSYN-084.
- **What it does:** Trustworthy timestamps when the clock is wrong.
- **Rules and edge cases:**
  1. Log lines carry both wall time and monotonic sequence numbers (new rule).
  2. Wall-clock jumps annotate the log with the detected jump (aligns with LSYN-085) (new rule).
  3. Diagnostics tooling sorts by sequence, not wall time, when skew is flagged (new rule).
  4. Peer-relative timing uses the skew estimate from DISC-090 where available (new rule).
- **Data:** Sequence numbers.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** DISC-090, LSYN-084, LSYN-085.
- **Acceptance:**
  - [ ] Skewed logs still reconstruct order.
- **Test plan:** Clock jump during logged activity.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-149 Runtime log level changes

- **Parent / sub-features:** LSYN-143.
- **What it does:** Turning up logging for support.
- **Rules and edge cases:**
  1. Verbose logging enables at runtime from developer options (folder 25, 37-developer-options) without restart (new rule).
  2. Verbose mode auto-expires after 24 hours (proposal) to avoid forgotten overhead (new rule).
  3. Verbose logs follow the same redaction rules (LSYN-146); verbosity never un-redacts (new rule).
  4. Verbose mode state shows in the diagnostics bundle (new rule).
- **Data:** Log level state.
- **API and events:** None.
- **UI:** Developer options toggle.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** LSYN-143, LSYN-146.
- **Acceptance:**
  - [ ] Verbose mode expires and stays redacted.
- **Test plan:** Toggle, wait, verify expiry.
- **Sources:** Expiry is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toggle strings localized.

### LSYN-150 Telemetry endpoint unreachable

- **Parent / sub-features:** LSYN-147.
- **What it does:** When the collection endpoint is down or blocked.
- **Rules and edge cases:**
  1. Unreachable endpoints queue per LSYN-147 with backoff per LSYN-083 (new rule).
  2. Persistent failure (proposal 7 days) disables sending silently until the next app update (new rule).
  3. Telemetry failure never surfaces to the user; it is invisible by design (new rule).
  4. Blocked-by-policy networks count as unreachable, not errors (new rule).
- **Data:** Failure state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** LSYN-083, LSYN-147.
- **Acceptance:**
  - [ ] Endpoint failure is silent and bounded.
- **Test plan:** Blackhole endpoint simulation.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
