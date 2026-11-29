# Worker Durable Objects: league room, study room, boss raid, telemetry and routing

Grounded in `apps/worker/src/{league-room,study-room,boss-raid,telemetry,index}.ts` (headers and bodies read this session).

### PLAT-1006 LeagueRoom Durable Object contract

- **What it does:** apps/worker/src/league-room.ts is the authoritative state for ONE league as a Durable Object, shipped as INACTIVE GROUNDWORK.
- **Repo placement:** `apps/worker/src/league-room.ts`.
- **Rules:**
  - The worker routes to this class only when the `LEAGUES_ENABLED` variable is exactly "true"; it ships unset, the app does not call these routes, and turning it on, deploying it, and binding the Durable Object are the owner's decisions.
  - Every state change arrives as a signed envelope, handled in a fixed order inside one serialized critical section: verify the envelope (shape, clock window, nonce, sequence, signature), reduce on the authority clock, persist the new state in ONE storage write, and only then replace the in-memory state.
  - The critical section exists because signature verification is async: without it, two identical envelopes could both pass the replay check before either commits.
  - A failed storage write leaves memory and storage unchanged; memory never leads storage.
  - One Durable Object per league: authority is per-league, never global.
- **Acceptance:**
  - [ ] With `LEAGUES_ENABLED` unset, no route reaches this class.
  - [ ] A replayed envelope is rejected after the first commit.
  - [ ] A storage failure leaves the served state byte-identical to before the envelope.
- **Baseline:** [x] Implemented: `apps/worker/src/league-room.ts` shipped as groundwork, disabled.
- **Dependencies:** DISC-430, DISC-431, PLAT-1003.
- **Cross-references:** DISC-1259 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Persist-then-swap is the durability rule; swapping memory first would serve state that a crash could lose.

### PLAT-1007 StudyRoom Durable Object contract

- **What it does:** apps/worker/src/study-room.ts manages real-time study sessions: pomodoro sync, participant presence, and room chat over websockets.
- **Repo placement:** `apps/worker/src/study-room.ts`.
- **Rules:**
  - Joins carry a signed assertion verified with core's `verifyIdentityPayload` against `joinAssertionPayload`, bounded by `JOIN_ASSERTION_MAX_TTL_MS`; a stale assertion never joins.
  - Participants resolve through the registered-identity lookup (PLAT-1003); the room trusts the `users` row, not the join payload's self-description.
  - Rooms cap at `ROOM_MAX_PARTICIPANTS` (50) and messages at `WS_MAX_MESSAGE_CHARS`; both bounds come from the shared validation module.
  - Chat and presence text passes core's `filterContentSafety`.
  - Each websocket carries a session attachment with the participant id, so reconnects and broadcasts map connections to participants without re-parsing.
  - Room state types (`StudyRoomParticipant`, `StudyRoomState`) come from core; the DO holds no local copy of the shapes.
- **Acceptance:**
  - [ ] A join with an expired assertion is refused.
  - [ ] The 51st participant is refused.
  - [ ] A reconnecting client is re-associated with its participant id from the attachment.
- **Baseline:** [x] Implemented: `apps/worker/src/study-room.ts` shipped.
- **Dependencies:** PLAT-1003, PLAT-1004; DISC-392.
- **Cross-references:** DISC-1257 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The session attachment is the identity continuity mechanism; never re-derive participant identity from message content.

### PLAT-1008 BossRaid Durable Object contract

- **What it does:** apps/worker/src/boss-raid.ts manages real-time multiplayer co-op boss raids over websockets.
- **Repo placement:** `apps/worker/src/boss-raid.ts`.
- **Rules:**
  - Raid state is core's `PartyRaidState` with `PartyRaidMember` members; bosses come from core's `BOSS_ROSTER`, never a worker-local boss table.
  - All inbound frames validate through raid-validation: `parseRaidInit`, `parseRaidJoin`, bounded by `RAID_LIMITS` and `frameByteLength` (UTF-8 bytes, per PLAT-1005).
  - `isOwnBossKey` (from raid-validation) separates roster bosses from custom content; custom bosses face the publish path's checks.
  - Websocket attachments carry the member id, so frame routing never trusts client-claimed membership.
  - The DO owns the raid's live state; persistent raid outcomes flow back through the app's own repos, not worker storage.
