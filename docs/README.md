# Docs index

Everything worth reading, in one place. Start with [`AGENTS.md`](../AGENTS.md)
(the operating manual) and [`ARCHITECTURE.md`](../ARCHITECTURE.md).

## Product & research

| Doc                                            | What it is                                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [learning-science.md](learning-science.md)     | Every technique behind the app, 300 BC → today: origin, evidence, where it lives in the code                        |
| [prototype-exemplar.md](prototype-exemplar.md) | The categorization studio: Rosch/Nosofsky science, TSC/CTS/MCD/CRI metrics, study planner, persistence, host parity |
| [PLAN-RESEARCH.md](PLAN-RESEARCH.md)           | The research baseline (~120 studies) with primary sources                                                           |
| [CHANGELOG.md](../CHANGELOG.md)                | What shipped when                                                                                                   |

## Curriculum

| Doc                                                                        | What it is                                                               |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [curriculum/PROMPT.md](curriculum/PROMPT.md)                               | The copy-paste prompt that makes any AI write an LHCF course (generated) |
| [curriculum/lhcf.schema.json](curriculum/lhcf.schema.json)                 | The LHCF v1 JSON schema (generated)                                      |
| [adr/0003-curriculum-format-lhcf.md](adr/0003-curriculum-format-lhcf.md)   | Why the format is a public contract                                      |
| Both curriculum docs are **generated** — `npm run docs:curriculum` — and a |
| drift test fails if they go stale.                                         |
| ------------------------------------------------------------------------   | ------------------------------------------------------------------------ |

## Engineering reference

| Doc                                        | What it is                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| [ENGINE-REFERENCE.md](ENGINE-REFERENCE.md) | API details: review pipeline, repos, event bus                                 |
| [TEST_INFRA.md](TEST_INFRA.md)             | The test pyramid: unit, dual-driver DB, opaque-box E2E tiers                   |
| [contracts.md](contracts.md)               | The stable interface contracts (deps, repos, handlers, transport, AI, plugins) |
| [tech-debt.md](tech-debt.md)               | The Architect's prioritized, evidence-backed debt register                     |
| [adr/](adr/README.md)                      | Architecture decision records (one codebase, migrations, LHCF)                 |
| ------------------------------------------ | --------------------------------------------------------------                 |
| [search.md](search.md)                     | Search: FTS5 surfaces, card corpus, LIKE fallback, ⌘K recents                  |
| [accessibility.md](accessibility.md)       | The a11y standards: 44px law, focus ring, skip link, motion                    |

## Every other doc

The table below is the rest of the top-level documents in this folder, so none of them is reachable
only by guessing a path. `packages/core/src/observability/contributor-docs.ts` fails the build if a new
top-level doc is added without a link from this index.

| Doc | What it is |
| --- | --- |
| [ARENA-3D.md](ARENA-3D.md) | Review Arena (3D) |
| [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md) | Implementation status |
| [LEAGUES.md](LEAGUES.md) | Competitive Leagues (lh-leagues/v1) |
| [PRODUCT-AUDIT.md](PRODUCT-AUDIT.md) | Product audit — Learning HUB (PRELIMINARY) |
| [accessibility-controls.md](accessibility-controls.md) | Shared control accessibility, bundle 10a |
| [accessibility-overlays.md](accessibility-overlays.md) | Shared overlay accessibility, bundle 10b |
| [backup-inspection.md](backup-inspection.md) | Inspect a backup before restoring |
| [backup-restore-sessions.md](backup-restore-sessions.md) | A restore must not change who can sign in |
| [ci.md](ci.md) | CI |
| [commands-and-hotkeys.md](commands-and-hotkeys.md) | Commands, quick switcher and hotkeys |
| [context-variability.md](context-variability.md) | Context Variability Studio |
| [course-authoring.md](course-authoring.md) | Course authoring workbench |
| [course-path.md](course-path.md) | Course path |
| [databases-core.md](databases-core.md) | Database and view contracts, bundle 3a |
| [databases-persistence.md](databases-persistence.md) | Local database persistence, bundle 3b |
| [design-marketplace-threat-model.md](design-marketplace-threat-model.md) | Design marketplace threat model |
| [design-systems.md](design-systems.md) | Design systems: theme data format and token registry |
| [elaborative-interrogation.md](elaborative-interrogation.md) | Elaborative Interrogation |
| [embodied-learning.md](embodied-learning.md) | Embodied Learning & Gesture Studio |
| [error-handling.md](error-handling.md) | Error handling — one voice for every failure |
| [exam-prep-guided.md](exam-prep-guided.md) | Guided exam preparation |
| [exam-prep.md](exam-prep.md) | Exam prep |
| [focus-timer.md](focus-timer.md) | Global focus timer — architecture |
| [guards-not-in-the-merge-path.md](guards-not-in-the-merge-path.md) | Guards that are not in the merge path |
| [interference.md](interference.md) | Interference & Lookalikes |
| [journal-history.md](journal-history.md) | Read saved Journal history |
| [known-red-baseline.md](known-red-baseline.md) | Known-red baseline |
| [leagues-remote-threat-model.md](leagues-remote-threat-model.md) | Remote leagues: threat model |
| [motion-blueprint.md](motion-blueprint.md) | Motion blueprint — the calm motion system |
| [motion-summary.md](motion-summary.md) | Motion system — what shipped and how to use it |
| [notes-unsaved-edits.md](notes-unsaved-edits.md) | Unsaved edits in Notes |
| [notifications.md](notifications.md) | Notification Center — user-managed delivery |
| [pages-workspace-core.md](pages-workspace-core.md) | Pages and workspace core, bundle 2a |
| [pages-workspace-persistence.md](pages-workspace-persistence.md) | Local pages, workspace and legacy note projection, bundle 2b |
| [permissions.md](permissions.md) | Device Permissions — architecture |
| [readiness.md](readiness.md) | Exam readiness |
| [reading-library.md](reading-library.md) | Find sources in the Reading library |
| [render-verification.md](render-verification.md) | Render verification |
| [scoped-search.md](scoped-search.md) | Scoped library search |
| [settings-calendar-appearance.md](settings-calendar-appearance.md) | Calendar, appearance, notification gate and scene sharing (L3 B) |
| [share-channels.md](share-channels.md) | Shared Material Channels (lh-share/v2) |
| [study-blueprints.md](study-blueprints.md) | Study blueprints |
| [study-session.md](study-session.md) | Study session |
| [ui-design-signature.md](ui-design-signature.md) | Learning HUB — UI Design Signature |
| [ui-ux-map.md](ui-ux-map.md) | UI/UX Map — Learning HUB web app |
| [ui-ux-next-plan.md](ui-ux-next-plan.md) | UI/UX Modernization Plan — Learning HUB web |
| [ux-audit-2026-11.md](ux-audit-2026-11.md) | UX Audit — 2026-11 (motion-pass follow-up) |
| [ux-audit.md](ux-audit.md) | UX Audit — Learning HUB web app (2026-11-18, second pass) |
| [web-offline-and-performance.md](web-offline-and-performance.md) | Web performance and offline behaviour |
| [world-explorer.md](world-explorer.md) | Study landmarks on the focus island |

