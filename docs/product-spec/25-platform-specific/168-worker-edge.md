# Platform contracts: Cloudflare worker (rooms, raids, identity)

Grounded in `apps/worker/src/{index.ts,identity-id.ts,study-room.ts,league-room.ts,boss-raid.ts,raid-validation.ts,signed-request.ts,validation.ts,body.ts}` (read this session).

### PLAT-1244 Worker entry and identity contract

- **What it does:** apps/worker/src/index.ts (579 lines) is the Cloudflare Worker for live study rooms, boss raids, the community deck/course library, and global opt-in engagement; identity-id.ts (14 lines) derives worker-side user ids.
- **Repo placement:** `apps/worker/src/index.ts` (routing to BossRaid, LeagueRoom, and study-room Durable Objects) and `apps/worker/src/identity-id.ts` (deriveUserId).
- **Rules:**
  - deriveUserId is a prefix of the SHA-256 of the key bytes; the header documents the old SPKI-prefix bug where every P-256 key mapped to one id.
  - Community items validate against communityItemSchema and filterContentSafety; room codes come from makeRoomCode.
  - BOSS_ROSTER pins the raid bosses from core.
- **Acceptance:**
  - [ ] Distinct keys derive distinct user ids.
- **Baseline:** [x] Implemented: `apps/worker/src/{index,identity-id}.ts` shipped.
- **Dependencies:** PLAT-1245, DISC-454.
- **Notes:** The identity-id bug is recorded in the source: constant ASN.1 headers made the old scheme collide for all P-256 keys.

### PLAT-1245 Study room Durable Object contract

- **What it does:** apps/worker/src/study-room.ts (292 lines) is the StudyRoom Durable Object: real-time study sessions, pomodoro sync, participant presence, and room chat.
- **Repo placement:** `apps/worker/src/study-room.ts` over `./validation` (ROOM_MAX_PARTICIPANTS, WS_MAX_MESSAGE_CHARS, parseJoinParticipant), `@learning-hub/core/identity-crypto` (JOIN_ASSERTION_MAX_TTL_MS, joinAssertionPayload, verifyIdentityPayload), and `./signed-request` (lookupRegistered).
- **Rules:**
  - Join requires a verified join assertion within JOIN_ASSERTION_MAX_TTL_MS.
  - ROOM_MAX_PARTICIPANTS and WS_MAX_MESSAGE_CHARS bound the room.
  - Identity comes from the verified assertion and the registered users table, never from client claims.
- **Acceptance:**
  - [ ] A stale or unverifiable join assertion is refused.
- **Baseline:** [x] Implemented: `apps/worker/src/study-room.ts` shipped.
- **Dependencies:** PLAT-1244, PLAT-1126.
- **Notes:** Presence and pomodoro sync live in one DO per room, so a room's state serializes by construction.

### PLAT-1246 League room Durable Object contract

- **What it does:** apps/worker/src/league-room.ts (276 lines) is the LeagueRoom Durable Object: the authoritative state for one league, behind an explicit enable flag.
- **Repo placement:** `apps/worker/src/league-room.ts` over `@learning-hub/core/leagues` (createLeague and the verified-mutation surface).
- **Rules:**
  - INACTIVE GROUNDWORK: the worker routes here only when LEAGUES_ENABLED is exactly "true"; it ships unset and the app does not call these routes (the file's own status note).
  - Every state change arrives as a signed envelope, handled in one serialized critical section per league.
  - Verification precedes application, matching the core authority model (DISC-673).
- **Acceptance:**
  - [ ] With the flag unset, league routes are unreachable.
  - [ ] Mutations apply only through verified envelopes.
- **Baseline:** [x] Implemented: `apps/worker/src/league-room.ts` shipped.
- **Dependencies:** DISC-684, PLAT-1247.
- **Notes:** The enable flag is a deliberate ship-off switch; the spec records the dormant status, not an active feature.

### PLAT-1247 Boss raid Durable Object contract

- **What it does:** apps/worker/src/boss-raid.ts (184 lines) and raid-validation.ts (137 lines) pin real-time multiplayer co-op boss raids and their input bounds.
- **Repo placement:** `apps/worker/src/boss-raid.ts` over `@learning-hub/core/online` (PartyRaidMember, PartyRaidState) and `@learning-hub/core/boss` (BOSS_ROSTER); `apps/worker/src/raid-validation.ts` (RAID_LIMITS, frameByteLength, parseRaidInit, parseRaidJoin, isOwnBossKey).
- **Rules:**
  - RAID_LIMITS bounds aliases (1..40 per the identity route), ids (non-empty, no control characters, under 64), and boss keys (1..40); the validation file documents where each number comes from.
  - parseRaidInit and parseRaidJoin validate socket frames; frameByteLength caps frame size.
  - Raid state follows the core PartyRaidState model with BOSS_ROSTER bosses.
- **Acceptance:**
  - [ ] Out-of-bounds raid inputs refuse with the pinned bounds.
- **Baseline:** [x] Implemented: `apps/worker/src/{boss-raid,raid-validation}.ts` shipped.
- **Dependencies:** PLAT-1244.
- **Notes:** The bounds file cites its own derivations; generous upper bounds exist only to keep absurd values off the public surfaces.

### PLAT-1248 Worker request verification contract

- **What it does:** apps/worker/src/signed-request.ts (108 lines), validation.ts (93 lines), and body.ts (30 lines) pin request trust: signed-request semantics, public-endpoint validation, and capped body reads.
- **Repo placement:** `apps/worker/src/signed-request.ts` (publish and join-assertion verification), `apps/worker/src/validation.ts` (public endpoint bounds with filterContentSafety), `apps/worker/src/body.ts` (readBytesCapped).
- **Rules:**
  - No credential headers means anonymous; a supplied credential that is malformed, stale, or unverifiable is refused 401 with no downgrade.
  - A valid signature from an unregistered key is refused 403 register-required; identity comes from the users row, never the request.
  - Invalid public-endpoint input is refused with a message, never silently clamped.
  - readBytesCapped streams the body and returns null the moment the total exceeds maxBytes; the rest is cancelled, never buffered.
- **Acceptance:**
  - [ ] The four credential cases map to anonymous, 401, 403, and accepted as pinned.
  - [ ] Oversized bodies stop at the cap without buffering.
- **Baseline:** [x] Implemented: `apps/worker/src/{signed-request,validation,body}.ts` shipped.
- **Dependencies:** PLAT-1244, DISC-684.
- **Notes:** "A signature alone is a key, not an identity" is the file's own summary of its registration requirement.
