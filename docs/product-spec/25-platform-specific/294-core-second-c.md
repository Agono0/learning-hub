# Platform Spec Entries - Core Second Pass C

Platform-specific entries for the platform-specific lane. Batch 168, file 3 of 3: interference pair analysis, knowledge graph traversal, and knowledge space theory. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1832 Interference evidence contract

What it does: Behavioural evidence for one lookalike pair: does a card fail more often right after its lookalike was reviewed? Reviews of card X count as "exposed" when the other card was reviewed within the lag window just before. The header records the caution (descriptive): this is observational (cards reviewed together may share a hard topic) and reviews of one card are not independent, so even the Newcombe interval is optimistic - a pair is called interfering only when the whole interval is above 5 points and each group has at least 8 reviews.

Repo placement: `packages/core/src/interference/evidence.ts` (114 lines).

Rules:

- Interfering verdict requires the whole interval above 5 points AND at least 8 reviews per group.
- Observational caveats are part of the contract, not footnotes.

Acceptance:

- [x] Conservative interference verdict thresholds

Baseline: Implemented. Interference evidence shipped.

Dependencies: interference cues (INF_DEFAULTS, wilson); PLAT-1833 similarity (pair formation).

Notes: The 5-point plus 8-review double gate keeps noise from labeling innocent card pairs.

### PLAT-1833 Interference similarity contract

What it does: Text similarity for cues and targets, plus the kind of pair they make. normalize() lower-cases text with punctuation and spacing collapsed (Unicode-aware: letters and numbers kept, everything else to single spaces). Built on jaccard, tokens and the PairKind type from cues.

Repo placement: `packages/core/src/interference/similarity.ts` (119 lines).

Rules:

- Unicode-aware normalization before any similarity math.
- Jaccard over token sets is the similarity measure.

Acceptance:

- [x] Normalized token similarity with pair typing

Baseline: Implemented. Interference similarity shipped.

Dependencies: interference cues (INF_DEFAULTS, jaccard, tokens, PairKind).

Notes: Normalization rules decide what counts as a lookalike; they are recorded exactly.

### PLAT-1834 Knowledge graph traversal contract

What it does: Knowledge Graph Traversal, Optimal Learning Paths and Bottleneck Analysis. Implements (header, recorded descriptively): optimal sequential learning path generation - topologically ordered traversal of unmastered transitive prerequisites with personalized review modality assignments; critical curriculum bottleneck detection - prerequisite fan-out to pinpoint single-point-of-failure concepts blocking downstream advancement; cross-domain conceptual synthesis - deep analogies between distinct disciplines for Socratic dialogue and creative transfer practice.

Repo placement: `packages/core/src/knowledge-graph/traversal.ts` (346 lines).

Rules:

- Paths are topological over unmastered transitive prerequisites.
- Bottlenecks rank by prerequisite fan-out.

Acceptance:

- [x] Path generation, bottleneck detection, cross-domain synthesis

Baseline: Implemented. Knowledge graph traversal shipped.

Dependencies: knowledge-graph vein entries; BKT mastery (the unmastered set).

Notes: Fan-out bottlenecking is what surfaces "learn this one concept to unblock twelve."

### PLAT-1835 Canonical knowledge spaces contract

What it does: Canonical Benchmark Knowledge Spaces for practice, assessment and research. Calibrated spaces across four recorded domains: elementary algebra and polynomial functions; data structures and graph algorithms; neurobiology of synaptic plasticity and long-term potentiation; distributed systems and high-availability architecture.

Repo placement: `packages/core/src/knowledge-space/canonical-spaces.ts` (384 lines).

Rules:

- Four calibrated benchmark spaces, fixed and reference-grade.

Acceptance:

- [x] Four canonical benchmark spaces

Baseline: Implemented. Canonical knowledge spaces shipped.

Dependencies: PLAT-1836 well-graded (the theory they instantiate).

Cross-references: Duplicate of PLAT-1451 (canonical) for the same subject.

Notes: Fixed benchmarks make knowledge-space behavior comparable across runs and studies.

### PLAT-1836 Well graded spaces contract

What it does: Well-Graded Knowledge Structures, Learning Spaces, and Learning Path Enumeration. Implements (header, recorded descriptively): well-gradedness verification (Doignon and Falmagne 1999; Falmagne and Doignon 2011 "Learning Spaces"); the geodesic metric property - shortest path in the state graph equals the symmetric difference d(K, L); pedagogical learning path (gradation chain) enumeration from the empty state to Q; step-gap detection and repair.

Repo placement: `packages/core/src/knowledge-space/well-graded.ts` (194 lines).

Rules:

- Well-gradedness is verified, not assumed.
- Learning paths enumerate as gradation chains from empty to full.
- Step gaps are detected and repaired.

Acceptance:

- [x] Well-gradedness verification with path enumeration and gap repair

Baseline: Implemented. Well-graded spaces shipped.

Dependencies: knowledge-space vein entries; PLAT-1835 (the canonical instances).

Notes: The theory layer under the knowledge-space feature: states, gradations, and the paths between them.

---

_Batch 168, file 3 of 3. Entries PLAT-1832 through PLAT-1836. Sources: packages/core/src heads (interference/evidence.ts, interference/similarity.ts, knowledge-graph/traversal.ts, knowledge-space/canonical-spaces.ts, well-graded.ts), 2026-11-29._
