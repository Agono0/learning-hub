# 16.71 Offline use across the app

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what works offline in each area and how the interface says so. Core accessibility is 16.1.

### OFS-001 Offline capability table
- **Parent / sub-features:** OFS-000 offline use. Children OFS-002 to OFS-008.
- **What it does:** A table lists each feature as full, limited or unavailable offline.
- **Rules and edge cases:**
  1. All features listed.
  2. Reasons for limits.
  3. Shown in help.
  4. Updated per release.
  5. Both languages.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/table.ts` (new), tests `packages/core/tests/table.test.ts` (new)
- **Dependencies:** HLD-002
- **Acceptance:**
  - [ ] Every feature has a row.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-002 Offline reader
- **Parent / sub-features:** OFS-001.
- **What it does:** Downloaded documents open and annotate offline.
- **Rules and edge cases:**
  1. Download state shown.
  2. Annotations queue.
  3. Search local.
  4. Space use shown.
  5. Remove download.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/reader.ts` (new), tests `packages/core/tests/reader.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Annotate offline works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-003 Offline search
- **Parent / sub-features:** OFS-001.
- **What it does:** Local search covers titles, notes and extracted text.
- **Rules and edge cases:**
  1. Local index.
  2. Index state shown.
  3. Rebuild.
  4. Size cap.
  5. Arabic normalization.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** OFS-001
- **Acceptance:**
  - [ ] Index state shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-004 Offline downloads manager
- **Parent / sub-features:** OFS-001.
- **What it does:** One screen shows downloaded items with sizes and actions.
- **Rules and edge cases:**
  1. Sort by size.
  2. Remove many.
  3. Download again.
  4. Wi Fi only option.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/downloads.ts` (new), tests `packages/core/tests/downloads.test.ts` (new)
- **Dependencies:** OFS-002
- **Acceptance:**
  - [ ] Remove many works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-005 Stale data labels
- **Parent / sub-features:** OFS-001.
- **What it does:** Data last updated times show where it may be old.
- **Rules and edge cases:**
  1. Time in text.
  2. Refresh.
  3. Offline label.
  4. No guessing.
  5. Zone.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/stale.ts` (new), tests `packages/core/tests/stale.test.ts` (new)
- **Dependencies:** OFS-001
- **Acceptance:**
  - [ ] Time shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-006 Offline errors
- **Parent / sub-features:** OFS-001.
- **What it does:** Actions needing a network explain and queue when possible.
- **Rules and edge cases:**
  1. Queue or refuse clearly.
  2. Reason.
  3. Retry on reconnect.
  4. Count.
  5. Announce.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** HLD-002
- **Acceptance:**
  - [ ] Clear refusal text.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-007 Reconnect behavior
- **Parent / sub-features:** OFS-001.
- **What it does:** On reconnect the app syncs in a calm order with a short summary.
- **Rules and edge cases:**
  1. Order rules.
  2. Summary toast.
  3. Conflicts listed.
  4. Battery respect.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/reconnect.ts` (new), tests `packages/core/tests/reconnect.test.ts` (new)
- **Dependencies:** OFL-003
- **Acceptance:**
  - [ ] Summary shown.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-008 Offline tests
- **Parent / sub-features:** OFS-001.
- **What it does:** Tests with network off for each table row.
- **Rules and edge cases:**
  1. Row by row.
  2. Airplane mode script.
  3. Queue checks.
  4. Messages.
  5. CI where possible.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** OFS-001
- **Acceptance:**
  - [ ] Rows tested.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
