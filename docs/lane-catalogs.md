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

## Known gap

`gen-surface-catalogs` reads `t('key')` and `t.t('key')` call sites, and not `tr('key')` where `tr`
is a translator handed down as a prop. `apps/web/src/components/pages/RecentsList.tsx` takes `tr`
and paints `pagesWs.recents.cleared`, which is not in the pages surface subset. A key painted only
through such a prop never joins a subset.
