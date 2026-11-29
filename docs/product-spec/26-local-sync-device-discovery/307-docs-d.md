# Local Sync Spec Entries - Docs D

Local-sync and device-discovery entries for the local-sync lane. Batch 177, file 1 of 3: the learning-science catalog, tech-debt register, and the UI design docs. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1381 Learning science catalog doc contract

What it does: docs/learning-science.md - the learning-science catalog "300 BC to today" (846 lines): every learning technique behind the app, where it came from, what the evidence says, and exactly where it lives in the code. PLAN-RESEARCH.md is the research baseline with primary sources; this document is the technique-by-technique map.

Repo placement: `docs/learning-science.md`.

Rules:

- Every technique mapped to where it lives in the code.
- Evidence summarized per technique, sources in the baseline doc.

Acceptance:

- [x] Technique-to-code catalog

Baseline: Implemented. Learning science catalog shipped.

Dependencies: PLAT-1882 Plan research doc (the sourced baseline).

Notes: The map that answers "where does technique X live" without reading the whole tree.

### DISC-1382 Tech debt register doc contract

What it does: docs/tech-debt.md - the technical-debt register (197 lines), maintained by the architecture agent per its header (recorded descriptively). Prioritized, evidence-backed, incremental: every item states the demonstrated problem and the smallest safe fix path; nothing asks for a rewrite.

Repo placement: `docs/tech-debt.md`.

Rules:

- Every item: demonstrated problem plus smallest safe fix.
- No rewrites proposed anywhere in the register.

Acceptance:

- [x] Evidence-backed incremental debt register

Baseline: Implemented. Tech debt register shipped.

Dependencies: ARCHITECTURE.md (the "why" companion).

Notes: "Smallest safe fix" as register policy is what keeps debt work shippable.

### DISC-1383 UI design signature doc contract

What it does: docs/ui-design-signature.md - the design language of the web app in one document (300 lines). Points at its agent-facing form (.claude/skills/ui-signature/SKILL.md, the load-first skill for UI work), its evidence base (docs/ui-ux-map.md, full audit 2026-11-18), and its implementation plan (docs/ui-ux-next-plan.md). References AGENTS.md section 5 and its hard rules, recorded descriptively.

Repo placement: `docs/ui-design-signature.md`.

Rules:

- One document owns the design language; other UI docs cite it.

Acceptance:

- [x] Single design-language doc with recorded companions

Baseline: Implemented. UI design signature doc shipped.

Dependencies: DISC-1384 ui-ux-map (evidence), DISC-1385 ui-ux-next-plan (execution).

Notes: The clay surfaces, motion law and calm-copy rules trace here.

### DISC-1384 UI UX map doc contract

What it does: docs/ui-ux-map.md - the full UI/UX audit of apps/web as of 2026-11-18 (438 lines). Read-only investigation: every claim cites file:line evidence, meant to feed the modernization effort; nothing was "fixed" in code by the audit itself. Method: code reading only (the header cites AGENTS.md rule 17 - no local builds or dev servers - recorded descriptively).

Repo placement: `docs/ui-ux-map.md`.

Rules:

- Every claim carries file:line evidence.
- Audit is read-only; fixes are separate work.

Acceptance:

- [x] Evidence-cited full-app UI audit

Baseline: Implemented. UI UX map doc shipped.

Dependencies: DISC-1383 (the language it evidences); DISC-1385 (the plan it drives).

Notes: Audit-without-fix discipline keeps findings from smuggling in changes.

### DISC-1385 UI UX next plan doc contract

What it does: docs/ui-ux-next-plan.md - the UI/UX modernization execution plan (361 lines), driven by ui-ux-map's P0/P1 evidence and governed by ui-design-signature. Its executor constraints, recorded descriptively: no local builds or dev servers ever; verification is always npm run typecheck, npm run lint, npm test; tests are never skipped.

Repo placement: `docs/ui-ux-next-plan.md`.

Rules:

- Execution driven by cited evidence, governed by the design signature.
- Verification through typecheck/lint/test only.

Acceptance:

- [x] Evidence-driven modernization plan with verification rules

Baseline: Implemented. UI UX next plan doc shipped.

Dependencies: DISC-1383, DISC-1384.

Notes: The plan doc closes the trio: language, evidence, execution.

---

_Batch 177, file 1 of 3. Entries DISC-1381 through DISC-1385. Sources: docs heads (learning-science.md, tech-debt.md, ui-design-signature.md, ui-ux-map.md, ui-ux-next-plan.md), 2026-11-29._
