# Local Sync Spec Entries - Docs E

Local-sync and device-discovery entries for the local-sync lane. Batch 177, file 2 of 3: the UX audits, worker self-hosting, the active milestone plan, and the ADR directory. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1386 UX audit second pass doc contract

What it does: docs/ux-audit.md - the Experience Designer's current-state audit (145 lines, 2026-11-18 second pass), following up ui-ux-map. Records that the first audit's P0 token work (mode-scoped --text-* tokens, accent aliasing, ghost-class cleanup, dead motion utilities, surface-variant policy) has LANDED; this pass verifies what remains, with fresh evidence.

Repo placement: `docs/ux-audit.md`.

Rules:

- Follow-up audits verify prior findings landed before listing new ones.

Acceptance:

- [x] Verification-first follow-up audit

Baseline: Implemented. UX audit second pass shipped.

Dependencies: DISC-1384 ui-ux-map (the first pass).

Notes: Audits that re-check their own findings create a landed/open ledger instead of a pile.

### DISC-1387 UX audit motion pass doc contract

What it does: docs/ux-audit-2026-11.md - the motion-pass follow-up audit (97 lines): a 3-agent read of the design tokens, kit, shell, dashboard, review, settings, studios and mobile patterns after the motion pass (PR #106), recording what was found, what the branch fixed (page/component layer only), and the kit-layer fix-list that remains.

Repo placement: `docs/ux-audit-2026-11.md`.

Rules:

- Records found, fixed, and remaining as three separate lists.
- Fix scope stated: page/component layer only.

Acceptance:

- [x] Three-list audit with stated fix scope

Baseline: Implemented. UX audit motion pass shipped.

Dependencies: the motion pass PR; DISC-1386 (the previous pass).

Notes: Found/fixed/remaining is the audit closeout pattern this spec also uses.

### DISC-1388 Worker self hosting doc contract

What it does: docs/worker-self-hosting.md - self-hosting guide for the Cloudflare engagement worker (@learning-hub/worker, 159 lines): deployment walkthrough opening with an architecture section on what the worker does and does not do.

Repo placement: `docs/worker-self-hosting.md`.

Rules:

- Deployment guide scoped to the engagement worker, with explicit does/does-not boundaries.

Acceptance:

- [x] Self-hosting guide with capability boundaries

Baseline: Implemented. Worker self-hosting doc shipped.

Dependencies: worker vein PLAT-1613 family (the deployable).

Notes: The does-not-do section is what keeps self-hosters from expecting the web app's backend in the worker.

### DISC-1389 Plan M19-M21 doc contract

What it does: docs/plan-M19-M21.md - the active milestone plan (57 lines), decided 2026-11-07 in a planning interview with the maintainer, superseding the pruned README roadmap and the archived PLAN-M6-M10. Audience goal: public release. Platform priority: cross-platform parity. Scope strategy: staged - each milestone ships green.

Repo placement: `docs/plan-M19-M21.md`.

Rules:

- One active plan; supersessions recorded.
- Staged scope: each milestone ships green.

Acceptance:

- [x] Active milestone plan with recorded goals

Baseline: Implemented. Plan M19-M21 doc shipped.

Dependencies: PLAT-1881 Plan M6-M10 doc (the archived predecessor).

Notes: "Ships green per milestone" is the release discipline the CI gate enforces mechanically.

### DISC-1390 ADR directory contract

What it does: docs/adr/ - the Architecture Decision Records: short documents capturing WHY the architecture is the way it is, so future contributors (human or AI) do not undo a decision without knowing what it protects. README.md carries the decision table with statuses.

Repo placement: `docs/adr/` (README.md plus four records).

Rules:

- ADRs record why, including what each decision protects.
- One index table with per-decision status.

Acceptance:

- [x] Indexed ADR directory

Baseline: Implemented. ADR directory shipped.

Dependencies: DISC-1391 and DISC-1392 (the four records).

Notes: "What it protects" is the anti-reversion mechanism: a decision without a recorded reason looks reversible.

---

_Batch 177, file 2 of 3. Entries DISC-1386 through DISC-1390. Sources: docs heads (ux-audit.md, ux-audit-2026-11.md, worker-self-hosting.md, plan-M19-M21.md, adr/README.md), 2026-11-29._
