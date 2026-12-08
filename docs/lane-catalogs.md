# Where a string goes

Two generators and one hand-authored file. Getting the order wrong is how a key gets lost.

## 1. Author the key in its lane module

`packages/core/src/i18n/catalogs/lanes/<lane>.ts` holds that lane's `en` map and `<lane>.ar.ts`
holds its `ar` map. The lane module says it itself: "Add this lane's keys here, in both locales,
and nowhere else." Keys are unique across the whole catalog (`tests/i18n-lanes.test.ts`).

## 2. Run the lane generator only when the set of lanes changes

`node scripts/gen-lane-catalogs.mjs` writes five files beside the lane modules: `en-lanes.ts`,
`ar-lanes.ts`, `files.ts`, `lane-loaders.mjs` and `lane-loaders.d.ts`. They import the lane
modules; they do not hold their keys. So adding a key needs no run at all, and adding, removing or
splitting a lane file does. `--check` exits 1 when they are stale.

Proof: with a new key added to `lanes/a3-pages-workspace.ts` and nothing else changed,
`node scripts/gen-lane-catalogs.mjs --check` printed `lane registry is current` and exited 0.

## 3. Run the surface generator after adding a call site

`apps/web/src/ui/lane-catalogs/subsets/*.ts` are generated per surface by
`node scripts/gen-surface-catalogs.mjs` from the `t('key')` calls in that surface's files, limited
to the lanes its `*-lanes.ts` manifest declares. A key a surface paints has to be in that surface's
subset, or the page paints the dotted key.

Proof: adding `{t('pagesWs.probe.smoke')}` to `apps/web/src/components/pages/Favorites.tsx`, a
surface whose manifest declares `a3-pages-workspace`, made
`node scripts/gen-surface-catalogs.mjs --check` exit 1 naming
`subsets/src-components-pages--a3-pages-workspace.ts`. The write added exactly that one key and the
check went green.

## The mistake this page exists to stop

#6407, #6410 and #6616 each put their new key into a generated file instead of the lane module.
Each one then conflicted in files other lanes also edit, and `gen-lane-catalogs` still reported
"current" with the key absent from the tree, because it never reads those files back. A key that
only exists in generated output is lost the next time the generator runs.

## The import a key needs

A call site is half the work. The lane the key lives in has to be registered by a module the file
actually imports, or the component renders English until something else on the route happens to
load that lane - and dotted key names on a route where nothing does. `CollaborativeScriptsStudio`,
`ConstellationStudio` and `CognitiveLoadStudio` all shipped that way, each painting `l10c-studios`
keys and importing nothing.

`node scripts/check-lane-imports.mjs` (in `run-checks` as `check:lane-imports`) reads the lane each
literal `t('key')` belongs to, resolves the lanes a file registers from its imports and from its
`registerLaneCatalogs({...})` tags, and fails on a `file|lane` pair that is neither covered nor
recorded in `scripts/lane-import-baseline.json`. The baseline is a ratchet: 194 pairs predate the
gate, and a pair that stops needing its entry is reported so the baseline comes down. The eager
lanes (`a16-nav`, `a15-route-titles`, `a15-announce`) belong to the shell and never need an import.

Register with the narrowest module: `@/ui/lane-catalogs/<lane>` for a single lane, or
`@/ui/lane-catalogs/subsets/<surface>--<lane>` for that surface's subset of it.

## Known gap

`gen-surface-catalogs` reads `t('key')` and `t.t('key')` call sites, and not `tr('key')` where `tr`
is a translator handed down as a prop. `apps/web/src/components/pages/RecentsList.tsx` takes `tr`
and paints `pagesWs.recents.cleared`, which is not in the pages surface subset. A key painted only
through such a prop never joins a subset.