## Plans

| Doc                                                  | What it is                                                                                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| [plans/MASTER-FIX-PLAN.md](plans/MASTER-FIX-PLAN.md) | Full project audit (2026-11-08): 26 findings F-01–F-26 with per-finding specs, commit-level runbooks, and the P0–P4 execution roadmap |

## Mega-run (delta OTA · Max Focus · Super Productivity)

Landed on `feature/mega-run`; the run's working docs and the per-task
handoffs (`handoffs/` — one per task) live here too.

| Doc                                                                          | What it is                                                                                                                                  |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| [ARCHITECTURE_NOTES.md](ARCHITECTURE_NOTES.md)                               | Pre-run stack map (§1–11) + the post-run map (§12): task domain, update stack, Max Focus native layer, SP page set — every claim path-cited |
| [updates.md](updates.md)                                                     | Delta OTA architecture: channels, manifest/pointer protocol, A/B slots, key ceremony, rollback, Play policy                                 |
| [max-focus.md](max-focus.md)                                                 | Max Focus architecture: tiers, PIN vault, allowlists, store disclosures                                                                     |
| [MAX_FOCUS_TESTPLAN.md](MAX_FOCUS_TESTPLAN.md)                               | Every escape route × tier × platform with expected behavior                                                                                 |
| [tasks.md](tasks.md)                                                         | The SP task domain: data model over migrations 031–034, short-syntax reference, exclusivity rules, repeats/reminders/evaluation             |
| [SUPER_PRODUCTIVITY_FEATURE_MATRIX.md](SUPER_PRODUCTIVITY_FEATURE_MATRIX.md) | All 44 SP modules → honest status with closing-task refs + coverage summary                                                                 |
| [LIMITATIONS.md](LIMITATIONS.md)                                             | Hard platform limits (Ctrl+Alt+Del, Play policy, Device Owner) + the run-discovered ones (exact alarms, desktop-only idle, local stores)    |
| [SHARED_CHANGES.md](SHARED_CHANGES.md)                                       | The lead-applied shared-file request log — all requests applied and verified (X-02)                                                         |
| [handoffs/](handoffs/)                                                       | Per-task handoffs: deliverable paths, owner notes, verification state (33 audit stubs added by X-03)                                        |

## Platforms & integrations

| Doc                                              | What it is                                                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| [native.md](native.md)                           | Tauri shell: Windows + Android, OPFS, the hub worker                                         |
| [ai-providers.md](ai-providers.md)               | Providers, prompt transport, test-enforced manual modes                                      |
| [plugins.md](plugins.md)                         | The plugin contract and event bus                                                            |
| [api-server.md](api-server.md)                   | The headless REST server                                                                     |
| [worker-self-hosting.md](worker-self-hosting.md) | Cloudflare Worker self-hosting: D1, Durable Objects, study rooms, boss raids, public library |
