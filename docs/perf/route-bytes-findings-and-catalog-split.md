# Route bytes: what the instrument says, what it cannot say, and the catalog split proposal

Written 2026-12-04 from `scripts/check-route-bytes.mjs` and `scripts/route-bytes-domains.mjs` on
origin/main 5f11cb32d. Nothing here is implemented. Every number is "esbuild static eager-reach, an
upper bound", never first-load JS in a browser.

## Caveat, verbatim

The instrument is a static upper bound. Webpack-style shaking may drop the `locales` property of zod
by property, and until a `next build` settles it, the number is not a user cost. Do not quote 258 KB
(zod's 64 locale tables, of 443 KB zod) as something a person downloads, and do not change a zod import
because of it. `next build` does not fit the 2 GB box (killed at about 1.76 GB, twice), so the check
needs a bigger machine: build, open the chunk of any route, look for the zod locale tables.

Consequence, stated so the ceiling does not look authoritative: if the instrument over-counts, the
new-route ceiling (median plus 2 percent) and every per-route baseline derived from it are in inflated
units. The ceiling is then too lenient: a route can pass it while carrying more real bytes than the
number suggests, and the gate has been passing things it might not have. It also works the other way:
growth in code a real bundler would drop reads as a regression that is not one. Treat the gate as a
ratchet on the instrument's own number, not as a budget.

## /reading/studio, 2419 KB (the one route left red on purpose)

core 1198 KB (i18n catalogs 953 KB, other domains 245 KB), the page's own code 473 KB, zod 443 KB,
motion-dom 122 KB, the rest about 183 KB. The page's own code is a fifth of it. The route stays red
with no accepted entry and no 20 KB chase: the 20 KB over its ceiling is noise next to 953 KB of
English catalogs that every route pays. The real fix is the proposal below.

## Proposal: split the English catalog by lane

**Where the 953 KB comes from.** English ships with the app (`catalogs/registry.ts`): `en.ts` merges
the legacy literal with `LANE_EN`, the English maps of about 190 lane files, at module load, so every
route that translates carries every lane. Arabic is already on demand (`ensureCatalog`), which is the
precedent: one module, one chunk, filled in place so translators made earlier see the keys when they
land.

**Which lanes a route needs, known statically.** Not declared by hand; computed. `route-bytes` already
walks each route's import closure with esbuild. Extend that walk: a route's lane set is the lanes that
own any key referenced by a string literal `t('...')` in files of its closure, plus a small `common`
set (shell, nav, errors, validation) every route gets. `check:i18n` already resolves 6,738 used keys to
lane files, so key to lane is a lookup that exists. A generated manifest maps route to lanes, like
`gen-lane-catalogs.mjs` generates `en-lanes.ts`. Dynamic keys (template literals) cannot be resolved:
they must carry a one-line annotation naming their lane, and the scan fails on an unannotated one.

**A route reaches a lane it did not declare.** Computed sets cannot drift from the code, so this is a
gap in the scan (a dynamic key, a key built at runtime), not a forgotten edit. In development: throw
at the lookup with the route, the key and the lane to add, and show the overlay. In production: never
throw. Load the lane chunk (`ensureLane`, same fill-in-place mechanism as Arabic), re-render when it
lands, show the English `common` fallback or the key in the meantime (today's behavior), and send one
telemetry event per route and lane so the gap is found. Both modes add a test per route (below).

**A missing key (in no lane at all).** Unchanged from today: the fallback chain ends at the key. Dev:
throw. Production: render the key, log once. This must stay as it is, so the split changes where keys
live and not what a miss means.

**What breaks in tests that render pages.** Most page tests assume every catalog is loaded; the vitest
setups and `apps/web/src/lib/api.ts` register everything synchronously. Keep that: a
`registerAllLanes()` in the setups, so no page test changes. Add one test per route (generated) that
renders with only the route's declared lanes registered and asserts no key rendered as itself. The risk
is hydration: a lane that arrives after first paint changes text after hydration, so a route's own
lanes must be in the route's chunk, not fetched late. That means the manifest turns into a static
import in the route's entry, not a runtime fetch, and the runtime `ensureLane` is only the production
safety net for the gap above.

**How to land it without an outage.** Behind a flag, three routes first (/backup/safety, /reading/studio,
one heavy route like /review). Success is a number, not a feeling: the median and the three routes
drop by their lanes' sizes in `route-bytes`, and a build on a bigger machine confirms the same in a real
chunk, the same check as the zod caveat. Roll the rest in batches by domain behind `check:route-bytes`.
First measurement before any code: size of each lane (`du` shows lanes source at about 3.1 MB for en and
ar together), and how many lanes the median route's closure would need.

## The core barrel, 190 KB of namespace exports (a paragraph, not a refactor)

394 app files import `@learning-hub/core`. `route-bytes-domains` shows routes carrying domains they
never name (189 KB on /reading/studio: representation 37, dualprocess 29, conceptual-change 28,
dialectic 27, metacognition 21, practice 20), the leftover of `export * as ...` namespace objects the
barrel keeps alive. The package already exports subpaths (`@learning-hub/core/*`), so the shape of the
fix exists: move app imports from the barrel to the subpath of the domain, codemod by domain in
batches, and let `check:barrel-imports` ratchet so a barrel import cannot come back. This one touches
every page, so the order is: first answer whether a real `next build` keeps those namespaces at all
(same caveat, same machine), then one domain as a pilot with the bytes measured before and after.
A bad change here is a whole-app outage, not a slow page, so it is a plan and not tonight's work.
