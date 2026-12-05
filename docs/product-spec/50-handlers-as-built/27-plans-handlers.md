# 50.27 Plans and entitlement handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/plans/**` (route headers cite ENT-001..005, LIM-001, DGL-001..003 and BIL-002 from spec 15.2/15.10/15.15, cross-owner; folder 19 owns the PLN entry ids, so this file uses PLE). No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### PLE-101 The resolved entitlement set

- **Parent / sub-features:** PLE (plans handlers). Children: PLE-102..107.
- **What it does:** `GET /api/plans/current` returns the resolved entitlement set every check reads.
- **Rules and edge cases:**
  1. The response carries the SET (limits, features, restricted flags, warnings), never only a plan name (ENT-002 rule 2), plus the resolution source: fresh, cached, grace or fallback-free, so the UI can say how current the answer is.
  2. Active grants and restrictions ride along with their reasons for the admin panel (rules 6 and 7), plus `hadTrial`, `resolvedAt` and the cache window in seconds.
- **Data:** reads the entitlement resolution inputs.
- **API and events:** `GET /api/plans/current`. No events.
- **UI:** the plan badge and the admin panel.
- **Repo placement:** `apps/web/src/server/handlers/plans/current/route.ts`; `resolveWorkspaceEntitlements` in `packages/db`; `RESOLVE_CACHE_WINDOW_SECONDS` in `packages/core/plans`.
- **Dependencies:** every other PLE entry reads the same resolution.
- **Acceptance:**
  - [ ] The source field always names one of the four resolution kinds.
- **Test plan:** handler test for the response shape.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### PLE-102 The typed limit table

- **Parent / sub-features:** PLE. Parent PLE-101.
- **What it does:** `GET /api/plans/limits` serves the limit table itself: values, units, behaviors, the table version and the retired keys.
- **Rules and edge cases:**
  1. App and server read the same table (ENT-001 rule 3); this route is how the app gets it.
  2. Values serialize with the named `unlimited` sentinel so a JSON round trip never turns Infinity into null (rule 7).
  3. The response names the table version every audit row references (rule 9), the retired keys that still resolve (rule 4), and the recorded limit changes.
- **Data:** reads the core table and the limit change log.
- **API and events:** `GET /api/plans/limits`. No events.
- **UI:** the limits screen.
- **Repo placement:** `apps/web/src/server/handlers/plans/limits/route.ts`; `LIMITS`, `LIMIT_TABLE_VERSION`, `RETIRED_LIMITS`, `serializeLimitValue` in `packages/core/plans`; `listLimitChanges` in `packages/db`.
- **Dependencies:** PLE-103.
- **Acceptance:**
  - [ ] An unlimited value survives a JSON round trip as the sentinel, never null.
- **Test plan:** handler test for the sentinel serialization.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### PLE-103 The versioned limit history

- **Parent / sub-features:** PLE. Sibling PLE-102.
- **What it does:** `GET /api/plans/limits/history` returns the versioned value history of the limit table, narrowed by `?key=` or covering every versioned key.
- **Rules and edge cases:**
  1. Each row names its effective dates, so "what was the limit on this date" has a plain answer (LIM-001 rule 9).
  2. Values use the same sentinel serialization as PLE-102 (ENT-001 rule 7).
  3. An open version closes through `closeOpenVersion` before serialization.
- **Data:** reads limit versions.
- **API and events:** `GET /api/plans/limits/history?key=`. No events.
- **UI:** support and admin tooling.
- **Repo placement:** `apps/web/src/server/handlers/plans/limits/history/route.ts`; `listLimitVersions`, `listVersionedLimitKeys` in `packages/db`; `closeOpenVersion`, `serializeVersion` in `packages/core/plans`.
- **Dependencies:** PLE-102.
- **Acceptance:**
  - [ ] An unknown key returns an empty versions list, not an error.
- **Test plan:** handler test for the key filter.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### PLE-104 Over-limit state and the ways out

- **Parent / sub-features:** PLE. Parent PLE-101.
- **What it does:** `GET /api/plans/over-limit` computes the current over-limit state and the ways out of each area.
- **Rules and edge cases:**
  1. Computed per request from the same limit table and meter counts the refusals use (DGL-001 rule 1); only entered/cleared events are stored.
  2. `waysOut` is computed with `archiveCounts: false`: archiving notes does not free hosted storage, and the banner says which (rule 3).
  3. The response carries the stated clear window so the banner can say how long a fix takes to show (DGL-003 rule 4), the latest recorded event for support questions (rule 5), and a retention note: retention keeps running while over limit.
  4. The hosted route shape (`/api/workspaces/:id/over-limit`) lands with membership; the local app has one workspace.
