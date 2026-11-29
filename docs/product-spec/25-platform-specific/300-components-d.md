# Platform Spec Entries - UI Primitives C and Components D

Platform-specific entries for the platform-specific lane. Batch 172, file 3 of 3: VisuallyHidden, then the last unspecced components - AppShell and three studios. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1856 VisuallyHidden contract

What it does: Screen-reader-only content wrapper. Renders a configurable tag (default span) with the visually-hidden treatment; children present for assistive tech, invisible on screen.

Repo placement: `apps/web/src/ui/VisuallyHidden.tsx` (29 lines, 'use client').

Rules:

- Tag configurable via as; default span.
- Content stays in the accessibility tree.

Acceptance:

- [x] Visually-hidden primitive with configurable tag

Baseline: Implemented. VisuallyHidden shipped.

Dependencies: the a11y primitives family PLAT-1846.

Notes: The smallest primitive in the kit, and the one that makes icon-only UIs narratable.

### PLAT-1857 AppShell contract

What it does: Adaptive app shell - one component, every screen class. Phone (under md/768px): slim top bar (Search, Cloud Sync, Notifications) plus bottom tab bar (4 primary destinations plus a More sheet) - thumb-reachable, 48px+ touch targets, safe-area aware. Tablet (md to lg): compact icon rail with Search, Sync and labels-on-hover. Desktop (lg+): calm progressive sidebar with Search (Cmd-K) and collapsible behavior.

Repo placement: `apps/web/src/components/AppShell.tsx` (706 lines, 'use client').

Rules:

- Three screen classes with recorded layouts each.
- Phone targets are 48px+ and safe-area aware.
- Search is Cmd-K on desktop.

Acceptance:

- [x] Three-class adaptive shell with recorded per-class layout

Baseline: Implemented. AppShell shipped.

Dependencies: PLAT-1854 SkipLink; NotificationBell and PermissionNudge DISC-1268/DISC-1269 (top-bar residents).

Cross-references: Duplicate of DISC-1267 (canonical) for the same subject.

Notes: One shell component, not three: divergence between screen classes is data in one file.

### PLAT-1858 AnalogicalTransferStudio contract

What it does: Interactive Analogical Transfer and Schema Induction Studio. The header records its grounding (descriptive): Gick and Holyoak 1980/1983 cross-domain convergence schema induction; Gentner 1983 structure-mapping theory and the systematicity principle; Novick 1988 novice surface decoys versus expert relational transfer.

Repo placement: `apps/web/src/components/AnalogicalTransferStudio.tsx` (813 lines, 'use client').

Rules:

- Studio with the recorded schema-induction framing.

Acceptance:

- [x] Analogical transfer studio with recorded grounding

Baseline: Implemented. AnalogicalTransferStudio shipped.

Dependencies: AnalogicalTransferHUD (the kit HUD); analogical transfer engine entries.

Cross-references: Duplicate of DISC-1271 (canonical) for the same subject.

Notes: Surface-decoy versus relational-transfer distinction is the engine's teaching point.

### PLAT-1859 BreathingCoherenceStudio contract

What it does: Breathing coherence studio - the cardiac-coherence practice surface (icons: Activity, Heart, CheckCircle2, ChevronRight, Maximize2/Minimize2 for focus expansion), with callback-driven timed breathing phases.

Repo placement: `apps/web/src/components/BreathingCoherenceStudio.tsx` (533 lines, 'use client').

Rules:

- Timed phase engine drives the practice; fullscreen expand supported.

Acceptance:

- [x] Breathing coherence studio with expand mode

Baseline: Implemented. BreathingCoherenceStudio shipped.

Dependencies: CardiacCoherenceHUD (the kit HUD); circadian/calming entries.

Cross-references: Duplicate of DISC-1272 (canonical) for the same subject.

Notes: Pairs with the calm-sensory family: practice surfaces that lower arousal before study.

### PLAT-1860 GenerationPracticeModal contract

What it does: Generation Practice Modal (the header cites Slamecka and Graf 1978, Bjork and Bjork 2011, recorded descriptively). A 4-tier interactive generation-effect practice studio: Tier 1 stem completion (phonemic and vowel masking); Tier 2 semantic anagram (interactive token unscrambling); Tier 3 reverse query (Jeopardy formulation); Tier 4 analogy synthesis (embodied metaphor and boundary condition).

Repo placement: `apps/web/src/components/GenerationPracticeModal.tsx` (673 lines, 'use client').

Rules:

- Four recorded tiers, easiest to hardest.
- Generation before presentation, per the generation effect.

Acceptance:

- [x] Four-tier generation practice modal

Baseline: Implemented. GenerationPracticeModal shipped.

Dependencies: generation API tests DISC-1339 (the route pins); generation engine entries.

Cross-references: Duplicate of DISC-1274 (canonical) for the same subject.

Notes: With this entry the components directory second pass closes: every component file is specced.

---

_Batch 172, file 3 of 3. Entries PLAT-1856 through PLAT-1860. Sources: apps/web/src/ui/VisuallyHidden.tsx head, apps/web/src/components heads (AppShell.tsx, AnalogicalTransferStudio.tsx, BreathingCoherenceStudio.tsx, GenerationPracticeModal.tsx), 2026-11-29._
