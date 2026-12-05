# Local Sync Spec Entries - HUDs B and Analyzers

Local-sync and device-discovery entries for the local-sync lane. Batch 173, file 2 of 3: the remaining HUDs plus the pretesting lab and dual-coding analyzer. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1356 SpatialLocusHUD contract

What it does: Spatial locus HUD bound to core's SpatialLocus type from @learning-hub/core/spatial, with local state for the interactive locus navigation (icons: Box, Compass, Eye, Sparkles, Volume2).

Repo placement: `apps/web/src/ui/SpatialLocusHUD.tsx` (197 lines, 'use client').

Rules:

- Locus data is core-typed; interaction state is local.

Acceptance:

- [x] Core-typed spatial locus HUD

Baseline: Implemented. SpatialLocusHUD shipped.

Dependencies: spatial core (memory palace family); PLAT-1195 Memory palace 3D studio suite contract.

Notes: The memory-palace telemetry surface: where in the palace the learner is working.

### DISC-1357 ThresholdLiminalHUD contract

What it does: Threshold/liminal phase HUD: props are phase (core's LiminalPhase) and fluencyScore (0 to 100%), rendered with Badge from the kit's Feedback module.

Repo placement: `apps/web/src/ui/ThresholdLiminalHUD.tsx` (150 lines).

Rules:

- Phase and fluency come in as props; the HUD only renders them.

Acceptance:

- [x] Phase plus fluency HUD

Baseline: Implemented. ThresholdLiminalHUD shipped.

Dependencies: threshold/liminal core (the LiminalPhase source).

Notes: A rare non-client directive HUD: pure render, no hooks needed.

### DISC-1358 ToulminArgumentHUD contract

What it does: Toulmin argument-structure HUD with expandable sections (ChevronDown among the icons), argument telemetry and the standard kit.

Repo placement: `apps/web/src/ui/ToulminArgumentHUD.tsx` (324 lines, 'use client').

Rules:

- Expandable sections for the argument elements; display-only over engine data.

Acceptance:

- [x] Toulmin structure HUD with expandable detail

Baseline: Implemented. ToulminArgumentHUD shipped.

Dependencies: argumentation vein (the Toulmin engine); debate page DISC-1316.

Notes: The Toulmin model's claim-grounds-warrant structure is what the sections expand into.

### DISC-1359 PretestingLab contract

What it does: Pretesting and Errorful Generation Lab (the header cites Kornell, Hays and Bjork 2009, recorded descriptively). Renders the protocol loop against REAL card questions: guess, feedback, study NOW, retest to criterion. Wrong guesses are celebrated as the protocol's engine - the studio never hides them, and confident wrong guesses are surfaced as hypercorrection retest targets.

Repo placement: `apps/web/src/components/PretestingLab.tsx` ('use client').

Rules:

- The loop runs against real card questions.
- Wrong guesses are never hidden; confident wrong ones become hypercorrection targets.

Acceptance:

- [x] Real-card pretesting loop with celebrated errors

Baseline: Implemented. PretestingLab shipped.

Dependencies: pretesting API tests DISC-1339; hypercorrection entries (the retest target).

Cross-references: Duplicate of DISC-1270 (canonical) for the same subject.

Notes: Error visibility is the pedagogy: hiding wrong guesses would break the protocol.

### DISC-1360 DualCodingAnalyzer contract

What it does: Dual-coding analyzer for /canvas - wires the previously-orphaned /api/cognitive/dual-coding endpoint (the header records it as Paivio viability analysis, descriptive) into the canvas page: paste a concept's text, get the verbal/visual channel verdict, composite retention forecast, and the concrete modality suggestion.

Repo placement: `apps/web/src/components/DualCodingAnalyzer.tsx` ('use client').

Rules:

- Output triple: channel verdict, retention forecast, modality suggestion.
- Wired through TanStack Query (useMutation plus useQuery).

Acceptance:

- [x] Canvas-integrated dual-coding analysis

Baseline: Implemented. DualCodingAnalyzer shipped.

Dependencies: dual coding studio PLAT-1107; canvas vein.

Cross-references: Duplicate of DISC-1273 (canonical) for the same subject.

Notes: Another orphaned-endpoint adoption, same pattern as QuickReviewWidget.

---

_Batch 173, file 2 of 3. Entries DISC-1356 through DISC-1360. Sources: apps/web/src/ui heads (SpatialLocusHUD.tsx, ThresholdLiminalHUD.tsx, ToulminArgumentHUD.tsx), apps/web/src/components heads (PretestingLab.tsx, DualCodingAnalyzer.tsx), 2026-11-29._
