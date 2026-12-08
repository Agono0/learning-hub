# Generated artefacts and the gates that hold them

Several files in this repo are written by a script and committed, so the repository holds a copy of
something a generator owns. When a change alters an input to one of them and the artefact is not
regenerated, the copy on main is stale and nothing in the change says so. This is the list of those
artefacts, what generates each one, and where its staleness is caught.

Read it when you change a lane key, a route, a schema, a motion surface, a gate or a manifest: the
question is not "did my change work" but "does something I just made stale have a gate that will
tell the next person".

The first table is the list `checkGenerators()` in `scripts/check-land-ready.mjs` runs. When that
function and the table disagree, the function is right and this file is stale.

## Caught before the push: `scripts/land.mjs`

`check-land-ready.mjs` runs these on the tree being landed. They are the generated artefacts the
merge path holds:

| Artefact                                                                  | Generator                                       | Check                                                             |
| ------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------- |
| `apps/web/src/components/shared-lanes.ts` and the other surface manifests | `scripts/gen-surface-manifests.mjs`             | `check:surface-manifests`                                         |
| `apps/web/src/ui/lane-catalogs/subsets/*.ts`                              | `scripts/gen-surface-catalogs.mjs`              | `check:surface-catalogs`                                          |
| `packages/core/src/i18n/catalogs/lanes/*`                                 | `scripts/gen-lane-catalogs.mjs`                 | no `package.json` script: land-ready's `--check` is its only gate |
| the key-route policy                                                      | `scripts/gen-key-route-policy.mjs`              | no `package.json` script: land-ready's `--check` is its only gate |
| `packages/db/tests/fixtures/schema-ddl.snapshot.sql`                      | `scripts/gen-schema-ddl-snapshot.ts`            | `check:schema-ddl`                                                |
| `scripts/gate-map.json`                                                   | `scripts/gate-map.mjs` (default mode compares)  | `check:gate-map`                                                  |
| `scripts/module-callers-baseline.json`                                    | `scripts/module-callers.mjs --ratchet --strict` | `check:callers`                                                   |

A generator that cannot start now reports its own error instead of passing quietly, and a lander
that is not main's copy refuses before it gates anything (`#6330`, `#6335`).

## Caught after the landing: `check:members` in CI

These are members of `check:members`, which runs in `.github/workflows/ci.yml` on main.
`pr-checks.yml` does not run `check:members`, so a stale copy reaches main and the red arrives after
the landing.

| Artefact                                           | Generator                               | Check                  |
| -------------------------------------------------- | --------------------------------------- | ---------------------- |
| `docs/motion-blueprint.md`                         | `scripts/motion-map.mjs`                | `check:motion-map`     |
| `docs/motion/vendored/index.json` and `NOTICES.md` | `scripts/gen-vendored-index.mjs`        | `check:vendored`       |
| `apps/web/tests/fixtures/undeclared-routes.json`   | `scripts/generate-undeclared-routes.ts` | `check:route-baseline` |

`scripts/gate-map.json` is the case that put three of the artefacts above into the merge path. On
2026-12-07 `#6330` changed `check-land-ready.mjs` without regenerating the map, and the map's red
arrived on main after the landing because `check:gate-map` was only a `check:members` member. It,
`check:schema-ddl` and `check:callers` are still members, and land-ready now runs all three before
the push, so the same change is refused on the branch instead.

## Held by a workflow of its own

| Artefact                            | Generator                                  | Check                                          |
| ----------------------------------- | ------------------------------------------ | ---------------------------------------------- |
| `scripts/route-smoke/manifest.json` | `scripts/route-smoke/manifest.mjs --check` | the `route-smoke` workflow, not the merge path |

## Held by a test rather than a generator check

| Artefact                               | Generator                                    | Check                                                                                       |
| -------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `apps/web/public/manifest.webmanifest` | `scripts/write-manifest.ts` (`gen:manifest`) | `apps/web/tests/platform-manifest-route.test.ts` compares the file to what the route serves |

The file has no `--check` of its own, so the test is the whole guard. It is a `.test.ts`, collected
by `apps/web/vitest.config.ts` and run by the unit leg in `ci.yml`, so it holds on main and not in the
merge path: the same class as the three above, with a test where the others have a generator check.
If that test is moved, renamed or dropped from the suite, the web manifest can drift from
`SHIPPED_MANIFEST` with nothing to say so.

## Why this table is not in `scripts/gate-map.json`

The gate map answers a different question: which command runs where, which group it belongs to, and
which workflow references it. It is generated from `package.json` and the workflow files, and it has
no field for the file a gate holds, so the artefact-to-gate relation would be hand-written data
inside a generated file - the drift this document is about, moved one level down. Which of two
checks is the real gate, and whether it runs before the push, is a reading of the scripts rather
than something a generator can derive. It stays here, anchored to `checkGenerators()` for the
merge-path half.

## What follows for a landing

If your change alters an input to one of the artefacts above, run its generator in the same commit.
Land-ready will refuse the seven it covers. For the rest, nothing on your branch will tell you, and
the next person to see the red on main is usually not you.
