# Platform Spec Entries - Core Second Pass A

Platform-specific entries for the platform-specific lane. Batch 168, file 1 of 3: core subdirectory second pass opens - WCAG engine, Anki notetype, and the blueprint module trio. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1822 WCAG engine contract

What it does: WCAG 2.2 Accessibility Engine and Conformance Logic (the header names the W3C WCAG 2.2 AAA standard, recorded descriptively). Pure mathematical and algorithmic validation for: contrast ratios (SC 1.4.3 AA, SC 1.4.6 AAA, SC 1.4.11 non-text); target size minimums (SC 2.5.8 AA, SC 2.5.5 AAA, and the Learning HUB 44px law); roving tabindex navigation state machines for composite widgets (SC 2.1.1, SC 2.1.2, SC 2.4.7); ARIA live region announcement queuing and deduplication (SC 4.1.3); and the screen-reader friendly flashcard state machine (SC 1.3.1, SC 2.2.2).

Repo placement: `packages/core/src/a11y/wcag.ts` (515 lines).

Rules:

- Pure validation logic: five recorded concern areas with their success criteria.
- The 44px target law is enforced alongside the WCAG minimums.

Acceptance:

- [x] Five-area pure WCAG validation engine

Baseline: Implemented. WCAG engine shipped.

Dependencies: a11y compliance tests (apps/web/tests a11y vein); motion law entries.

Notes: The engine is where the a11y contract tests get their math.

### PLAT-1823 Anki notetype contract

What it does: Anki note-type handling for the importer: normalizeAnswerSource, parseTemplate, validateTemplate and UnsupportedModelError from the template module, with NOTETYPE_LIMITS of maxFields 100 and maxTemplates 100.

Repo placement: `packages/core/src/anki-import/notetype.ts` (92 lines).

Rules:

- Hard limits: 100 fields, 100 templates per note type.
- Unsupported models raise UnsupportedModelError rather than degrading silently.

Acceptance:

- [x] Notetype limits and typed unsupported-model failure

Baseline: Implemented. Anki notetype shipped.

Dependencies: anki template module (parseTemplate, validateTemplate); anki import route vein.

Notes: Explicit limits keep a hostile .apkg from spraying unbounded field maps into the import pipeline.

### PLAT-1824 Blueprint messages contract

What it does: Plain-language rewrites of blueprint validation issues, for people rather than for logs. validateBlueprint keeps its precise, machine-friendly messages; UIs call explainIssue when they show them to a learner. Includes a FIELD_NAMES map humanizing field ids.

Repo placement: `packages/core/src/blueprint/messages.ts` (93 lines).

Rules:

- Machine messages stay on validateBlueprint; explainIssue is the human layer.
- Field names rewrite through the recorded map.

Acceptance:

- [x] Human rewrite layer over machine validation messages

Baseline: Implemented. Blueprint messages shipped.

Dependencies: PLAT-1826 blueprint validate (the message source).

Notes: Same pattern as session-fatigue's report module: precision for logs, language for learners.

### PLAT-1825 Blueprint samples contract

What it does: Three ready-to-install study methods written in the blueprint format (retrievalSprint is the first). They double as the format's reference examples and as test fixtures, each run through validateBlueprint.

Repo placement: `packages/core/src/blueprint/samples.ts` (187 lines).

Rules:

- Exactly three sample blueprints.
- Every sample must pass validateBlueprint (they are fixtures too).

Acceptance:

- [x] Three validated reference blueprints

Baseline: Implemented. Blueprint samples shipped.

Dependencies: PLAT-1826 (validateBlueprint); blueprint schema.

Notes: Samples as fixtures means a format change breaks the build, not the user.

### PLAT-1826 Blueprint validate contract

What it does: Blueprint validation: zod shape first, then the semantic rules a schema cannot express. Never throws; returns every problem at once so an author can fix a blueprint in one pass.

Repo placement: `packages/core/src/blueprint/validate.ts` (241 lines).

Rules:

- Two phases: schema shape, then semantic rules.
- Never throws; accumulates every issue in one pass.

Acceptance:

- [x] Two-phase non-throwing validation with full issue accumulation

Baseline: Implemented. Blueprint validate shipped.

Dependencies: blueprint schema (BLUEPRINT_LIMITS, blueprintSchema); PLAT-1824 (the human layer).

Notes: One-pass issue accumulation is the authoring-experience rule: no fix-one-revalidate-one loops.

---

_Batch 168, file 1 of 3. Entries PLAT-1822 through PLAT-1826. Sources: packages/core/src heads (a11y/wcag.ts, anki-import/notetype.ts, blueprint/messages.ts, samples.ts, validate.ts), 2026-11-29._
