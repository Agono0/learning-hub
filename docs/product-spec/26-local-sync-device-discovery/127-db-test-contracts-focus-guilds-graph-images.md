# Db test contracts: focus extras, focus lock, guilds, graph online, images sync meta

Grounded in `packages/db/tests/{focus-extras-repo,focus-lock-repo,guilds-repo,graph-online-repo,images-sync-meta-repo}.test.ts` (read this session).

### DISC-510 Focus extras repository contract

- **What it does:** tests/focus-extras-repo.test.ts (131 lines) pins the focus routines and distraction-apps repository: routine CRUD with steps, and the distraction-app list.
- **Repo placement:** `packages/db/tests/focus-extras-repo.test.ts` over `src/repos/focus-extras.ts`.
- **Rules:**
  - Routines: `createRoutine`, `getRoutine`, `deleteRoutine`; steps: `addRoutineStep`, `deleteRoutineStep`; steps are ordered children of a routine.
  - Distraction apps: `createDistractionApp`, `getDistractionApp`, `listDistractionApps`, `deleteDistractionApp`; the list feeds the lock-mode blocking surface (PLAT-909 family).
  - Deleting a routine removes its steps; no orphan steps survive.
  - All ids are device-unique sync-safe ids (DISC-460 doctrine).
- **Acceptance:**
  - [ ] A routine's steps come back in authored order.
  - [ ] Deleting a routine leaves zero steps.
  - [ ] The distraction-app list round-trips create/list/delete.
- **Baseline:** [x] Implemented: `packages/db/tests/focus-extras-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-511.
- **Cross-references:** Test-side pair of PLAT-1302 (canonical repository entry); DISC-1165 is a duplicate repository entry.
- **Notes:** Routines and the distraction list are the user-configured half of lock mode; the OS half is in the Tauri focus surfaces.

### DISC-511 Focus lock repository contract

- **What it does:** tests/focus-lock-repo.test.ts (400 lines) pins max-focus sessions: the hard cap, early-exit handshake, expiry, extension, and allowlists.
- **Repo placement:** `packages/db/tests/focus-lock-repo.test.ts` over `src/repos/focus-lock.ts` and `MAX_FOCUS_HARD_CAP_MINUTES` from `@learning-hub/core`.
- **Rules:**
  - Max-focus sessions are hard-capped at `MAX_FOCUS_HARD_CAP_MINUTES`; `extendMaxFocusSession` cannot push a session past the cap.
  - Early exit is a two-step handshake: `cancelMaxFocusEarlyExit` and `confirmMaxFocusEarlyExit`; an unconfirmed exit request does not end the session.
  - `closeExpiredMaxSession` closes sessions whose window has passed; `endMaxFocusSessionByReason` records why a session ended.
  - Allowlists (`createFocusAllowlist`, `deleteFocusAllowlist`) scope what remains reachable during a session; `focusAllowlists` and `focusSessions` are the tables.
- **Acceptance:**
  - [ ] Extension beyond the hard cap is refused.
  - [ ] An exit request without confirmation leaves the session running.
  - [ ] An expired session closes with its reason recorded.
- **Baseline:** [x] Implemented: `packages/db/tests/focus-lock-repo.test.ts` shipped.
- **Dependencies:** DISC-510; PLAT-909 family (Tauri focus enforcement).
- **Cross-references:** Test-side pair of DISC-1166 (canonical implementation entry).
- **Notes:** The early-exit handshake is the anti-impulse design: leaving max focus takes a deliberate confirm, and the db is where that deliberation is recorded.

### DISC-512 Guilds repository contract

- **What it does:** tests/guilds-repo.test.ts (154 lines) pins guilds: creation, membership, XP contribution, seasons, and season rewards.
- **Repo placement:** `packages/db/tests/guilds-repo.test.ts` over `src/repos/guilds.ts`.
- **Rules:**
  - `createGuild`, `joinGuild`, `getGuild`, `getMyGuildMembership`; membership is recorded in `guildMembers` and one membership row per user per guild.
  - `contributeGuildXp` and `addSeasonXp` accumulate guild and season XP; contributions are additive events, not set values.
  - Seasons: `getSeasonalProgress` reads the current season's standing; `claimSeasonReward` issues a reward once per member per season.
  - Reward claims are exactly-once; a duplicate claim is rejected or a no-op, never a double grant.
- **Acceptance:**
  - [ ] Joining twice does not duplicate membership.
  - [ ] Season XP equals the sum of contributions.
  - [ ] A second claim of the same season reward fails.
- **Baseline:** [x] Implemented: `packages/db/tests/guilds-repo.test.ts` shipped.
- **Dependencies:** DISC-460; social surfaces consume these repos.
- **Cross-references:** Test-side pair of DISC-1170 (canonical implementation entry).
- **Notes:** Exactly-once reward claims mirror the arena settlement doctrine (PLAT-1040): anything that mints value gets a replay guard.

### DISC-513 Graph online repository contract

- **What it does:** tests/graph-online-repo.test.ts (153 lines) pins the concept-graph and online-identity repository: dependency edges with cycle protection, Anki sync mappings, online identity/prefs, and inbox messages.
- **Repo placement:** `packages/db/tests/graph-online-repo.test.ts` over `src/repos/graph-online.ts`.
- **Rules:**
  - `addConceptDependency` refuses cycles with `ConceptCycleError`; the graph stays acyclic at write time, not by later repair.
  - Anki mappings: `ankiSyncMappings` and `getAnkiMappingByCard` link cards to their Anki counterparts for the importer/exporter.
  - Online identity: `getOnlineIdentity`, `getOnlinePrefs`, `getDefaultOnlineServer`; these are device-local records of the user's sync identity and preferences.
  - `addInboxMessage` records inbound online messages for later surfacing.
- **Acceptance:**
  - [ ] An edge closing a cycle raises ConceptCycleError.
  - [ ] A card's Anki mapping round-trips.
  - [ ] Identity and prefs read back as written.
- **Baseline:** [x] Implemented: `packages/db/tests/graph-online-repo.test.ts` shipped.
- **Dependencies:** DISC-460.
- **Notes:** Write-time cycle refusal keeps every downstream traversal safe; a cyclic graph would hang prerequisite walks.

### DISC-514 Images sync metadata repository contract

- **What it does:** tests/images-sync-meta-repo.test.ts (176 lines) pins the images table and its sync metadata: CRUD, filename lookup, tombstones, and backup round trip.
- **Repo placement:** `packages/db/tests/images-sync-meta-repo.test.ts` over the images repo and `src/backup.ts`.
- **Rules:**
  - Images: `createImage`, `getImage`, `getImageByFilename`, `listImages`, `deleteImage`; filename lookup exists because markdown and cards reference images by filename.
  - Deletes write tombstones (`deleteTombstone` visible in the surface); a deleted image's metadata does not resurrect through sync (DISC-461 doctrine).
  - `backupAll` includes the images table; the round trip preserves image metadata exactly.
  - Sync config (`getSyncConfig`) participates so image metadata merges follow the same device rules as other tables.
- **Acceptance:**
  - [ ] An image round-trips create/read/list by id and filename.
  - [ ] A deleted image leaves a tombstone and stays deleted after merge.
  - [ ] Backup and restore preserves image rows exactly.
- **Baseline:** [x] Implemented: `packages/db/tests/images-sync-meta-repo.test.ts` shipped.
- **Dependencies:** DISC-461, DISC-460.
- **Notes:** Image binaries may travel separately; this contract covers the metadata table that tells every device which images exist and where they belong.
