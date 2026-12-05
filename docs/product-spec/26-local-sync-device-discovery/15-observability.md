# 26. Local sync: observability and support

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per diagnostic surface. All diagnostics redact per DISC-016; these entries add what is captured and how support uses it.

### LSYN-039 Discovery event log

- **Parent / sub-features:** DISC-016.
- **What it does:** The local ring-buffer log of discovery events for support.
- **Rules and edge cases:**
  1. Records: probe results, resolve events, pair and unpair, session start and end with stage outcomes, error stages with codes (new rule list).
  2. Ring buffer holds proposal 500 events per device; oldest drop first; the buffer lives in the log directory per platform (PLAT-160 through PLAT-165).
  3. Every line is redacted per DISC-016 before write: no names, IPs, identifiers.
  4. The log is plain text, one JSON object per line, so support can read it without tooling (new rule).
- **Data:** Log files per platform paths.
- **API and events:** None.
- **UI:** None directly; exported via LSYN-040.
- **Repo placement:** `packages/core/src/discovery/diagnostics.ts` (`new`).
- **Dependencies:** DISC-016.
- **Acceptance:**
  - [ ] Log lines contain no names, IPs or identifiers.
  - [ ] Buffer caps at its limit and drops oldest.
- **Test plan:** Redaction audit test; buffer cap test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Log lines stay English.

### LSYN-040 Diagnostics export

- **Parent / sub-features:** LSYN-039.
- **What it does:** The user-initiated export of local sync diagnostics for support.
- **Rules and edge cases:**
  1. Export bundles the discovery log, the current settings values (excluding keys and secrets), and the trusted-peer count, never the peer list itself (new rule).
  2. The export shows a preview of exactly what will be included before sharing (new rule).
  3. Export is a file the user shares themselves; the app never uploads diagnostics automatically (new rule).
  4. Export file name carries the app version and date, no device identifiers.
- **Data:** Assembled at export time; nothing extra persisted.
- **API and events:** None.
- **UI:** Export action with preview.
- **Repo placement:** `packages/core/src/discovery/diagnostics.ts` (`new`).
- **Dependencies:** LSYN-039, DISC-016.
- **Acceptance:**
  - [ ] Preview matches the exported bytes.
  - [ ] No automatic upload path exists.
- **Test plan:** Export content audit test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Preview UI localized.

### LSYN-041 Sync health metrics

- **Parent / sub-features:** LSYN-020.
- **What it does:** Per-device counters used to judge whether local sync is healthy.
- **Rules and edge cases:**
  1. Counters: sessions started, completed, failed by stage, bytes transferred, average session duration, merge conflicts surfaced (new rule list).
  2. Counters are per device, in memory plus a daily rollup row; they never leave the device except inside a user-initiated diagnostics export (LSYN-040).
  3. Counters carry no peer identity; failures by stage use stage names only.
  4. The settings section shows a compact health line (last successful sync age, failure count this week) per LSYN-038 (new rule).
- **Data:** Rollup rows in a local table (new migration, number assigned at implementation).
- **API and events:** None external.
- **UI:** Health line in settings.
- **Repo placement:** `packages/core/src/local-sync/metrics.ts` (`new`).
- **Dependencies:** LSYN-020, LSYN-040.
- **Acceptance:**
  - [ ] Counters contain no peer identity.
  - [ ] Health line reflects the counters.
- **Test plan:** Counter unit tests; privacy audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Health line localized.
