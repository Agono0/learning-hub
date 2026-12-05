# Device & Sync Spec Entries - Core Modules S

**Status:** reachable - `packages/core/src/scaffolding/index.ts` exists and the import graph reaches it; `packages/core/tests/sentence-mining.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 145, file 1 of 3: five core modules, S range. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1141

What it does: Scaffolding barrel. Re-exports the worked-example engine - scaffolding here means worked examples that fade, implemented in `worked-example-engine`.

Repo placement: `packages/core/src/scaffolding/index.ts` (1-line barrel).

Rules:

- Barrel exports `worked-example-engine`.

Acceptance:

- [x] `scaffolding/index.ts` re-exports `worked-example-engine`

Baseline: Implemented. Worked-example scaffolding engine shipped in packages/core.

Dependencies: worked-example problem family (route handler PLAT-1262 covers the API surface).

Notes: Thin barrel entry; the engine file carries the substance.

### DISC-1142

What it does: Sentence mining (M5): splits text into sentences and proposes cloze deletions. It is the MANUAL fallback behind "cards from notes/highlights" and the paste-text miner. The heuristic deletes the most load-bearing word - the longest non-stopword, per Wozniak's minimum-information rule - while the AI path (cloze-generator) does it with context. A compact English stopword list gates candidates so deleted words carry meaning. Pure module.

Repo placement: `packages/core/src/sentence-mining.ts` (140 lines).

Rules:

- Pure module; no I/O.
- Heuristic deletes the longest non-stopword in the sentence (the most load-bearing candidate).
- Stopword list is a compact English list; stopwords are never deletion candidates.
- This is the manual/offline fallback; the AI cloze-generator path is the with-context alternative.
- Backs both "cards from notes/highlights" and the paste-text miner.

Acceptance:

- [x] Sentence splitting and cloze-deletion proposal exist
- [x] Heuristic deletes longest non-stopword per the minimum-information rule
- [x] Compact English stopword list excludes non-meaning candidates
- [x] Module documented as the manual fallback to the AI cloze-generator path

Baseline: Implemented. Sentence miner shipped in packages/core as the M5 manual fallback.

Dependencies: cloze-generator AI path (cards-from-notes PLAT-1516 area); ai-generator-cloze-handler PLAT-1207 is the AI counterpart.

Notes: The stopword-gated longest-word heuristic is deterministic, so the manual path needs no model and works offline.

### DISC-1143

What it does: Session fatigue public entry. The barrel re-exports cues, sessions, curve, knee, plan, audit and report - the pieces that detect fatigue cues within a session, model the fatigue curve and its knee, and plan/audit/report around it.

Repo placement: `packages/core/src/session-fatigue/index.ts` (8-line barrel).

Rules:

- Barrel exports cues, sessions, curve, knee, plan, audit, report.

Acceptance:

- [x] `session-fatigue/index.ts` re-exports cues, sessions, curve, knee, plan, audit, report

Baseline: Implemented. Session-fatigue domain shipped in packages/core.

Dependencies: study-session module DISC-1148 for the session model fatigue cues attach to.

Notes: Thin barrel entry; the seven submodules carry the substance.

### DISC-1144

What it does: Share Envelopes and Decentralized Social (pure domain logic). Implements the `lh-share/v1` envelope for portable deck and curriculum sharing, the `lh-stats/v1` schema for decentralized Gist friend leaderboards, and Base64url plus JSON codecs with checksum verification. Uses `hashString` from math for the checksum work.

Repo placement: `packages/core/src/share/index.ts` (113 lines).

Rules:

- Pure domain logic; zod validates envelope shapes at the boundary.
- Share envelope schema is versioned `lh-share/v1`.
- Friend-leaderboard stats schema is versioned `lh-stats/v1` and is decentralized (Gist-based).
- Codecs are Base64url and JSON, with checksum verification on decode.

Acceptance:

- [x] `lh-share/v1` envelope for portable deck/curriculum sharing
- [x] `lh-stats/v1` schema for decentralized Gist friend leaderboards
- [x] Base64url and JSON codecs with checksum verification
- [x] Pure domain logic with zod boundary validation

Baseline: Implemented. Share envelopes shipped in packages/core.

Dependencies: `hashString` from math PLAT-1590; the `/v1/share` route DISC-863 (API surface); share-channels DISC-1145 for the channel-based sharing family.

Notes: Versioned schema tags (`lh-share/v1`, `lh-stats/v1`) let decoders reject unknown future versions cleanly instead of misparsing.

### DISC-1145

What it does: Share-channels barrel. Re-exports engine, transport, import, publish, proposals, analytics, collections, host-policy and bounded-body - the full channel-sharing stack (channel engine, transport layer, import/publish flows, contribution proposals, analytics, collections, host policy, and a bounded-body guard).

Repo placement: `packages/core/src/share-channels/index.ts` (9-line barrel).

Rules:

- Barrel exports engine, transport, import, publish, proposals, analytics, collections, host-policy, bounded-body.
- Bounded-body is part of the stack: inbound channel bodies are size-bounded before processing.

Acceptance:

- [x] `share-channels/index.ts` re-exports the nine listed submodules
- [x] Bounded-body guard present in the export surface

Baseline: Implemented. Share-channels stack shipped in packages/core.

Dependencies: share envelopes DISC-1144; share-channel-sync in packages/db (persistence side).

Notes: Thin barrel entry; the nine submodules carry the substance. Host-policy keeps hosted-channel rules in one place.

---

_Batch 145, file 1 of 3. Entries DISC-1141 through DISC-1145. Sources: packages/core/src heads (scaffolding/, sentence-mining.ts, session-fatigue/, share/, share-channels/), 2026-11-29._
