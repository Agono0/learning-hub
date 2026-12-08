/**
 * GET /api/share/:token — the anonymous read a share link grants (spec 11 PRM-100).
 *
 * Public by design (`PUBLIC_ROUTES`): the link IS the credential, so no cookie is read
 * and no principal is resolved. What comes back is the page id, the link's role and the
 * capability set that role gives this visitor.
 *
 * Unknown, revoked, expired and trashed answer one identical 404, so the answer cannot
 * be used to learn that a page exists (rule 5). The read never touches the page's
 * `updated_at` and never joins a presence channel (rule 6); the only write is the
 * sampled `last_used_at` and the one audit row it carries.
 *
 * The answer carries what the reader page needs to render without an editor: the page's
 * title, its blocks flattened to text, the workspace name, and the direction of the page's
 * own language (never the visitor's).
 */
import {
  decideShareRead,
  shareBlocksToText,
  shareReaderDirection,
} from '@learning-hub/core/permissions'
import { resolveShareLink, touchShareLinkLastUsed } from '@learning-hub/db/repos/share-links'
import { withRoute } from '@/lib/api'
import { SHARE_HEADERS, shareNotFound as shareRefusal } from '@/server/share-headers'

// The headers and the one refusal live in `@/server/share-headers`, so the page share and the plan
// share cannot drift apart on what a public read may be cached or indexed as.

export const access = { public: true, scope: 'possession' } as const

type Context = { params: Promise<{ token: string }> }

export const GET = withRoute(async (_req: Request, ctx: Context) => {
  const { token } = await ctx.params
  if (!token) return shareRefusal('Not found')
  const resolved = await resolveShareLink(token)
  if (!resolved) return shareRefusal('Not found')
  const decision = decideShareRead({
    linkActive: true,
    pageExists: true,
    pageTrashed: false,
    linkRole: resolved.role,
    // The route reads no session, so a visitor here is anonymous by definition.
    signedIn: false,
  })
  if (!decision.ok) return shareRefusal('Not found')
  touchShareLinkLastUsed({
    linkId: resolved.linkId,
    lastUsedAt: resolved.lastUsedAt,
    workspaceId: resolved.workspaceId,
    pageId: resolved.pageId,
  })
  return Response.json(
    {
      pageId: resolved.pageId,
      workspaceName: resolved.workspaceName,
      title: resolved.title,
      text: shareBlocksToText(resolved.blocks),
      // The page's own blocks, so the reader renders a heading as a heading instead of a line of
      // text. `text` stays for a link made before this field existed and for any reader that only
      // wants the flattened words.
      blocks: resolved.blocks,
      direction: shareReaderDirection(resolved.language),
      role: resolved.role,
      capabilities: decision.capabilities,
    },
    { headers: SHARE_HEADERS },
  )
})
