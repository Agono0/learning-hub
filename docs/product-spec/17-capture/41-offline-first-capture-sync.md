# 17.41 Offline capture storage

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover local capture storage, quotas, conflict rules and cleanup. Core capture is 17.1 to 17.16.

### OFL-001 Local capture store
- **Parent / sub-features:** OFL-000 offline capture. Children OFL-002 to OFL-008.
- **What it does:** Captures are written to local storage first, then synced.
- **Rules and edge cases:**
  1. Write before upload.
  2. Each capture has a local id.
  3. States: local, uploading, synced, failed.
  4. State shown in text.
  5. Survives app restart.
  6. Verified sync layer is in packages/db sync (see baseline).
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/store.ts` (new), tests `packages/core/tests/store.test.ts` (new)
- **Dependencies:** FDV-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-002 Storage quota and warnings
- **Parent / sub-features:** OFL-001.
- **What it does:** The app tracks capture storage and warns at 80 percent of the quota.
- **Rules and edge cases:**
  1. Quota read from the platform where possible.
  2. Warning text names the size.
  3. Large media offered for upload first.
  4. Never deletes unsynced items.
  5. Settings show usage.
  6. Number is proposal.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/quota.ts` (new), tests `packages/core/tests/quota.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-003 Upload order and retry
- **Parent / sub-features:** OFL-001.
- **What it does:** Uploads go oldest first with small items before large media.
- **Rules and edge cases:**
  1. Backoff with jitter.
  2. Wi Fi only option for media.
  3. Pause and resume.
  4. Per item retry count.
  5. Permanent failure after rules and listed.
  6. Progress text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/order.ts` (new), tests `packages/core/tests/order.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-004 Duplicate detection on retry
- **Parent / sub-features:** OFL-001.
- **What it does:** A retry never creates a second capture.
- **Rules and edge cases:**
  1. Client id used as an idempotency key.
  2. Server returns existing id.
  3. Test with network drop at each step.
  4. Media chunks resume.
  5. Hash check at the end.
  6. Report mismatches.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/idem.ts` (new), tests `packages/core/tests/idem.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-005 Conflicts on edited captures
- **Parent / sub-features:** OFL-001.
- **What it does:** Editing a capture offline then online merges by field with last write per field.
- **Rules and edge cases:**
  1. Per field timestamps.
  2. Body text conflicts keep both with a marker.
  3. User picks in a review list.
  4. No silent drop.
  5. Conflict count shown.
  6. Tests with two devices.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/conflict.ts` (new), tests `packages/core/tests/conflict.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-006 Cleanup of synced local media
- **Parent / sub-features:** OFL-001.
- **What it does:** Synced media can be removed locally to free space with the cloud copy kept.
- **Rules and edge cases:**
  1. User action or auto after 30 days (proposal).
  2. Thumbnails stay.
  3. Re download on open.
  4. Offline need warns first.
  5. Never touches unsynced.
  6. Log of freed space.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/cleanup.ts` (new), tests `packages/core/tests/cleanup.test.ts` (new)
- **Dependencies:** OFL-002
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-007 Airplane mode drills
- **Parent / sub-features:** OFL-001.
- **What it does:** A test script runs capture flows with the network off and on.
- **Rules and edge cases:**
  1. Flows: text, photo, voice, share.
  2. Network toggled mid upload.
  3. Pass criteria listed.
  4. Run each release.
  5. Results stored in the repo docs.
  6. Device list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/drills.ts` (new), tests `packages/core/tests/drills.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFL-008 Offline capture status screen
- **Parent / sub-features:** OFL-001.
- **What it does:** One screen lists local items and states.
- **Rules and edge cases:**
  1. Filter by state.
  2. Retry all.
  3. Delete local with confirm.
  4. Count in badge.
  5. Reasons in text.
  6. Keyboard reachable.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offline/status.ts` (new), tests `packages/core/tests/status.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
