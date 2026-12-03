/**
 * GET /offline — the page the service worker serves when a navigation fails
 * (PWS-001).
 *
 * The document comes from `packages/core/src/platform/offline-page.ts`, which
 * owns its content rules: one h1, one main, both languages with their
 * directions, a retry that only reloads, no external asset, AA contrast. The
 * worker precaches this URL on install and falls back to it, so the route has to
 * answer the same document as the shipped `public/offline.html`; a test holds
 * the two equal rather than trusting them to stay in step.
 *
 * No session, no database, no request in: the whole answer is a constant, which
 * is what makes it work with the network off.
 */
import { renderOfflinePage } from '@learning-hub/core/platform/offline-page'

export const runtime = 'nodejs'

export function GET(): Response {
  return new Response(renderOfflinePage(), {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // The worker caches this itself on install; a browser copy is revalidated
      // so a changed page is not served from an old HTTP cache.
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  })
}
