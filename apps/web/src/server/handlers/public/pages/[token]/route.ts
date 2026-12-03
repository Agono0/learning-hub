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
 * session here can open a read and nothing else: this route writes no state.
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
import { resolveWorkspaceSetting } from '@learning-hub/core/workspace/settings'
import { getWorkspaceSettings } from '@learning-hub/db'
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
  expirePublishedPages(now)

  const record = getPublishedPageByToken(token)
  if (!record || !isPublishedLive(record, now)) return gone()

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

  const pages = listStoredPages(record.workspaceId)
  const live = listLivePublishedPages(record.workspaceId, now)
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

/** The workspace setting that decides whether a shared link opens a guest session. */
export const GUEST_SESSIONS_KEY = 'guestSessions'

/**
 * Whether this workspace allows guest sessions on a shared link, read through the settings registry
 * every other workspace setting is read through. A key that is not declared yet, or a stored value
 * that is not a boolean, reads as off: a privacy switch that cannot be read must never open a
 * session, so the failure goes the safe way.
 */
function allowsGuestSessions(workspaceId: string): boolean {
  try {
    const stored = getWorkspaceSettings(workspaceId).find((row) => row.key === GUEST_SESSIONS_KEY)
    const value = resolveWorkspaceSetting<boolean>({
      key: GUEST_SESSIONS_KEY,
      workspaceValue: typeof stored?.value === 'boolean' ? stored.value : undefined,
      memberValue: undefined,
    })
    return value === true
  } catch {
    return false
  }
}
