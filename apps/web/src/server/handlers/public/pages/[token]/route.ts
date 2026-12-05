/**
 * The published page a visitor reads (spec 04 PGS-291, PGS-292, PGS-293, PGS-294).
 *
 * GET /api/public/pages/[token]
 *
 * This route never requires a principal: the address is the whole credential. It is declared public
 * in `PUBLIC_ROUTES` and in the route fixture, so it is the only page route that answers without a
 * session. It does READ a session when one is sent, and for one question only: does this reader hold
 * a seat in the workspace that published the page? A member is served the page; a reader with no
 * seat is a guest, and the workspace's guest switch decides whether a guest is served at all. A
 * session here can open a read and nothing else. The one write it can make is the usage meter
 * rewrite after an expiry sweep takes a page down: the rows changed, so the level follows them.
 *
 * What leaves here is only what `buildPublicView` produced: no comments, no history, no backlinks,
 * no private block and no internal address. The response carries no cookie and asks for none.
 *
 * A taken down or expired address answers 404 with a neutral body and no title, and an address that
 * never existed answers the same way, so a wrong guess learns nothing.
 */
import {
  expirePublishedPages,
  principalLookup,
  getPublishedPageByToken,
  getStoredPage,
  listLivePublishedPages,
  listStoredPages,
  readPageBlocks,
} from '@learning-hub/db'
import { pageWorkspaceAllowsGuests } from '@learning-hub/db'
import { recordExpiredPageLevels } from '@/server/plan-guard'
import {
  isPublishedLive,
  isValidPublishToken,
  previewImage,
  previewText,
  previewTitle,
  robotsDirective,
} from '@learning-hub/core/pages/publish'
import {
  buildPublicView,
  publicViewText,
  resolvePublicTokens,
} from '@learning-hub/core/pages/public-render'
import { resolvePrincipal } from '@/lib/auth'
import { allowRead, clientAddress, clientKey } from '@/server/public-limits'
import { withRoute } from '@/lib/api'

type TokenContext = { params: Promise<{ token: string }> }

/** The same neutral shape, for a caller that is reading too fast. */
function throttled(): Response {
  return Response.json(
    { error: 'too_many_requests' },
    {
      status: 429,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'Retry-After': '60',
      },
    },
  )
}

function gone(): Response {
  return Response.json(
    { error: 'gone' },
    {
      status: 404,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    },
  )
}

