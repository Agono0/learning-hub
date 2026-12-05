# Device sync: final handler routes and the outbound network port

**Status:** reachable - `apps/web/src/server/bounded-fetch.ts` exists and the import graph reaches it; `apps/web/tests/bounded-fetch-address-classes.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{curriculum/stages/[id],social/leaderboard/sync,social/seasons}/route.ts` and `apps/web/src/server/{net.ts,bounded-fetch.ts}` (read this session).

### DISC-1066 Stage checklist route contract

- **What it does:** curriculum/stages/[id]/route.ts (18 lines) ticks a project stage's checklist via PATCH with a checked boolean array.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/stages/[id]/route.ts`.
- **Rules:**
  - The array caps at 30 items; the stage is complete when every item is ticked.
- **Acceptance:**
  - [ ] Over-30 checklists are rejected.
  - [ ] Completion derives from all items ticked.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/stages/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` stage repos.
- **Notes:** The last uncovered handler route; the handlers tree is now fully specced.

### DISC-1067 Leaderboard sync route contract

- **What it does:** social/leaderboard/sync/route.ts (63 lines) fetches every friend's shared stats gist and refreshes the local leaderboard rows.
- **Repo placement:** `apps/web/src/server/handlers/social/leaderboard/sync/route.ts`.
- **Rules:**
  - Friends are read-only public gists: no auth, no server; fetches go through `remoteFetch`; rows update through `updateFriendSync`.
- **Acceptance:**
  - [ ] Sync works with no central server.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/social/leaderboard/sync/route.ts` shipped.
- **Dependencies:** `@/server/net`; `@learning-hub/db` friend repos.
- **Notes:** Serverless friend sync, same philosophy as DISC-991.

### DISC-1068 Seasons route contract

- **What it does:** social/seasons/route.ts (66 lines) is the 30-tier seasonal study pass progression and rewards.
- **Repo placement:** `apps/web/src/server/handlers/social/seasons/route.ts`.
- **Rules:**
  - Progress computes through core `calculateSeasonProgress` and `generateSeasonTiers`; actions validate as a zod discriminated union; XP adds and reward claims go through the db.
- **Acceptance:**
  - [ ] Rewards claim only at earned tiers.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/social/seasons/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/guilds`; `@learning-hub/db`.
- **Notes:** Local progression layer, kin to guilds in PLAT-1583.

### DISC-1069 Outbound network port contract

- **What it does:** `apps/web/src/server/net.ts` (27 lines) is the outbound-network port for handlers, injected per runtime target.
- **Repo placement:** `apps/web/src/server/net.ts`.
- **Rules:**
  - On web it is the global fetch; under the hub worker (native webview) the worker installs the native HTTP bridge at boot, the same bridge AI provider traffic uses, so handler remote calls are not subject to webview CORS.
  - Handlers must never call global fetch directly, per the header (its MASTER-FIX-PLAN F-07 citation is recorded descriptively): the web target works, but native would silently depend on the remote server sending permissive CORS headers.
- **Acceptance:**
  - [ ] No handler imports global fetch for remote calls.
- **Baseline:** [x] Implemented: `apps/web/src/server/net.ts` shipped.
- **Dependencies:** Worker-installed native bridge.
- **Cross-references:** Duplicate of DISC-844 (canonical) for the same subject.
- **Notes:** Same port pattern as the image store in DISC-1072.

### DISC-1070 Bounded fetch contract

- **What it does:** `apps/web/src/server/bounded-fetch.ts` (341 lines) is the bounded outbound text fetch for handlers reading a user-supplied URL.
- **Repo placement:** `apps/web/src/server/bounded-fetch.ts`.
- **Rules:**
  - Enforces per call: https only unless allowHttp, no credentials in the URL; literal loopback, private, link-local, CGNAT, and unique-local destinations refused on the first request and every redirect hop (decimal, hex, and octal IPv4 spellings normalized by the WHATWG parser are checked in dotted form); redirects followed by hand up to maxRedirects with each hop re-validated; a byte cap counted while streaming, cancelling the reader the moment it is crossed.
- **Acceptance:**
  - [ ] Every redirect hop re-validates the destination.
  - [ ] Oversized bodies never sit in memory.
- **Baseline:** [x] Implemented: `apps/web/src/server/bounded-fetch.ts` shipped.
- **Dependencies:** None beyond the runtime.
- **Notes:** The SSRF guard for calendar import (DISC-1033) and reading ingest (PLAT-1577).
