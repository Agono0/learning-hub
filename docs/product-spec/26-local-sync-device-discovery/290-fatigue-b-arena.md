# Local Sync Spec Entries - Fatigue B and Arena 3D

Local-sync and device-discovery entries for the local-sync lane. Batch 167, file 2 of 3: the session-fatigue modules (second half) and the 3D Review Arena page. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1311 Session fatigue sessions contract

What it does: Splits a review stream into sessions and attaches each review's difficulty baseline. Produces the Session and PlacedReview shapes the curve and knee consume.

Repo placement: `packages/core/src/session-fatigue/sessions.ts` (137 lines).

Rules:

- Session segmentation happens before any curve or knee math.
- Every placed review carries its difficulty baseline for correction.

Acceptance:

- [x] Stream-to-sessions segmentation with difficulty baselines

Baseline: Implemented. Session fatigue sessions shipped.

Dependencies: DISC-1308 (FAT_DEFAULTS, clamp01, median, round3, the shared types).

Notes: Difficulty baselines attach here so downstream modules never re-derive them.

### DISC-1312 Session fatigue plan contract

What it does: Turns a knee into a session length, and cuts a review queue into sessions with breaks. SessionAdvice carries maxReviews (null when there is no evidence to change anything), rough minutes at the learner's own pace (nullable), and breakMinutes.

Repo placement: `packages/core/src/session-fatigue/plan.ts` (65 lines).

Rules:

- maxReviews is null when evidence is insufficient - no fabricated advice.
- Minutes derive from the learner's own pace, not a population average.

Acceptance:

- [x] Knee-to-advice mapping with null-on-no-evidence

Baseline: Implemented. Session fatigue plan shipped.

Dependencies: DISC-1310 (the Knee type); DISC-1308 (FAT_DEFAULTS, median).

Notes: Null advice is a first-class outcome; the UI renders it as "nothing to change."

### DISC-1313 Session fatigue audit contract

What it does: The full session-fatigue audit. Composes placeReviews, positionCurve, findKnee and adviseSession into one FatAudit carrying asOf and windowDays.

Repo placement: `packages/core/src/session-fatigue/audit.ts` (73 lines).

Rules:

- Pure composition of the pipeline stages; no new math here.
- FatAudit stamps asOf and windowDays so reports know their evidence window.

Acceptance:

- [x] Single audit composition over the four stages

Baseline: Implemented. Session fatigue audit shipped.

Dependencies: DISC-1309 curve, DISC-1310 knee, DISC-1311 sessions, DISC-1312 plan.

Notes: One entry point keeps callers from assembling the pipeline in the wrong order.

### DISC-1314 Session fatigue report contract

What it does: Plain-language reading of a session-fatigue audit. summarizeFatigue maps a FatAudit to a FatReport: headline, advice list, caveats list.

Repo placement: `packages/core/src/session-fatigue/report.ts` (43 lines).

Rules:

- Output is plain language: headline plus advice plus caveats.
- Caveats are first-class, mirroring the pattern-not-verdict stance.

Acceptance:

- [x] Plain-language report with explicit caveats

Baseline: Implemented. Session fatigue report shipped.

Dependencies: DISC-1313 (the FatAudit input).

Notes: The report layer is where statistical caution becomes readable language.

### DISC-1315 Arena 3D page contract

What it does: /arena-3d - the 3D Review Arena. A review session dressed as a colosseum duel. The queue comes from the REAL review pipeline (GET /api/arena reuses buildSession over due cards); every grade runs the canonical executeReview() on the server at settlement (POST /api/arena), so FSRS scheduling, revlog, streaks and mastery update exactly as in the normal review flow. The arena adds a thin motivational layer on top - guardian, strikes, shield, combo - whose rewards are recomputed server-side from the raw grade log and capped by the engine. The 3D canvas is decorative: the full session is playable from the DOM.

Repo placement: `apps/web/app/arena-3d/page.tsx` (1,473 lines, 'use client').

Rules:

- Real pipeline only: buildSession for the queue, executeReview for settlement.
- Motivational rewards recomputed server-side from the raw grade log and capped.
- 3D is decorative; DOM play is the full experience.

Acceptance:

- [x] Server-settled grades identical to normal review
- [x] Decorative-3D accessibility rule

Baseline: Implemented. Arena 3D page shipped.

Dependencies: arena route and engine entries (arena vein); review service PLAT-1283.

Notes: Gamification layered on settlement, never on scheduling: the FSRS record cannot tell the arena from plain review.

---

_Batch 167, file 2 of 3. Entries DISC-1311 through DISC-1315. Sources: packages/core/src/session-fatigue heads (sessions, plan, audit, report), apps/web/app/arena-3d/page.tsx head, 2026-11-29._
