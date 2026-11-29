# Device & Sync Spec Entries - Worker A

Device-sync lane entries for local-sync and device-discovery concerns. Batch 159, file 3 of 3: the apps/worker vein opens (worker entry, study-room, boss-raid, league-room, telemetry). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1256 Worker entry contract

What it does: Learning HUB Cloudflare Worker - Live Study Rooms, Boss Raids, Community Deck/Course Library, and Global Opt-in Engagement. Uses `deriveUserId` from identity-id, core online helpers (`communityItemSchema`, `filterContentSafety`, `makeRoomCode`), core `BOSS_ROSTER`, and `isOwnBossKey` from raid-validation.

Repo placement: `apps/worker/src/index.ts` (579 lines).

Rules:

- Four capabilities: study rooms, boss raids, community library, opt-in engagement.
- Community items validated by core `communityItemSchema` and pass `filterContentSafety`.
- Room codes via core `makeRoomCode`; user identity via `deriveUserId`.

Acceptance:

- [x] Four worker capabilities routed from the entry
- [x] Content-safety filtering on community items
- [x] Core helpers for schema, room codes and boss roster

Baseline: Implemented. Cloudflare Worker shipped in apps/worker.

Dependencies: online core DISC-1138; boss core PLAT-1614; identity-id and raid-validation worker modules.

Notes: Opt-in engagement is global but consent-gated; the worker is the only server-side real-time surface.

### DISC-1257 StudyRoom Durable Object contract

What it does: StudyRoom Durable Object - manages real-time study sessions, pomodoro sync, participant presence and room chat. Bounded by validation constants (`ROOM_MAX_PARTICIPANTS`, `WS_MAX_MESSAGE_CHARS`) and join parsing (`parseJoinParticipant`), with join assertions (`JOIN_ASSERTION_MAX_TTL_MS`, `joinAssertionPayload`).

Repo placement: `apps/worker/src/study-room.ts` (292 lines).

Rules:

- Room capacity bounded by ROOM_MAX_PARTICIPANTS; messages by WS_MAX_MESSAGE_CHARS.
- Joins parse through `parseJoinParticipant` and carry a TTL-bounded join assertion.

Acceptance:

- [x] Participant and message-size bounds enforced
- [x] Join assertions with TTL
- [x] Pomodoro sync, presence and chat managed

Baseline: Implemented. StudyRoom Durable Object shipped.

Dependencies: validation and signed-request worker modules; online socket client DISC-1199 (the client side).

Cross-references: Duplicate of PLAT-1007 (canonical) for the same subject.

Notes: Bounded rooms and messages are the worker-side calm rules matching the client's expectations.

### DISC-1258 BossRaid Durable Object contract

What it does: BossRaid Durable Object - manages real-time multiplayer co-op boss raids. Types from core online (`PartyRaidMember`, `PartyRaidState`), roster from core boss (`BOSS_ROSTER`), and raid framing/parsing from raid-validation (`RAID_LIMITS`, `frameByteLength`, `parseRaidInit`, `parseRaidJoin`).

Repo placement: `apps/worker/src/boss-raid.ts` (184 lines).

Rules:

- Raid state typed from core online; roster from core boss.
- Frames byte-bounded (`frameByteLength`, RAID_LIMITS); init/join parsed through raid-validation.

Acceptance:

- [x] Co-op raid management with core-typed state
- [x] Byte-bounded frames and validated init/join

Baseline: Implemented. BossRaid Durable Object shipped.

Dependencies: boss core PLAT-1614; raid-validation worker module.

Cross-references: Duplicate of PLAT-1008 (canonical) for the same subject.

Notes: Byte-bounded frames keep raid traffic predictable under a full party.

### DISC-1259 LeagueRoom Durable Object contract

What it does: LeagueRoom Durable Object - the authoritative state for ONE league. INACTIVE GROUNDWORK (recorded descriptively): the worker only routes to this class when the LEAGUES_ENABLED variable is exactly "true"; it ships unset, and the app does not call these routes. Turning it on, deploying it and binding the Durable Object are the owner's decisions.

Repo placement: `apps/worker/src/league-room.ts` (276 lines).

Rules:

- One LeagueRoom per league; authoritative state lives here.
- Routing gated on LEAGUES_ENABLED === "true"; ships unset.
- Activation (env, deploy, DO binding) is the owner's decision.

Acceptance:

- [x] Per-league authoritative Durable Object
- [x] Exact-string enablement gate, inactive by default
- [x] Inactive-groundwork status recorded

Baseline: Implemented (inactive groundwork). LeagueRoom shipped unrouted.

Dependencies: league-remote PLAT-1683 and league-remote-sync PLAT-1682 (the app-side counterparts); CLI leagues-remote DISC-1244 (same gate family).

Cross-references: Duplicate of PLAT-1006 (canonical) for the same subject.

Notes: This is the authority the league-remote bookkeeping signs toward; both sides spec'd as inactive groundwork.

### DISC-1260 Worker telemetry proxy contract

What it does: Cloudflare Worker Crash Telemetry Proxy to GitHub Issues. Receives automated crash reports from Learning HUB clients (web, desktop, Android), sanitizes sensitive tokens and paths, derives a deterministic crash fingerprint, enforces rate limits per IP, and creates or comments on GitHub issues. Zod-validated.

Repo placement: `apps/worker/src/telemetry.ts` (630 lines).

Rules:

- Crash reports accepted from web, desktop and Android clients.
- Sanitization strips sensitive tokens and paths before issue creation.
- Deterministic crash fingerprinting groups repeats (create-or-comment).
- Per-IP rate limits enforced.

Acceptance:

- [x] Three client platforms accepted
- [x] Token/path sanitization before GitHub
- [x] Fingerprint-based create-or-comment dedup
- [x] Per-IP rate limiting

Baseline: Implemented. Telemetry proxy shipped in apps/worker.

Dependencies: web telemetry client DISC-1215 (the sender); GitHub Issues as the sink.

Notes: Fingerprinting is what turns a crash storm into one issue with many comments instead of many issues.

---

_Batch 159, file 3 of 3. Entries DISC-1256 through DISC-1260. Sources: apps/worker/src heads (index.ts, study-room.ts, boss-raid.ts, league-room.ts, telemetry.ts), 2026-11-29._
