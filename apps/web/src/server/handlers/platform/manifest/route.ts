/**
 * GET /api/platform/manifest — the web app manifest the browser and an install
 * prompt fetch (PWS-002).
 *
 * The members come from `shipped.ts`, the single source: name, icons, start URL, scope, share
 * target. This route adds the members PWS-002 requires - a language, a direction, and the two
 * launcher shortcuts - through `withAccessibleInstall`, so the rule lives in
 * `packages/core/src/platform/manifest.ts` and not in a copy of it here. The static file
 * `apps/web/public/manifest.webmanifest` (for the static export and native shells) is generated from
 * the same document by `npm run gen:manifest`, and a test compares its bytes with it.
 *
 * Public by design: the browser fetches this before anyone has a session, and
 * it carries no workspace or learner data. It is declared in PUBLIC_ROUTES with
 * that reason, and it answers the same document to everyone.
 */
import { withAccessibleInstall } from '@learning-hub/core/platform/manifest'
import { withRoute } from '@/lib/api'
import { SHIPPED_MANIFEST } from './shipped'

export const access = { public: true, scope: 'public' } as const

/** Built once: the members are static, so the answer is too. */
const MANIFEST = withAccessibleInstall(SHIPPED_MANIFEST)

// Created through `withRoute` like every other handler: the document is static so nothing here can
// throw today, but a handler outside the factory is invisible to the seam sweep and to the shared
// error envelope, and "it cannot throw" is a property of today's body rather than of the route.
export const GET = withRoute(async () => {
  return new Response(JSON.stringify(MANIFEST), {
    status: 200,
    headers: {
      'content-type': 'application/manifest+json',
      // A manifest is read at install and launch time; a stale copy is a
      // supported state, so it may be cached, but it is revalidated.
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  })
})
