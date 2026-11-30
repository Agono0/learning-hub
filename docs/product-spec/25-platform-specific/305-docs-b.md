# Platform Spec Entries - Docs B

Platform-specific entries for the platform-specific lane. Batch 176, file 2 of 3: plans, research baseline, audit, shared-changes protocol, and the SP parity matrix. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1881 Plan M6-M10 doc contract

What it does: docs/PLAN-M6-M10.md - the M6-M10 features implementation plan, ARCHIVED 2026-11-07: everything in it shipped (focus lockdown, reminders, visual learning, guilds/duels/raids, online hub). Kept for history only; active planning moved to plan-M19-M21.md. Records its baseline: main @ 8373bef, schema at migration v6, 85 tables, 678 unit tests plus 63 E2E green.

Repo placement: `docs/PLAN-M6-M10.md`.

Rules:

- Archived plans stay for history, marked with the archive date and successor.

Acceptance:

- [x] Archived plan with recorded baseline and successor

Baseline: Implemented. Plan M6-M10 doc shipped (archived).

Dependencies: plan-M19-M21.md (the active successor); CHANGELOG.md (the shipped record).

Notes: The baseline snapshot (migration v6, 85 tables, test counts) dates the plan precisely.

### PLAT-1882 Plan research doc contract

What it does: docs/PLAN-RESEARCH.md - the science behind Learning HUB (46 lines): the research baseline for the design, about 120 web-searched studies up to 2026 distilled into the key findings that shaped each subsystem, with primary sources. Example recorded: FSRS-6 beats SM-2 for 99.5% of users with 20-30% fewer reviews; default desired retention 0.9 (0.95 roughly doubles workload).

Repo placement: `docs/PLAN-RESEARCH.md`.

Rules:

- Each subsystem's design traces to distilled findings with primary sources.

Acceptance:

- [x] Research baseline with sourced findings

Baseline: Implemented. Plan research doc shipped.

Dependencies: the engine entries whose design it justifies (FSRS family).

Notes: This doc is why engine headers carry citations; both are recorded descriptively here.

### PLAT-1883 Product audit doc contract

What it does: docs/PRODUCT-AUDIT.md - the living product audit (194 lines), PRELIMINARY: started 2026-11-25 during the 100-PR quality mission. Its own caution, recorded descriptively: few TODO markers and resolvable API names do NOT establish defect-free behavior; behavioral verification (runtime flows) and systematic performance checks remain OPEN (backlog B3/B4).

Repo placement: `docs/PRODUCT-AUDIT.md`.

Rules:

- PRELIMINARY status is part of the doc: structural scans only.
- Open backlog items are named, not implied.

Acceptance:

- [x] Living audit with explicit open-work status

Baseline: Implemented. Product audit doc shipped.

Dependencies: the backlog it tracks.

Notes: The doc models the honesty rule: absence of findings is not presence of verification.

### PLAT-1884 Shared changes doc contract

What it does: docs/SHARED_CHANGES.md - lead-applied file requests (372 lines). Its protocol, recorded descriptively: workers never edit shared files (schema.ts, migrations/index.ts, apps/web/package.json, tauri.conf.json, Cargo.toml, native.yml, settings columns, the matrix doc); they append requests and the lead applies them in batches. Format: [task] file, change, why.

Repo placement: `docs/SHARED_CHANGES.md`.

Rules:

- Shared files change only through lead-applied batched requests.
- Request format recorded: task, file, change, why.

Acceptance:

- [x] Shared-file change protocol with recorded format

Baseline: Implemented. Shared changes doc shipped.

Dependencies: the shared files it names; the multi-lane spec work it coordinates.

Notes: This spec's own lane discipline (my two folders only) mirrors this protocol at the docs level.

### PLAT-1885 SP parity matrix doc contract

What it does: docs/SUPER_PRODUCTIVITY_FEATURE_MATRIX.md - the Super Productivity to Learning HUB parity matrix (151 lines), the source of truth for SP feature parity. Reference: SP master features/ tree at commit date 2026-11-22 (SP is MIT-licensed); ideas are adapted, no verbatim SP code is copied. Scope locked in Phase 1: core system only - issue integrations, sync providers, the third-party plugin API and custom CSS are out.

Repo placement: `docs/SUPER_PRODUCTIVITY_FEATURE_MATRIX.md`.

Rules:

- Parity judged against a dated upstream snapshot.
- Adaptation without verbatim copying; scope locked to the core system.

Acceptance:

- [x] Dated parity matrix with recorded scope limits

Baseline: Implemented. SP parity matrix doc shipped.

Dependencies: the SP tasks entries DISC-1276 family (what parity produced).

Notes: The dated snapshot matters: parity is against a known SP, not a moving one.

---

_Batch 176, file 2 of 3. Entries PLAT-1881 through PLAT-1885. Sources: docs heads (PLAN-M6-M10.md, PLAN-RESEARCH.md, PRODUCT-AUDIT.md, SHARED_CHANGES.md, SUPER_PRODUCTIVITY_FEATURE_MATRIX.md), 2026-11-29._
