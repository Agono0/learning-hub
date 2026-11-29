# Device & Sync Spec Entries - Components B

Device-sync lane entries for local-sync and device-discovery concerns. Batch 161, file 3 of 3: web components second pass (AnalogicalTransferStudio, BreathingCoherenceStudio, DualCodingAnalyzer, GenerationPracticeModal, MemoryPalace3DStudio). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1271 AnalogicalTransferStudio contract

What it does: Interactive Analogical Transfer and Schema Induction Studio. Implements (citations recorded descriptively): Mary L. Gick and Keith J. Holyoak (1980, 1983) cross-domain convergence schema induction, and Dedre Gentner (1983) Structure-Mapping Theory and the systematicity principle.

Repo placement: `apps/web/src/components/AnalogicalTransferStudio.tsx` (813 lines, 'use client').

Rules:

- Studio implements schema induction and structure-mapping interactions.
- Citations recorded descriptively.

Acceptance:

- [x] Analogical transfer studio with the recorded research framing

Baseline: Implemented. AnalogicalTransferStudio shipped.

Dependencies: analogy core PLAT-1607; the HUD/studio pattern PLAT-1375 (core computes, UI displays).

Cross-references: PLAT-1858 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: A large studio (813 lines) over the analogy engine; core carries the comparison math.

### DISC-1272 BreathingCoherenceStudio contract

What it does: Breathing coherence studio - a guided breathing surface with heart/coherence feedback (iconography and state over Activity, Heart, CheckCircle2 and friends), client-side with hooks-driven session control.

Repo placement: `apps/web/src/components/BreathingCoherenceStudio.tsx` (533 lines, 'use client').

Rules:

- Client-side guided session with coherence feedback display.
- Core coherence engine owns the math (per the studio pattern).

Acceptance:

- [x] Guided breathing studio surface
- [x] Coherence feedback rendering

Baseline: Implemented. BreathingCoherenceStudio shipped.

Dependencies: coherence core DISC-1102; physio family PLAT-1645.

Cross-references: PLAT-1859 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Display-side entry; the coherence core entry carries the breathing-math rules.

### DISC-1273 DualCodingAnalyzer contract

What it does: Dual-coding analyzer for /canvas - wires the previously-orphaned `/api/cognitive/dual-coding` endpoint (Paivio viability analysis) into the canvas page: paste a concept's text, get the verbal/visual channel verdict, composite retention forecast, and the concrete modality suggestion. Built on TanStack Query (useMutation/useQuery).

Repo placement: `apps/web/src/components/DualCodingAnalyzer.tsx` (152 lines, 'use client').

Rules:

- Wires the dual-coding API into the canvas page.
- Output: channel verdict, composite retention forecast, modality suggestion.

Acceptance:

- [x] Canvas-integrated dual-coding analyzer
- [x] Verdict/forecast/suggestion output triple

Baseline: Implemented. DualCodingAnalyzer shipped.

Dependencies: dual-coding route (web handler) and dualcoding core PLAT-1619; MCP/CLI dualcoding DISC-1223 / PLAT-1756 (same engine).

Cross-references: DISC-1360 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The header records the endpoint was orphaned before this wiring, descriptively.

### DISC-1274 GenerationPracticeModal contract

What it does: Generation Practice Modal (the file cites Slamecka and Graf 1978, Bjork and Bjork 2011, recorded descriptively). A 4-tier interactive generation effect practice studio: Tier 1 Stem Completion (phonemic and vowel masking), Tier 2 Semantic Anagram (interactive token unscrambling), Tier 3 Reverse Query (Jeopardy formulation), with Tier 4 continuing the ladder.

Repo placement: `apps/web/src/components/GenerationPracticeModal.tsx` (673 lines, 'use client').

Rules:

- Four escalating generation tiers as recorded.
- Tier mechanics: masking, unscrambling, reverse query, and the fourth rung.

Acceptance:

- [x] Four-tier generation practice modal
- [x] Recorded per-tier mechanics

Baseline: Implemented. GenerationPracticeModal shipped.

Dependencies: generation core DISC-1122; CLI cognitive generation PLAT-1752 (same engine).

Cross-references: PLAT-1860 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The tier ladder escalates generation difficulty the way the socratic ladder DISC-1147 escalates hints, in reverse.

### DISC-1275 MemoryPalace3DStudio contract

What it does: 3D memory palace studio - the interactive THREE.js palace surface (direct THREE import, arrow-key navigation iconography) over the spatial core. Large studio at 863 lines.

Repo placement: `apps/web/src/components/MemoryPalace3DStudio.tsx` (863 lines, 'use client').

Rules:

- THREE.js-based palace interaction.
- Spatial math from the core spatial engine.

Acceptance:

- [x] Interactive 3D palace studio
- [x] Core spatial engine as the math source

Baseline: Implemented. MemoryPalace3DStudio shipped.

Dependencies: spatial core DISC-1149; palace3d repo DISC-1171.

Notes: The studio renders; the core owns loci positioning and archetype generation per the standing split.

---

_Batch 161, file 3 of 3. Entries DISC-1271 through DISC-1275. Sources: apps/web/src/components heads (AnalogicalTransferStudio.tsx, BreathingCoherenceStudio.tsx, DualCodingAnalyzer.tsx, GenerationPracticeModal.tsx, MemoryPalace3DStudio.tsx), 2026-11-29._
