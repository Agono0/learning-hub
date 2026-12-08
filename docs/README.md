# Docs index

Everything worth reading, in one place. Start with [`AGENTS.md`](../AGENTS.md)
(the operating manual) and [`ARCHITECTURE.md`](../ARCHITECTURE.md). If you are about to open a
PR, read [`working-on-this-repo.md`](working-on-this-repo.md) first: it has the commands that
work today and the generated files that fail a test after the merge.

## Product & research

| Doc                                            | What it is                                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [learning-science.md](learning-science.md)     | Every technique behind the app, 300 BC → today: origin, evidence, where it lives in the code                        |
| [prototype-exemplar.md](prototype-exemplar.md) | The categorization studio: Rosch/Nosofsky science, TSC/CTS/MCD/CRI metrics, study planner, persistence, host parity |
| [PLAN-RESEARCH.md](PLAN-RESEARCH.md)           | The research baseline (~120 studies) with primary sources                                                           |
| [CHANGELOG.md](../CHANGELOG.md)                | What shipped when                                                                                                   |

## Curriculum

| Doc                                                                      | What it is                                                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| [curriculum/PROMPT.md](curriculum/PROMPT.md)                             | The copy-paste prompt that makes any AI write an LHCF course (generated) |
| [curriculum/lhcf.schema.json](curriculum/lhcf.schema.json)               | The LHCF v1 JSON schema (generated)                                      |
| [adr/0003-curriculum-format-lhcf.md](adr/0003-curriculum-format-lhcf.md) | Why the format is a public contract                                      |

Both curriculum docs are **generated** — `npm run docs:curriculum` — and a drift test fails if
they go stale.

## Engineering reference

| Doc                                                                | What it is                                                                                                          |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| [checks-without-install.md](checks-without-install.md)             | The checks that run with no install, their times, and the tools that really need one                                |
| [working-on-this-repo.md](working-on-this-repo.md)                 | The commands that work today, the typecheck that fits a small box, the generated files that bite                    |
| [verifying-your-work.md](verifying-your-work.md)                   | The traps: the test command that never loads the file, the typecheck the box kills, the wildcard delete             |
| [lane-catalogs.md](lane-catalogs.md)                               | Where a string is authored, and which catalog files are generated rather than written                               |
| [ENGINE-REFERENCE.md](ENGINE-REFERENCE.md)                         | API details: review pipeline, repos, event bus                                                                      |
| [TEST_INFRA.md](TEST_INFRA.md)                                     | The test pyramid: unit, dual-driver DB, opaque-box E2E tiers                                                        |
| [contracts.md](contracts.md)                                       | The stable interface contracts (deps, repos, handlers, transport, AI, plugins)                                      |
| [tech-debt.md](tech-debt.md)                                       | The Architect's prioritized, evidence-backed debt register                                                          |
| [adr/](adr/README.md)                                              | Architecture decision records (one codebase, migrations, LHCF)                                                      |
| [search.md](search.md)                                             | Search: FTS5 surfaces, card corpus, LIKE fallback, ⌘K recents                                                       |
| [accessibility.md](accessibility.md)                               | The a11y standards: 44px law, focus ring, skip link, motion                                                         |
| [decisions/DECISIONS.md](decisions/DECISIONS.md)                   | The append-only decision record both sides write to                                                                 |
| [guards-not-in-the-merge-path.md](guards-not-in-the-merge-path.md) | The night a feature shipped past every guard, and the rule that follows                                             |
| [generated-artefacts.md](generated-artefacts.md)                   | The committed files a script owns, and which gate catches each one going stale                                      |
| [landing-audit-method.md](landing-audit-method.md)                 | Did the landing land: the ancestry check, and the shapes that look wrong and are not                                |
| [INVISIBLE-BRANCHES.md](INVISIBLE-BRANCHES.md)                 | Pull requests the owner cannot see: which of their branches carry work main does not have, and how the count narrowed from 275 to 90 |
| [known-red-baseline.md](known-red-baseline.md)                     | The failures one full run recorded, so a new one can be told apart                                                  |
| [CORE-MODULES-WITH-NO-READER.md](CORE-MODULES-WITH-NO-READER.md)   | Every `packages/core/src` module with tests and no reader, sorted by what wiring it would take (companion to #8000) |

## Plans

| Doc                                                  | What it is                                                                                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| [plans/MASTER-FIX-PLAN.md](plans/MASTER-FIX-PLAN.md) | Full project audit (2026-11-08): 26 findings F-01–F-26 with per-finding specs, commit-level runbooks, and the P0–P4 execution roadmap |

## Mega-run (delta OTA · Max Focus · Super Productivity)

Landed on `main` (built on `feature/mega-run`, which no longer exists); the run's working docs and the per-task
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
| [verify-changed.md](verify-changed.md)           | The typecheck and tests for the files a branch changed, in one command                       |
