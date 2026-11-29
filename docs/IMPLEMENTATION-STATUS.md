# Implementation status

Single tracker for turning the product spec (`docs/product-spec/`, branch `docs/product-spec-1`, PR #206) into running code. If you pick something up, claim it here in the same PR that starts the work.

Rules for every implementation PR:

- One big PR per bundle (or per coherent slice of a bundle). No tiny PRs, no branch sprawl, branch name `feat/<bundle-id>-<slice>`.
- Say in the PR description: what, why, spec ids covered, tests, how it was verified, honest gaps. Code carries accurate comments that explain intent and invariants, not restating the line.
- Tick spec boxes only for what was run and tested. A box that is not fully done is `[~]` with a note, never `[x]`.
- Schema, migration and dependency additions are allowed when the spec needs them. List each one in the PR description and in the "Schema, dependency and risk register" below. Migration numbers: take the next free number on main at merge time and rebase onto it.
- Economy mutation, sync and secret handling changes: say so at the top of the PR and document the invariant that is kept.
- Local checks before pushing: typecheck of the touched workspaces, eslint and prettier on changed files, vitest for the touched code. CI runs only what the change affects (docs/ci.md).
- Merge in pairs (ours plus bro's) when both are green and conflict-free on exact heads. Never deploy or publish.

Status values: `open`, `claimed by <who>`, `in PR #N`, `merged <sha>`.

## Bundles

Each bundle is roughly a tenth of the spec by feature count and groups folders that share code. Folder `23-brainstorm-original-ideas` is ideas only and is never implemented as written. Folders 28 to 30 (bro's lane, in review) join bundle 10 when merged into the spec.

| #   | Bundle                                           | Spec folders                     | Depends on             | Owner            | Status                                          |
| --- | ------------------------------------------------ | -------------------------------- | ---------------------- | ---------------- | ----------------------------------------------- |
| 1   | Block model and editor core                      | 02                               | none                   | Integrator       | 1a merged (#225), 1b next                       |
| 2   | Pages, workspace, linking and knowledge          | 04, 05                           | 1 (slice 1)            | bro              | pages core 2a merged (#235)                     |
| 3   | Databases and views                              | 03                               | 1 (slice 1), 2 (pages) | open             | open                                            |
| 4   | Design marketplace and page designer             | 06, 07                           | 1 for page designer    | Agent (bundle 4) | theme slice 1 merged (#224)                     |
| 5   | Ambient focus and settings, i18n                 | 08, 13                           | none                   | Agent (bundle 5) | 5a (#229), 5b (#234) merged; 5c to 5e in review |
| 6   | Collaboration, history and sync                  | 09, 12, 26                       | 1, 2                   | open             | open                                            |
| 7   | Permissions, security and private vault          | 11, 27                           | 2                      | open             | open                                            |
| 8   | Learning integration, capture, reading, planning | 10, 17, 18, 19                   | 1, 2                   | open             | open                                            |
| 9   | Forms, sites, automations, plans, export         | 14, 15                           | 1, 2, 3                | Ag               | 9a (#228) merged; 9e in review                  |
| 10  | Platform, courses, social, observability, Arabic | 16, 20, 21, 22, 24, 25, 28 to 30 | varies                 | bro              | 10a merged (#226)                               |

Bro (and extra agents) can take any `open` bundle. Start with the ones that have no dependency (5, 4 token and theme half, 10 slices that touch existing code) while bundle 1 slice 1 lands.

## Slices

A bundle ships as several big PRs. Each slice lists the spec ids it closes.

### Bundle 1. Block model and editor core (02)

| Slice | Content                                                                                                                                                                                              | Spec ids                                          | Status                 |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------- |
| 1a    | Pure block core in `packages/core/src/blocks`: ids, fractional order, type registry with typed props, rich text runs, tree operations and integrity check, nesting rules, markdown mapping both ways | BLK-001.2, 002, 003, 004, 005, 006, 009, 020, 021 | merged (#225, a57b6c6) |
| 1b    | Storage: `blocks` table, migration, repository (tree read, insert, move, update, soft delete, restore), sync set, existing-note migration                                                            | BLK-001.1, 001.3, 001.4, 007, 008, 010            | open                   |
| 1c    | Editor UI: block renderer and editing mechanics, slash menu, drag handles, selection, autoformat, undo                                                                                               | BLK-02x to 06x, editor folders 03 to 07           | open                   |
| 1d    | Block types: callout, toggle, quote, code, table, media, learning blocks (bullet to card)                                                                                                            | folder 02 files 04, 09, 14 to 16, 29 to 31        | open                   |

### Bundle 9. Forms, sites, automations, plans, export (14, 15)

| Slice | Content                                                                                                                                                                                                                                                                                      | Spec ids                                                                    | Status        |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------- |
| 9a    | Notes transfer: workspace/note export as Markdown bundle, CSV and verified zip archive with manifest; Markdown/Obsidian folder, CSV and archive import with dry-run report, fingerprint confirm, saved mappings, repeat-import identity and rollback; file names that keep the user's script | XAR-001, 002, 004, 005; IPT-001, 002, 003, 004 (each `[~]`, gaps in the PR) | merged (#228) |
| 9b    | Forms: schema, renderer, submissions                                                                                                                                                                                                                                                         | folder 14 forms files                                                       | open          |
| 9c    | Sites and publishing                                                                                                                                                                                                                                                                         | folder 14 sites files                                                       | open          |
| 9d    | Automations and plans/admin surface                                                                                                                                                                                                                                                          | folders 14, 15 remaining                                                    | open          |

### Bundle 5. Ambient focus and settings, i18n (08, 13)

| Slice | Content                                                                                                                                                                                                                  | Spec ids                                                                               | Status        |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------- |
| 5a    | Core foundation in `packages/core`: seeded PRNG, 23 deterministic sound generators, mixer model with headroom accounting, tonal safety caps, mixer presets, scene schema, settings registry, en + ar catalogs and search | AMB-001.1, 020 (model), 100, 101, 103, 105; SET-001 to 005; ARB-001; I18N-001; LAN-002 | merged (#229) |
| 5b    | Web audio wiring: mixer channels on the shared audio-graph engine (gain nodes, limiter, ramps, ducking), mixer UI replacing `SoundscapeBar`                                                                              | AMB-020 (UI), 021, 022, 106                                                            | merged (#234) |
| 5c    | Scene screen and background layer renderers (color, gradient, mesh, image), scenes table migration, overlays, scene switching and presets                                                                                | AMB-001, 002, 010 to 013, folder 08 files 12 and 46                                    | open          |
| 5d    | Settings app split (sections and routing), locale negotiation, RTL direction, number and date formatting in the app                                                                                                      | SET-006, 007; I18N-002 to 009; LAN-001, 003 to 007; folder 13 files 01, 04, 09, 11     | open          |
| 5e    | Focus session and listening stats, sound packs and online scenes, playback and mixer settings UI                                                                                                                         | AMB-102, 104; folder 13 files 46 and 81                                                | open          |

### Bundles 2 to 10

Slices are cut by the claiming owner when the bundle starts, and added here in the claiming PR. Suggested first slices, grounded in what the repo already has (see `docs/product-spec/01-existing-baseline.md`):

| Bundle | Suggested first slice                                                                                                                        |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 2      | Page tree, favorites, trash, icons and covers for notes; backlink hover preview and unlinked mentions (extends `packages/core/src/notes.ts`) |
| 3      | Collection data model with typed properties, table and board views over generic collections                                                  |
| 4      | Theme data format, user-created palette and token editor on top of `--hub-*` variables, import and export                                    |
| 5      | Background layer, sound mixer with per-channel volume on the existing audio engine; settings sections                                        |
| 6      | Page history and snapshots; comment model                                                                                                    |
| 7      | Permission model for pages; vault key handling audit before any change                                                                       |
| 8      | Daily notes with templates, capture inbox, reading annotations wired to cards                                                                |
| 9      | Markdown, Obsidian and CSV import and export of notes                                                                                        |
| 10     | Accessibility and RTL pass on shared components; Arabic exam features that touch existing code                                               |

## Schema, dependency and risk register

Fill one line per item in the PR that adds it, or ask the integrator to add it when the PR merges.

| Item                                                                                                     | Kind (schema, migration, dependency, economy, sync, secret) | PR   | Decision and reason                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Migration `040-notes-import` (`import_jobs`, `import_mappings`, `imported_objects`; +3 sync skip tables) | schema, migration, sync                                     | #228 | Import jobs must survive restarts but must never sync: a dry-run payload is device-local until confirmed (IPT-001/004). No new npm dependencies (zip via the already-present `fflate`). |
| Migration `041-designs` (`designs` table; `designs` natural key in `computeRecordNaturalKey`)            | schema, migration, sync                                     | #224 | Designs are user content and sync by a stable document slug (`design_id`), which never changes after creation. Renumbered from 040 by merge order.                                      |

## Spec progress

Spec boxes are ticked in the spec branch (`docs/product-spec-1`) when an implementation PR for them merges. Counts of ticked boxes per folder are regenerated in `docs/product-spec/99-traceability.md`.
