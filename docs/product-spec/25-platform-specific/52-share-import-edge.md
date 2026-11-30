# 25. Platform specific: share and import edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per share and import failure mode. File handling basics live in 20-file-handling; these entries cover share sheets, imports and everything that goes wrong with them.

### PLAT-546 Share sheet cancellation

- **Parent / sub-features:** 20-file-handling.
- **What it does:** Users canceling shares mid-flow.
- **Rules and edge cases:**
  1. Canceling a share sheet leaves zero residue: no temp files, no partial items (aligns with PLAT-252 rule) (new rule).
  2. Cancellation during generation aborts generation work immediately (new rule).
  3. Repeated cancel-and-retry cycles never degrade performance (new rule).
  4. Cancellation is indistinguishable from success in telemetry; no guilt tracking (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform share layers (`unknown`).
- **Dependencies:** 20-file-handling entries.
- **Acceptance:**
  - [ ] Cancel leaves nothing behind.
- **Test plan:** Cancel at every share stage.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-547 Oversized share payloads

- **Parent / sub-features:** PLAT-546.
- **What it does:** Shares bigger than the target can take.
- **Rules and edge cases:**
  1. Payloads over the platform share limit (unverified per platform) offer export-to-file instead (new rule).
  2. Oversized detection happens before generation to avoid wasted work (new rule).
  3. The user sees the size and the suggested alternative, not a raw failure (new rule).
  4. Clipboard shares have their own smaller limit with the same fallback (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Size notice with alternative.
- **Repo placement:** Platform share layers (`unknown`).
- **Dependencies:** PLAT-546.
- **Acceptance:**
  - [ ] Oversized shares always offer a working alternative.
- **Test plan:** Large payload shares per platform.
- **Sources:** Limits unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-548 Unsupported share types

- **Parent / sub-features:** PLAT-546.
- **What it does:** Content a target cannot accept.
- **Rules and edge cases:**
  1. The share sheet only lists targets that accept the content type (new rule).
  2. When no target exists, the sheet explains and offers export-to-file (new rule).
  3. Type conversion for sharing (for example Markdown to PDF) follows 21-print-and-pdf rules (new rule).
  4. Unknown incoming types to the app's own share target are rejected politely (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Share sheet filtering.
- **Repo placement:** Platform share layers (`unknown`).
- **Dependencies:** PLAT-546, 21-print-and-pdf entries.
- **Acceptance:**
  - [ ] No dead-end shares.
- **Test plan:** Type matrix through the share sheet.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet copy localized.

### PLAT-549 Import duplicates detection

- **Parent / sub-features:** PLAT-546.
- **What it does:** Importing the same content twice.
- **Rules and edge cases:**
  1. Imports hash content and detect exact duplicates, offering skip or import-anyway (new rule).
  2. Near-duplicates (same title, different content) import as new items with a suffix (new rule).
  3. Bulk imports summarize duplicates at the end, not one dialog per file (new rule).
  4. Duplicate detection is per vault, not per folder (new rule).
- **Data:** Content hashes.
- **API and events:** None.
- **UI:** Duplicate dialog and summary.
- **Repo placement:** Shared import layer (`unknown`).
- **Dependencies:** PLAT-546.
- **Acceptance:**
  - [ ] Double-import of one file offers skip.
- **Test plan:** Duplicate import scenarios.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Dialog localized.

### PLAT-550 Malformed import files

- **Parent / sub-features:** PLAT-549.
- **What it does:** Broken or hostile files coming in.
- **Rules and edge cases:**
  1. Malformed files fail with a per-file error naming the file, never a whole-batch abort (new rule).
  2. Import parsing is sandboxed from the vault; a bad file cannot corrupt existing data (new rule).
  3. Decompression bombs and oversized files reject at size guards (proposal 10x declared size) (new rule).
  4. Import errors log for diagnostics with file names only in the local log, never telemetry (aligns with LSYN-146) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Per-file import errors.
- **Repo placement:** Shared import layer (`unknown`).
- **Dependencies:** PLAT-549.
- **Acceptance:**
  - [ ] Hostile files never damage the vault.
- **Test plan:** Malformed corpus import.
- **Sources:** Size guard is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error strings localized.

### PLAT-551 Share and import while locked

- **Parent / sub-features:** 17-app-lock-and-protection.
- **What it does:** Share targets and imports hitting a locked app.
- **Rules and edge cases:**
  1. Incoming shares to a locked app queue behind unlock, like deep links (PLAT-540) (new rule).
  2. The share extension never shows vault content while locked (new rule).
  3. Outgoing shares require unlock; there is no share-from-lock-screen path (new rule).
  4. Queued incoming shares expire per PLAT-540 rules (new rule).
- **Data:** Queued share payloads.
- **API and events:** None.
- **UI:** Lock-routed share flow.
- **Repo placement:** Platform share layers (`unknown`).
- **Dependencies:** PLAT-540, PLAT-546.
- **Cross-references:** Overlapping but distinct: PLAT-749 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Locked shares queue without leaking.
- **Test plan:** Share to locked app.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow strings localized.

### PLAT-552 Share privacy hygiene

- **Parent / sub-features:** PLAT-546.
- **What it does:** What shared content carries along.
- **Rules and edge cases:**
  1. Shares strip app-internal metadata (IDs, sync state) unless the format needs them (new rule).
  2. Shared exports never include device names or account identifiers by default (aligns with LSYN-040 privacy) (new rule).
  3. An include-metadata option exists for workflows that need it, off by default (new rule).
  4. Share previews show exactly what will be shared before sending (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Share preview.
- **Repo placement:** Shared export layer (`unknown`).
- **Dependencies:** PLAT-546.
- **Acceptance:**
  - [ ] Default shares carry no internal metadata.
- **Test plan:** Share content inspection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Preview labels localized.

### PLAT-553 Partial import resume

- **Parent / sub-features:** PLAT-550.
- **What it does:** Interrupted bulk imports.
- **Rules and edge cases:**
  1. Interrupted imports resume per file, not per batch; completed files never re-import (new rule).
  2. A crashed import shows a resume prompt on next launch (new rule).
  3. Import progress survives app restart via a persisted manifest (new rule).
  4. Skipped and failed files list in the final summary with reasons (new rule).
- **Data:** Import manifest.
- **API and events:** None.
- **UI:** Resume prompt and summary.
- **Repo placement:** Shared import layer (`unknown`).
- **Dependencies:** PLAT-550.
- **Acceptance:**
  - [ ] Crash mid-import resumes without duplicates.
- **Test plan:** Kill mid-import, relaunch.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Summary localized.