export const GET = withRoute(async (req: Request, ctx: TokenContext) => {
  const token = (await ctx.params).token
  const now = Date.now()
  // A read is counted before the address is looked up, so a wrong guess costs the same as a hit.
  if (!allowRead(clientKey(clientAddress(req)), now)) return throttled()
  if (!isValidPublishToken(token)) return gone()

  // Expiry is enforced on read, so an address stops answering at its date without a scheduler.
  // A sweep that took pages down rewrites those workspaces' level, so the usage screen matches the
  // rows even though no owner was here to publish.
  const expired = expirePublishedPages(now)
  if (expired.length > 0) recordExpiredPageLevels(expired, now)

  const record = getPublishedPageByToken(token)
  if (!record || !isPublishedLive(record, now)) {
    if (
      record &&
      record.revokedAt === null &&
      record.expiresAt !== null &&
      record.expiresAt <= now
    ) {
      // The sweep above is throttled, so a page past its date can still be in the table. The level is
      // computed from the rows and already leaves this page out, so it is rewritten here rather than
      // waiting for the next sweep to make the usage screen agree.
      recordExpiredPageLevels([record], now)
    }
    return gone()
  }

  let page
  try {
    // `getStoredPage` answers with the page and its body; a visitor only ever gets the page.
    page = getStoredPage(record.pageId, record.workspaceId).page
  } catch {
    return gone()
  }
  // A trashed page answers nothing; `deletedAt` is absent on some reads, so it is normalised here.
  if ((page.deletedAt ?? null) !== null) return gone()

  // Who is reading: a member of the publishing workspace, or a guest. The switch is about guests.
  // Turning guest sessions off closes the door on readers with no seat and leaves the team reading
  // the same link, which is the only reading that does not break sharing inside the workspace.
  const guestAllowed = allowsGuestSessions(record.workspaceId)
  const member = readsAsMember(req, record.workspaceId)
  // A reader with no seat, in a workspace that has not opened its pages to guests, gets the same
  // neutral 404 a wrong address gets: naming the reason would confirm that the page exists, which
  // is what the address itself is supposed to be the only proof of.
  if (!member && !guestAllowed) return gone()

  const live = listLivePublishedPages(record.workspaceId, now)
  // The page tree is read for one reason: a publication with `includeChildren` carries down to pages
  // that have no address of their own, and that walk needs parent links to find them. When nothing
  // live publishes that way, `resolvePublicTokens` returns exactly the same map without the tree
  // (its walk has nothing to descend), and the reader's children list below is empty anyway - so a
  // workspace that publishes pages one at a time does not read every page it owns to serve one of
  // them (#2385). The set is still read whenever it can change the answer.
  const pages =
    record.includeChildren || live.some((row) => row.includeChildren)
      ? listStoredPages(record.workspaceId)
      : []
  const tokens = resolvePublicTokens({
    published: live.map((row) => ({
      pageId: row.pageId,
      token: row.token,
      includeChildren: row.includeChildren,
      parentPublication: row.parentPublication,
    })),
    pages: pages.map((p) => ({ id: p.id, parentId: p.parentId })),
  })

  const view = buildPublicView({
    token,
    page: {
      id: page.id,
      title: page.title,
      icon: page.icon,
      cover: page.cover,
      properties: page.properties ?? {},
    },
    blocks: readPageBlocks(record.pageId),
    publishedTokens: tokens,
    visibleProperties: record.visibleProperties,
  })

  const meta = {
    title: previewTitle(view.title),
    description: previewText(publicViewText(view)),
    image: previewImage(
      view.coverUrl ? { url: view.coverUrl, width: coverWidth(page.cover) } : null,
    ),
    robots: robotsDirective(record.searchIndex),
  }

  // The reader's branch: only when the publisher chose "children publish too" (PGS-294 rule 5).
  const children = record.includeChildren
    ? pages
        .filter((p) => p.parentId === page.id && tokens.has(p.id))
        .map((p) => ({ title: p.title, address: `/p/${tokens.get(p.id)}` }))
    : []

  return Response.json(
    {
      page: view,
      meta,
      children,
      searchIndex: record.searchIndex,
      // Which reader this is. A member reads with their own seat, so nothing is ephemeral for them
      // and they get no guest session; a guest gets one only when the workspace allows it, which is
      // the only way this payload is reached without a seat (spec 16.46 PRO-002, rule 1).
      guest: { allows: !member && guestAllowed },
      member,
    },
    {
      headers: {
        'X-Robots-Tag': meta.robots,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    },
  )
})

/** A cover's own width, when it recorded one. A missing width never becomes "wide enough". */
function coverWidth(cover: Record<string, unknown> | null): number {
  const width = cover?.width
  return typeof width === 'number' ? width : 0
}

/**
 * Whether this request carries a session or key that holds a seat in the workspace that published
 * the page. The seat check is the one `requireWorkspaceMember` runs, so this route and every
 * protected one agree on what membership means. It is written not to throw: a route that also serves
 * anonymous callers has to answer, and a principal it cannot resolve is simply not a member.
 */
function readsAsMember(req: Request, workspaceId: string): boolean {
  try {
    const outcome = resolvePrincipal(req)
    if (!outcome.ok) return false
    const principal = outcome.principal
    // A key is pinned to one workspace, and the seat lookup answers for the key's owner, so the pin
    // is checked first - the same order `requireWorkspaceMember` keeps.
    if (principal.via === 'api_key' && principal.workspaceId !== workspaceId) return false
    return principalLookup().actorOwnsOrBelongs(principal.actorId, workspaceId)
  } catch {
    return false
  }
}

/**
 * Whether this page workspace allows guest sessions on a shared link: the `guestSessionsEnabled`
 * column on the page workspace itself, the one place a page workspace can keep it. The admin
 * `workspace_settings` table is keyed by the admin workspace, which a page workspace is not.
 * A workspace that cannot be read reads as off, so a failure never opens a session.
 */
function allowsGuestSessions(workspaceId: string): boolean {
  return pageWorkspaceAllowsGuests(workspaceId)
}