- **Acceptance:**
  - [ ] A frame exceeding the byte limit is dropped before parsing.
  - [ ] A join naming a boss outside the roster and without valid custom content is refused.
  - [ ] A frame from a connection acts only as its attached member.
- **Baseline:** [x] Implemented: `apps/worker/src/boss-raid.ts` shipped.
- **Dependencies:** PLAT-1005, PLAT-1007, DISC-402.
- **Cross-references:** DISC-1258 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Boss data staying in core is what lets the client render the same roster the worker enforces.

### PLAT-1009 Crash telemetry proxy contract

- **What it does:** apps/worker/src/telemetry.ts is a crash telemetry proxy to GitHub Issues: it receives automated crash reports from web, desktop, and Android clients, sanitizes them, dedupes by fingerprint, rate-limits, and files or comments on issues.
- **Repo placement:** `apps/worker/src/telemetry.ts`.
- **Rules:**
  - Reports validate against a zod schema with platform from android, windows, web, or other.
  - Field bounds are documented as assumed sane limits, not measured from clients: error name 120 chars, message 2,000, stack 16,000; the header says so explicitly.
  - Bodies read through `readBytesCapped` (PLAT-1001); an oversized report is rejected at the byte level before parsing.
  - Sanitization strips sensitive tokens and local paths before anything leaves the worker; a report must never forward a secret or a home directory.
  - The crash fingerprint is deterministic, so the same crash comments on its existing issue instead of opening duplicates.
  - Per-IP rate limiting bounds issue churn from a broken client loop.
- **Acceptance:**
  - [ ] A report containing an API key string reaches GitHub with the token redacted.
  - [ ] Two identical crashes produce one issue and one comment.
  - [ ] A client looping crashes is rate-limited without affecting other IPs.
- **Baseline:** [x] Implemented: `apps/worker/src/telemetry.ts` shipped.
- **Dependencies:** PLAT-1001, PLAT-1004.
- **Notes:** Fingerprint determinism is what keeps the tracker readable; a nondeterministic fingerprint would open one issue per occurrence.

### PLAT-1010 Worker routing and publish bounds

- **What it does:** apps/worker/src/index.ts is the worker entry: routing for live study rooms, boss raids, the community deck/course library, global engagement, and crash telemetry, with the leagues gate at the router.
- **Repo placement:** `apps/worker/src/index.ts`.
- **Rules:**
  - The Durable Object classes (`StudyRoom`, `BossRaid`, `LeagueRoom`) are exported from the entry, as the runtime binding requires.
  - The leagues route checks `env.LEAGUES_ENABLED !== 'true'` AND the `LEAGUE_ROOM` binding before routing; either missing means no league traffic, matching PLAT-1006's disabled-by-default contract.
  - Publish bodies cap at `PUBLISH_MAX_BYTES` (512 KiB), an assumed limit documented as such, enforced through the capped reader.
  - Tags parse defensively (`safeTags`): non-array or non-string members drop out, parse failures yield an empty list, never a throw.
  - Shared values (room codes, community item schema, content filtering) come from core, so the worker and clients agree on formats.
- **Acceptance:**
  - [ ] With leagues disabled, the leagues route 404s even with a valid signed envelope.
  - [ ] A publish body over 512 KiB is rejected before parsing.
  - [ ] A malformed tags field publishes with zero tags.
- **Baseline:** [x] Implemented: `apps/worker/src/index.ts` shipped.
- **Dependencies:** PLAT-1001, PLAT-1003, PLAT-1006, PLAT-1009.
- **Notes:** The double gate (variable AND binding) makes accidental enablement require two misconfigurations, not one.
