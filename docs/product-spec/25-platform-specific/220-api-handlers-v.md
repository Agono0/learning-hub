# Platform: API handlers V (threshold, timeline, voice tutor, update notes, weekly)

Grounded in `apps/web/src/server/handlers/{threshold/route.ts,timeline/route.ts,tutor/voice-session/route.ts,update/notes/route.ts,weekly/route.ts}` (read this session).

### PLAT-1510 Threshold route contract

- **What it does:** threshold/route.ts (109 lines) serves the threshold concepts and liminal navigation studio: GET retrieves benchmark threshold concepts and mimicry boundary probes; POST evaluates liminal trajectory, detects mimicry versus genuine integration, or bridges to curriculum gateway transfer.
- **Repo placement:** `apps/web/src/server/handlers/threshold/route.ts`.
- **Rules:**
  - Compute delegates to core (`getStandardThresholdConcepts` and siblings); zod validates at the boundary.
  - The header cites the repo's AGENTS.md rules 2 and 5 as authority claims, recorded descriptively.
- **Acceptance:**
  - [ ] GET and POST responses pass boundary validation.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/threshold/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/threshold-concepts`.
- **Notes:** Mimicry detection is the studio's distinguishing evaluation.

### PLAT-1511 Timeline route contract

- **What it does:** timeline/route.ts (17 lines) is `GET /api/timeline`: the unified activity stream (reviews, XP, focus, planted trees, study coins, friction events) merged from the append-only ledgers, powering the dashboard activity widget.
- **Repo placement:** `apps/web/src/server/handlers/timeline/route.ts`.
- **Rules:**
  - Days param defaults to 14, clamped 1-31.
  - Boots the in-app event engines on first hit via `ensureEnginesLoaded` (the same lazy pattern as plugins).
- **Acceptance:**
  - [ ] The stream merges all six event families.
  - [ ] Engines boot lazily, not at server start.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/timeline/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` activity timeline; `@/server/engine`.
- **Notes:** Read-only merge over ledgers; nothing is materialized.

### PLAT-1512 Voice tutor session route contract

- **What it does:** tutor/voice-session/route.ts (173 lines) is the conversational Socratic voice tutor: oral retrieval practice on the 4-rung escalation ladder (nudge, hint, partial worked example, full solution).
- **Repo placement:** `apps/web/src/server/handlers/tutor/voice-session/route.ts`.
- **Rules:**
  - Turns validate through `voiceTurnSchema`; evaluation delegates to `evaluateSocraticTurn` in core with `SOCRATIC_SYSTEM` as the system prompt; grounded context resolves from real card and lesson rows.
  - Works offline/manual and with configured AI providers; the header's numbered rule citation is recorded descriptively.
- **Acceptance:**
  - [ ] Each turn is evaluated against the escalation ladder.
  - [ ] Manual mode works with no provider.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tutor/voice-session/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` Socratic evaluation; `@/lib/ai`.
- **Notes:** Tutor UI is DISC-893's family.

### PLAT-1513 Update notes route contract

- **What it does:** update/notes/route.ts (61 lines) is `GET /api/update/notes?channel=nightly|beta|stable`: the server-side proxy for the channel pointer JSON on the fixed channel-pointers GitHub release.
- **Repo placement:** `apps/web/src/server/handlers/update/notes/route.ts`.
- **Rules:**
  - The UI never fetches cross-origin itself; this handler is the one network hop, reachable through `apiGet` on every host including the native webview.
  - The pointer is untrusted input: validated through core `parseUpdatePointer` before returning; unknown fields are stripped and invalid documents yield `notes: null` rather than an error.
  - Channel defaults to nightly; the header's ticket labels are recorded descriptively.
- **Acceptance:**
  - [ ] An invalid pointer document returns notes null, never a 500.
  - [ ] No client-side cross-origin fetch exists for updates.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/update/notes/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/update`; `@/server/net`.
- **Notes:** Untrusted-remote validation is the load-bearing rule.

### PLAT-1514 Weekly review route contract

- **What it does:** weekly/route.ts (90 lines) is `GET /api/weekly?tzOffset=N`: the weekly review report with metrics, weakest cards, forecast, and suggestions.
- **Repo placement:** `apps/web/src/server/handlers/weekly/route.ts`.
- **Rules:**
  - Metrics come from core's pure math over real rows; suggestions are AI-optional: a configured provider returns 3 evidence-based suggestions via COACH_SYSTEM validated with the coach zod schema, while the default manual mode returns a deterministic rule-based summary labeled as manual PLUS the coach prompt-transport envelope for paste-into-chatbot use via `/api/ai/transport`.
  - The whole response is zod-validated before returning.
- **Acceptance:**
  - [ ] Manual mode is labeled and carries the transport envelope.
  - [ ] Provider output validates against the coach schema.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/weekly/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` weekly math and coach prompt.
- **Notes:** AI-optional degradation mirrors the AI features in PLAT-1257's family.
