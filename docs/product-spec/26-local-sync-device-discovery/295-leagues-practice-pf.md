# Local Sync Spec Entries - Leagues Practice PF

Local-sync and device-discovery entries for the local-sync lane. Batch 169, file 1 of 3: league social modules, practice text rendering, and the productive-failure engine. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1321 League head to head contract

What it does: Head-to-head records between two league players: duel history distilled into a rivalry summary (wins/losses/draws, accuracy, speed, current Elo gap, streaks and form). Pure domain logic over duel plus Elo event shapes; persistence gathering lives in packages/db repos/leagues.

Repo placement: `packages/core/src/leagues/headtohead.ts` (154 lines).

Rules:

- Pure domain logic; persistence stays in the db leagues repos.
- Summary covers record, accuracy, speed, Elo gap, streaks, form.

Acceptance:

- [x] Pure rivalry-summary computation

Baseline: Implemented. League head-to-head shipped.

Dependencies: db leagues repos; league Elo entries (league vein).

Cross-references: DISC-675 pins the test file.

Notes: The core/db split again: core computes the summary, db gathers the events.

### DISC-1322 League invites contract

What it does: Invite codes for remote leagues (the file marks itself INACTIVE GROUNDWORK, recorded descriptively). Privacy model: a member creates an invite by signing the SHA-256 digest of a secret code they generated. The authority stores only digests, so its state, public views and logs never contain a usable code. The secret travels once, inside the invitee's signed join, and is digested before the reducer sees it. A code is a bearer secret: anyone who has it can join until it expires, is revoked or is used up; it proves "someone with the code asked to join", not who that person is.

Repo placement: `packages/core/src/leagues/invites.ts` (48 lines).

Rules:

- Authority stores digests only; never usable codes.
- The secret travels exactly once, inside the signed join.
- Bearer semantics recorded: possession proves nothing about identity.

Acceptance:

- [x] Digest-only invite storage with recorded bearer semantics

Baseline: Implemented. League invites shipped (inactive groundwork, gated with the league-remote family).

Dependencies: league-remote family (gated modules); worker vein PLAT-1613 family.

Notes: Inactive groundwork: spec describes the shipped code as-is; activation is a separate decision.

### DISC-1323 League tournaments contract

What it does: Single-elimination tournaments over league players. Brackets are generated deterministically from seed order; each match is a duel. Zod schemas define the match shape (round, position, optional players).

Repo placement: `packages/core/src/leagues/tournaments.ts` (130 lines).

Rules:

- Deterministic brackets from seed order.
- Every match is a duel (reuses the duel machinery).

Acceptance:

- [x] Deterministic single-elimination brackets

Baseline: Implemented. League tournaments shipped.

Dependencies: league duel entries; head-to-head DISC-1321.

Notes: Determinism from seeds means any client can recompute the same bracket.

### DISC-1324 Practice to text contract

What it does: Plain-text rendering of any exercise as a front/back pair - for places that only understand text: Anki export, the card linter, printable mock exams, search indexing. Lossy by design; the interactive renderer is the real UI.

Repo placement: `packages/core/src/practice/to-text.ts` (74 lines).

Rules:

- Lossy by design; interactivity never survives to text.
- Serves four recorded consumers: Anki export, card linter, printable exams, search indexing.

Acceptance:

- [x] Lossy front/back text rendering for the four consumers

Baseline: Implemented. Practice to-text shipped.

Dependencies: practice grade (clozeBlanks, clozePrompt); exercise schema.

Notes: "Lossy by design" is the rule that keeps expectations honest at export time.

### DISC-1325 Productive failure engine contract

What it does: Productive Failure and Canonical Consolidation Cognitive Engine. Implements the two-phase Productive Failure architecture (Kapur 2008/2012/2016; Sinha and Kapur 2021, citations recorded descriptively): Phase 1 unguided exploration and problem solving on novel, complex, ill-structured problems prior to direct instruction (activating prior knowledge, uncovering structural features), then consolidation.

Repo placement: `packages/core/src/productive-failure/pf-engine.ts` (485 lines).

Rules:

- Two phases: generation/exploration before instruction, then consolidation.
- Problems are ill-structured by design.

Acceptance:

- [x] Two-phase PF engine with recorded grounding

Baseline: Implemented. Productive failure engine shipped.

Dependencies: productive-failure studio/route entries (display and HTTP side).

Cross-references: DISC-735 pins the test file.

Notes: Exploration before instruction is the ordering rule the whole engine enforces.

---

_Batch 169, file 1 of 3. Entries DISC-1321 through DISC-1325. Sources: packages/core/src heads (leagues/headtohead.ts, invites.ts, tournaments.ts, practice/to-text.ts, productive-failure/pf-engine.ts), 2026-11-29._
