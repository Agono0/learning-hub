# Platform Spec Entries - Web Lib C

**Status:** reachable - `apps/web/src/lib/api.ts` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 152, file 1 of 3: apps/web/src/lib modules (api, audio-engine, audio-graph, board-views, calendar-feeds). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1705 Web API helpers contract

What it does: Server-side API route helpers - zod body parsing, tagged errors, and a wrapper that maps every thrown error to a consistent JSON response. SERVER-only: importing @learning-hub/db drags better-sqlite3 in. A route opts in with `export const POST = withRoute(async (req) => { ... })`. One recorded exception (the file cites TD-08, recorded descriptively): `app/api/images/[id]/route.ts` streams raw image bytes (`application/octet-stream` with content-type from the row).

Repo placement: `apps/web/src/lib/api.ts` (240 lines).

Rules:

- Server-only: never imported from client code (better-sqlite3 is native).
- Routes opt in via the `withRoute` wrapper; every thrown error maps to a consistent JSON response.
- Bodies parse with zod; errors are tagged.
- The images-bytes exception is recorded as deliberate (TD-08 note, descriptively).

Acceptance:

- [x] `withRoute` wrapper mapping thrown errors to consistent JSON
- [x] Zod body parsing and tagged errors
- [x] Server-only constraint documented
- [x] Images raw-bytes exception recorded descriptively

Baseline: Implemented. API helpers shipped in apps/web.

Dependencies: zod; @learning-hub/db; images route PLAT-1210.

Notes: The single wrapper is why route error shapes are uniform across the API surface.

### PLAT-1706 Web audio engine contract

What it does: Client-side Web Audio and Speech Synthesis/Recognition engine. Provides hands-free audio playback, microphone speech recognition, screen wake-lock and audio feedback beeps. Builds on the shared audio graph (`getMasterGain`, `getSharedAudioContext`) and `detectSpeechLang` from speech-text.

Repo placement: `apps/web/src/lib/audio-engine.ts` (207 lines).

Rules:

- All audio goes through the shared graph singleton (master gain, shared context).
- Speech language detection via `detectSpeechLang`.
- Covers playback, mic recognition, wake-lock and feedback beeps.

Acceptance:

- [x] Hands-free playback, speech recognition, wake-lock and beeps provided
- [x] Shared audio graph used (no private contexts)
- [x] Speech language detection via speech-text helper

Baseline: Implemented. Audio engine shipped in apps/web.

Dependencies: audio-graph PLAT-1707; speech-text lib.

Notes: Wake-lock management lives here so hands-free sessions survive screen timeout.

### PLAT-1707 Web audio graph contract

What it does: Unified Audio Graph Singleton (the file's Rule #2 citation - runtime-neutral/browser-only - recorded descriptively). Provides a single shared AudioContext, a master gain stage with soft anti-pop ramps, mobile autoplay gesture-unlock, and a global `stopAllAudio()` hook to prevent multiple audio contexts from clashing or leaking across navigation.

Repo placement: `apps/web/src/lib/audio-graph.ts` (95 lines, 'use client').

Rules:

- Exactly one shared AudioContext app-wide.
- Master gain stage uses soft anti-pop ramps.
- Mobile autoplay requires the gesture-unlock path.
- `stopAllAudio()` is the global teardown hook across navigation.

Acceptance:

- [x] Single shared AudioContext with master gain and anti-pop ramps
- [x] Gesture-unlock for mobile autoplay
- [x] Global `stopAllAudio()` teardown

Baseline: Implemented. Audio graph singleton shipped in apps/web.

Dependencies: audio-engine PLAT-1706 (its consumer).

Notes: The singleton exists because multiple AudioContexts clash and leak; every audio surface routes here.

### PLAT-1708 Board views store contract

What it does: Custom board views - device-local store for saved rule views (the file cites S3-24, recorded descriptively). Why device-local (audit L7a family, like calendar-feeds): the `task_views` rows persist a single filter per view - enough for filtered LISTS, not for a multi-column board whose columns each carry a filter-plus-apply chip. The full shape lives here until the schema gains a home for it.

Repo placement: `apps/web/src/lib/board-views.ts` (66 lines, 'use client').

Rules:

- Device-local persistence for multi-column board views.
- `task_views` single-filter rows are insufficient for per-column filters, so the full shape stays client-side.
- Ticket/audit citations recorded descriptively.

Acceptance:

- [x] Multi-column board views persist device-locally
- [x] Device-local rationale recorded from the header

Baseline: Implemented. Board views store shipped in apps/web.

Dependencies: tasks views schema family; calendar-feeds PLAT-1709 (same audit family).

Cross-references: Duplicate of PLAT-976 (canonical) for the same subject.

Notes: Device-local here is a staging decision: the header records the intent to move once schema supports it.

### PLAT-1709 Calendar feeds store contract

What it does: Calendar subscriptions - device-local store for the planner's iCal/CalDAV feed list (the file cites S3-27, recorded descriptively). Why device-local (audit L7a family, like the updates settings store): a subscription controls THIS device's planner overlay and carries a user-chosen color plus visibility - per-device concerns that do not sync.

Repo placement: `apps/web/src/lib/calendar-feeds.ts` (171 lines, 'use client').

Rules:

- iCal/CalDAV feed list persists device-locally.
- Subscription color and visibility are per-device and do not sync.
- Audit-family citation recorded descriptively.

Acceptance:

- [x] Feed list with per-device color and visibility
- [x] Device-local rationale recorded from the header

Baseline: Implemented. Calendar feeds store shipped in apps/web.

Dependencies: planner calendar surfaces; updates settings store (same audit family).

Notes: Per-device overlay settings would actively harm sync: two devices legitimately want different overlays.

---

_Batch 152, file 1 of 3. Entries PLAT-1705 through PLAT-1709. Sources: apps/web/src/lib heads (api.ts, audio-engine.ts, audio-graph.ts, board-views.ts, calendar-feeds.ts), 2026-11-29._
