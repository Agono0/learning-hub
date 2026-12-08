/**
 * GET /api/embed/client.js — the small script an embed loads from our origin
 * (EMB-002 rule 3, EMB-003; spec 14.10).
 *
 * The script sizes the frame by posting its height to the parent, through a
 * message the parent must opt into first, and posts a content-free "submitted"
 * notice. It reads its config from a JSON script tag on the embed page, so the
 * page's CSP needs no inline-script exception. Public and static: it carries
 * no secret, and a test greps exactly what ships.
 */
import { embedClientJs } from '@learning-hub/core/forms'
import { withRoute } from '@/lib/api'

export const access = { public: true, scope: 'public' } as const

export const GET = withRoute(async () => {
  return new Response(embedClientJs(), {
    headers: {
      'content-type': 'text/javascript; charset=utf-8',
      'referrer-policy': 'no-referrer',
      // Static per deploy; a short cache keeps a resize storm cheap without
      // pinning a parent page to a stale protocol.
      'cache-control': 'public, max-age=300',
      'x-content-type-options': 'nosniff',
    },
  })
})
