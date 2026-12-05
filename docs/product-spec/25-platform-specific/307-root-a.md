# Platform Spec Entries - Root Files A

Platform-specific entries for the platform-specific lane. Batch 178, file 1 of 3: the repo root vein - agent pointers, community docs, and the project context docs. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1891 CLAUDE.md pointer contract

What it does: Root CLAUDE.md (5 lines): a pointer file - the project's rules and workflow for AI agents live in AGENTS.md; read it first and follow it, with an @AGENTS.md import line.

Repo placement: `CLAUDE.md`.

Rules:

- One pointer, no duplicated rules: AGENTS.md is the single source.

Acceptance:

- [x] Pointer-only CLAUDE.md

Baseline: Implemented. CLAUDE.md pointer shipped.

Dependencies: AGENTS.md (the pointed-to file; its content is external repo content, recorded descriptively wherever cited).

Notes: Pointer-not-copy means the two files can never drift.

### PLAT-1892 Code of conduct contract

What it does: Root CODE_OF_CONDUCT.md (80 lines): the Contributor Covenant - a pledge of a harassment-free community experience regardless of the recorded attribute list, and standards for a welcoming community.

Repo placement: `CODE_OF_CONDUCT.md`.

Rules:

- Contributor Covenant text, unmodified in intent.

Acceptance:

- [x] Contributor Covenant present

Baseline: Implemented. Code of conduct shipped.

Dependencies: none.

Notes: Community infrastructure for the public-release goal in the active milestone plan.

### PLAT-1893 Contributing doc contract

What it does: Root CONTRIBUTING.md (92 lines): dev setup (Node 24 minimum - CI runs on Node 24 - and npm 11), where things live, the code standards every PR is held to, and the paths to contribute a feature, a plugin or an AI provider.

Repo placement: `CONTRIBUTING.md`.

Rules:

- Requirements pinned: Node 24+, npm 11.
- Three contribution paths: feature, plugin, AI provider.

Acceptance:

- [x] Contributor guide with pinned toolchain

Baseline: Implemented. Contributing doc shipped.

Dependencies: DISC-1295 New feature scaffolder (the feature path's tool).

Notes: The plugin and AI-provider paths mirror the two extension points the architecture advertises.

### PLAT-1894 Project architecture doc contract

What it does: Root PROJECT_ARCHITECTURE.md (145 lines): "Comprehensive Architecture Blueprint and Deep Component Map", revision 2.0 post-cognitive-expansion milestone, verified against the codebase on 2026-11-21.

Repo placement: `PROJECT_ARCHITECTURE.md`.

Rules:

- Dated verification claim (2026-11-21) and revision marker.

Acceptance:

- [x] Versioned architecture reference

Baseline: Implemented. Project architecture doc shipped.

Dependencies: ARCHITECTURE.md and PLAT-1876 architecture notes (the companion architecture docs).

Notes: One of three architecture docs; each carries its own verification date.

### PLAT-1895 Project context doc contract

What it does: Root PROJECT_CONTEXT.md (89 lines): an "Autonomous Project Engineering System" discovery report, audit timestamped 2026-11-17T00:52:00Z against main @ efa6970 (the header records the then-repo path, descriptive).

Repo placement: `PROJECT_CONTEXT.md`.

Rules:

- Point-in-time discovery report, timestamped and commit-pinned.

Acceptance:

- [x] Timestamped discovery report

Baseline: Implemented. Project context doc shipped.

Dependencies: PROJECT_ROADMAP.md PLAT-1896 (the same system's roadmap output).

Notes: A snapshot document: accurate as of its pinned commit, historical afterward.

---

_Batch 178, file 1 of 3. Entries PLAT-1891 through PLAT-1895. Sources: root heads (CLAUDE.md, CODE_OF_CONDUCT.md, CONTRIBUTING.md, PROJECT_ARCHITECTURE.md, PROJECT_CONTEXT.md), 2026-11-29._
