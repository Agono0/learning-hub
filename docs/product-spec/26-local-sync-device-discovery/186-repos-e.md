# Core contracts: db repositories E (notification center, online, palace3d, physio, power tools)

Grounded in `packages/db/src/repos/{notification-center,online,palace3d,physio,power-tools}.ts` (read this session).

### DISC-814 Notification center repository contract

- **What it does:** repos/notification-center.ts (112 lines) persists the user-managed delivery policy and the append-only notification ledger that powers the center's history feed.
- **Repo placement:** `packages/db/src/repos/notification-center.ts` over userSettings.notificationPrefs and notificationLog with core parseNotificationPrefs and notificationLogEntrySchema.
- **Rules:**
  - The policy is a single JSON column on purpose: adding channels later needs no migration, and unknown ids are dropped by the core parser.
  - getNotificationPrefs merges stored JSON with catalog defaults through the core parser; a missing settings row is created first through getOrCreateUserSettings.
  - updateNotificationPrefs parses the stored value, overlays the patch, revalidates through the core parser, and writes the merged result; partial storage stays safe regardless of caller shape.
  - logNotification validates each entry against notificationLogEntrySchema before appending; the ledger is write-only, never updated or deleted (the repo's own rule 8 reference, recorded descriptively).
  - listNotificationLog returns newest first, default cap 50 for calm.
- **Acceptance:**
  - [ ] An unknown channel id in stored JSON is dropped, not surfaced.
  - [ ] A policy patch merges and revalidates; invalid shapes never reach the column.
- **Baseline:** [x] Implemented: `packages/db/src/repos/notification-center.ts` shipped.
- **Dependencies:** PLAT-1227, DISC-449.
- **Cross-references:** PLAT-1688 is a duplicate entry for the same repository (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-517 pins the test file.
- **Notes:** JSON-over-migration is a deliberate trade: new channels ship without touching the schema.

### DISC-815 Online engagement repository contract

- **What it does:** repos/online.ts (184 lines) manages device-local online identity, online preferences, registered worker servers, and the append-only inbox.
- **Repo placement:** `packages/db/src/repos/online.ts` over onlineIdentity, onlinePrefs, onlineServers, and onlineInbox.
- **Rules:**
  - getOnlineIdentity lazily creates a default offline identity (mode offline, alias Learner, generated usr_ id) on first read; identity exists exactly once thereafter.
  - updateOnlineIdentity treats an empty or undefined-only patch as a no-op (drizzle would throw on an empty set), then re-reads the row.
  - Online prefs default to showOnLeaderboard, allowBuddyRequests, and sharePresence all true, created on first read.
  - DEFAULT_ONLINE_SERVER is the engagement worker origin constant.
  - The inbox is append-only.
- **Acceptance:**
  - [ ] First read of identity or prefs creates the documented default row.
  - [ ] An empty identity patch changes nothing and returns the current row.
- **Baseline:** [x] Implemented: `packages/db/src/repos/online.ts` shipped.
- **Dependencies:** PLAT-1126, DISC-454.
- **Notes:** Lazy default creation keeps first-run onboarding zero-touch while the row shape stays queryable.

### DISC-816 3D palace scene repository contract

- **What it does:** repos/palace3d.ts (84 lines) persists 3D spatial memory palace scenes bound to existing 2D palaces.
- **Repo placement:** `packages/db/src/repos/palace3d.ts` over palace3dScenes, palaceItems, and palaces with core SpatialLocus.
- **Rules:**
  - Scenes upsert keyed on palaceId: one scene per palace; conflict updates environment, camera start, walk path, loci, and audio flag, never a second row.
  - environmentArchetype defaults to roman_villa; audioPanningEnabled defaults to true.
  - getPalaceForScene resolves the owning 2D palace (scenes foreign-key onto palaces); a scene without its palace is unreachable by design.
  - Loci for archetype generation come from the palace's own palace_items in walk order, the item id keying the locus, so 2D and 3D share one locus list.
- **Acceptance:**
  - [ ] Re-upserting a palace scene updates the one row.
  - [ ] A scene's loci match its palace's 2D items in walk order.
- **Baseline:** [x] Implemented: `packages/db/src/repos/palace3d.ts` shipped.
- **Dependencies:** DISC-730, DISC-812.
- **Notes:** 3D is a rendering layer over the 2D palace, not a parallel structure: one locus list, two views.

### DISC-817 Physiology repository contract

- **What it does:** repos/physio.ts (187 lines) tracks sleep, exercise, caffeine, and arousal and maps them against retention and consolidation curves.
- **Repo placement:** `packages/db/src/repos/physio.ts` over physioLog with core dayKey, sleepVsRetention, exerciseNudge, caffeineCutoffAdvice, and yerkesDodsonZone.
- **Rules:**
  - Logs upsert per calendar day (YYYY-MM-DD) with a timezone-offset-aware day key; one row per day.
  - Every numeric input clamps at the boundary (the clamp helper bounds sleep, quality, minutes, hours, and arousal) before storage.
  - Insights compute through the pure core functions (sleepVsRetention, exerciseNudge, caffeineCutoffAdvice, yerkesDodsonZone); the repo gathers history and labels.
  - History lists newest first, default limit 120 bounded through rowLimit.
- **Acceptance:**
  - [ ] An out-of-range input stores its clamped value.
  - [ ] Re-logging the same day updates the row instead of duplicating it.
- **Baseline:** [x] Implemented: `packages/db/src/repos/physio.ts` shipped.
- **Dependencies:** PLAT-1031, DISC-798.
- **Notes:** The header cites Walker 2017 and Stickgold 2005 as the repo's framework notes, recorded descriptively. Pairs with the circadian repo (DISC-798).

### DISC-818 Power tools repository contract

- **What it does:** repos/power-tools.ts (428 lines) persists quick captures (inbox thoughts and external references) and card vector embeddings with similarity search.
- **Repo placement:** `packages/db/src/repos/power-tools.ts` over quickCaptures, cardEmbeddings, embeddings, and cards with core cosineSimilarity.
- **Rules:**
  - Quick captures insert with processed false; listing defaults to unprocessed only, newest first, limit 50 bounded through rowLimit.
  - markQuickCaptureProcessed reports success by affected row count.
  - Similarity is core cosineSimilarity over stored embeddings; the repo stores vectors and runs the comparison, never its own metric.
  - Deletes tombstone through pendingTombstone (DISC-461).
- **Acceptance:**
  - [ ] The inbox shows only unprocessed captures by default.
  - [ ] Marking a missing capture id returns false.
- **Baseline:** [x] Implemented: `packages/db/src/repos/power-tools.ts` shipped.
- **Dependencies:** DISC-461, PLAT-1031, PLAT-1261.
- **Cross-references:** DISC-1173 is a duplicate entry for the same repository (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-519 pins the test file.
- **Notes:** The header marks this the repo's Milestone 12 module, recorded descriptively. Embeddings come from the AI adapter surface (PLAT-1261..1264).
