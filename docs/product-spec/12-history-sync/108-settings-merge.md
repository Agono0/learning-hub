# 12.108 Settings merge

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading the user_settings block of mergeBackup and aiSettingsOverlay. Streak merge rules are in HIS-890 to HIS-895 and are not repeated here.

### HIS-1140 Settings from another device

- **Parent / sub-features:** parent HIS-1000, children HIS-1140.1 to HIS-1140.2
- **What it does:** States how a merged settings row is chosen.
- **Rules and edge cases:**
  1. User settings is one row; the incoming row wins only when its updated time is later than the local one.
  2. An older or equal incoming row changes nothing.
  3. When no local row exists the incoming row is inserted.
  4. The row id falls back to default when the incoming row has none.
  5. The winner is whole row, not field by field.
  6. The merge counts a win as one updated row.
- **Data:** user_settings and streaks rows.
- **API and events:** merge of a backup file.
- **UI:** settings screen and streak display.
- **Repo placement:** `packages/db/src/sync.ts, packages/db/src/backup.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the two singleton blocks.
  - [ ] AI fields stay local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the later time rule is in the block.', '[x] ties keep the local row.']
- **Arabic and RTL:** [x] user_settings block read.

### HIS-1141 AI settings never come from another device

- **Parent / sub-features:** parent HIS-1000, children HIS-1141.1 to HIS-1141.2
- **What it does:** States the AI overlay on settings.
- **Rules and edge cases:**
  1. On every settings merge the provider, model, base url, key and headers are written from the local row.
  2. A local key therefore stays pinned to its own endpoint.
  3. A device with no local row gets the defaults: provider none, everything else empty.
  4. An incoming key or header is never stored.
  5. The file header lists the key and headers as never leaving the device.
  6. A member sets AI up once per device.
- **Data:** user_settings and streaks rows.
- **API and events:** merge of a backup file.
- **UI:** settings screen and streak display.
- **Repo placement:** `packages/db/src/sync.ts, packages/db/src/backup.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the two singleton blocks.
  - [ ] AI fields stay local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] aiSettingsOverlay is applied on both paths.', '[x] defaults are provider none.']
- **Arabic and RTL:** [x] backup.ts overlay read.