- **Data:** reads entitlements, usage meters and the over-limit event log.
- **API and events:** `GET /api/plans/over-limit`. No events.
- **UI:** the over-limit banner.
- **Repo placement:** `apps/web/src/server/handlers/plans/over-limit/route.ts`; `computeOverLimitAreas`, `waysOut`, `OVER_LIMIT_CLEAR_WINDOW_SECONDS` in `packages/core/entitlements`; `latestOverLimitEvent` in `packages/db`; `currentUsageByLimit` in `apps/web/src/server/usage-readings.ts`.
- **Dependencies:** PLE-101.
- **Acceptance:**
  - [ ] Archiving never appears as a way out of a storage limit.
- **Test plan:** handler test with a seeded over-limit area.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### PLE-105 The downgrade preview sheet

- **Parent / sub-features:** PLE. Parent PLE-101.
- **What it does:** `GET /api/plans/downgrade-preview?to=<plan>` returns the sheet an owner reviews before downgrading.
- **Rules and edge cases:**
  1. `to` must be one of the core plan ids, else 400 naming the valid values.
  2. Each constrained area shows current usage, the new limit and the difference, in a stated order, plus what stops and what stays (DGL-002).
  3. The preview is computed from usage at the moment it is shown (rule 6); `generatedAt` lets the confirm step detect moved usage and show the sheet again.
  4. It is a GET and changes nothing: the confirm step is the billing path (BIL-002), which does not exist yet.
  5. With no billing periods in the tree, `effective` states the local truth (applies within the resolve cache window) rather than inventing a period end.
- **Data:** reads entitlements and usage.
- **API and events:** `GET /api/plans/downgrade-preview?to=`. No events.
- **UI:** the downgrade sheet.
- **Repo placement:** `apps/web/src/server/handlers/plans/downgrade-preview/route.ts`; `buildDowngradePreview` in `packages/core/entitlements`; `PLAN_IDS` in `packages/core/plans`.
- **Dependencies:** PLE-104.
- **Acceptance:**
  - [ ] Repeated previews write nothing.
- **Test plan:** handler tests for the plan validation and the sheet order.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### PLE-106 The billable seat count

- **Parent / sub-features:** PLE. Parent PLE-101.
- **What it does:** `GET /api/plans/seats` returns the billable seat count with its breakdown.
- **Rules and edge cases:**
  1. The count comes from the one core counting function (ENT-004 rule 1), and every response stores a snapshot with the breakdown behind it, so the count and breakdown can never disagree later (rule 8).
  2. No membership table exists yet: the only subject is the local owner, and the response says so in `scope: 'local-owner-only'` with a re-basing note, instead of pretending a roster exists.
- **Data:** writes a seat snapshot per read.
- **API and events:** `GET /api/plans/seats`. No events.
- **UI:** the plan screen.
- **Repo placement:** `apps/web/src/server/handlers/plans/seats/route.ts`; `snapshotSeats` in `packages/db`; `countSeats` in `packages/core/plans`.
- **Dependencies:** ADM-101 (the future roster source).
- **Acceptance:**
  - [ ] The snapshot stored matches the response sent.
- **Test plan:** handler test for the snapshot write.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### PLE-107 Starting a trial

- **Parent / sub-features:** PLE. Parent PLE-101.
- **What it does:** `POST /api/plans/trial` starts a trial as a server decision with an audit record.
- **Rules and edge cases:**
  1. The grants this writes carry the author and the reason (ENT-005 rule 5); `requestedBy` defaults to `local`.
  2. A second trial is refused by default: the route answers 409 with the repo's reason. A support override needs `supportOverride: { author, reason }` in the body (rule 4).
  3. The response carries the end date so it is visible from day one (rule 2), the trial length in seconds, and the granted feature keys.
- **Data:** writes grant rows and the audit record.
- **API and events:** `POST /api/plans/trial`. No events.
- **UI:** the upgrade screen.
- **Repo placement:** `apps/web/src/server/handlers/plans/trial/route.ts`; `startTrial` in `packages/db`; `trialLengthSeconds` in `packages/core/plans`.
- **Dependencies:** PLE-101.
- **Acceptance:**
  - [ ] A second start without an override is 409.
- **Test plan:** handler tests for the refusal and the override.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.
