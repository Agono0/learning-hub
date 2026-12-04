# Shared edits for S6-AN (ONB-1 learner placement, LMS-081)

Base: `97b23303951b538679b8f73e44125557f0eb6bb5` (origin/feat/section-6-product-areas). Apply these once; the slice did not touch the files that are registry, route or baseline lists, except the four marked "edited" because the build fails without them.

## Edited in the patch (needed to compile, one line each)

- `packages/db/src/schema.ts`: appended table `placementResults` (migration 687).
- `packages/db/src/migrations/index.ts`: import and registration of `placementResultsMigration`, placed before 689 so the order stays strictly increasing (checked with `npm run check:migration-order`).
- `packages/db/src/repos/index.ts`: `export * from './placement'`.
- `packages/core/src/courses/index.ts`: `export * from './placement'`.
- `apps/web/src/server/handlers/curriculum/courses/[id]/exam/route.ts`: the graded exam skips items tagged for placement (rule 7), and `itemKeys` follows the same filtered list.

## Not edited, for the orchestra

1. Hub registry, `apps/web/src/hub/handlers-registry.ts` (`check:route-wiring` reports both as `notRegistered`):
   - `import * as s6OnboardingPlacementRoute from '../server/handlers/onboarding/placement/route'` and `add('onboarding/placement', s6OnboardingPlacementRoute)`
   - `import * as s6OnboardingPlacementResultRoute from '../server/handlers/onboarding/placement/result/route'` and `add('onboarding/placement/result', s6OnboardingPlacementResultRoute)`
2. i18n lane registration (`check:callers` fails on the two new lane modules until this lands): in `en-lanes.ts`, `ar-lanes.ts` and `files.ts` add `s6an-placement` (en from `./s6an-placement`, ar from `./s6an-placement.ar`), `files.ts` key `'s6an-placement'`. Until then `t()` returns the raw `placementCheck.*` key on the check screen; the `placement.*` keys it also reads are S6-J's and already registered.
3. Route baseline: `scripts/generate-undeclared-routes.ts` will list `api/onboarding/placement` and `api/onboarding/placement/result` as undeclared, like `api/onboarding/tips`. Regenerate, do not hand-edit.
4. Navigation: nothing links to `/courses/placement?id=<courseId>` yet. A "Place me" link on the course page (`apps/web/app/courses/course/page.tsx`) is the natural entry and is a nav edit.
5. Migrations doc `docs/migrations/reserved.md`: row for 687, section 6 slice S6-AN, `placement-results`, ONB-1 learner placement, allocated 04 Dec. (687 sits inside S6-AD's 686-688 reserved block; the orchestra assigned it here.)
6. `docs/section-6-acceptance.md` row 78 and finding 5: ONB-1 learner placement is now built (LMS-081); LMS-080 and LMS-082 stay not building. Spec 20.7 and `docs/IMPLEMENTATION-STATUS.md` are edited in the patch.
7. Deletion registry (`packages/core/src/deletion/registry.ts`): `placement_results` holds personal learner data and should get `{ table: 'placement_results', action: 'delete', reason: 'Your placement results are removed.' }`.
