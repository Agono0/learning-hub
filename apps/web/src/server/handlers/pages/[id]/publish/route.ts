/**
 * The publish switch for one page (spec 04 PGS-290, PGS-291, PGS-293, PGS-295).
 *
 * GET    /api/pages/[id]/publish?workspaceId=          the state, what the dialog needs, the rules
 * POST   /api/pages/[id]/publish?workspaceId=          turn publish on, or publish the children too
 * PATCH  /api/pages/[id]/publish?workspaceId=          change one setting of a live page
 * DELETE /api/pages/[id]/publish?workspaceId=          take the page down
 *
 * Publishing needs the right to share the page: the share row (PGS-322) must be "anyone with the
 * link", and this route only reads it. There is no second permission system, and the refusal names
 * the catalog key the dialog shows, so the server and the dialog read the same sentence.
 *
 * The address is a random 26 character token (130 bits). It is kept when the page is taken down, so turning
 * publish back on restores the same address and a retired address never points at another page.
 */
import { z } from 'zod'
import { readPageBlocks } from '@learning-hub/db/repos/blocks'
import { getPagePermissionSettings } from '@learning-hub/db/repos/page-permissions'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import {
  expirePublishedPages,
  getPublishedPage,
  listLivePublishedPages,
  publishTokenUsed,
  retirePublishToken,
  revokePublishedDescendants,
  savePublishedPage,
} from '@learning-hub/db/repos/published-pages'
import {
  PUBLIC_EXPOSURE_RULES,
  newPublishToken,
  planPublish,
  planRegenerateToken,
  planUnpublish,
  planUpdatePublish,
  publishAddress,
  publishStatus,
  zonedMidnight,
  type PublishedPageRecord,
} from '@learning-hub/core/pages/publish'
import { isPrivateBlock } from '@learning-hub/core/pages/public-render'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guardHostedWrite, publishedPageLevel, recordPublishedPageLevel } from '@/server/plan-guard'
import {
  conflict,
  pageAction,
  pageScope,
  refuse,
  routeId,
  scopedPage,
  type IdContext,
} from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'sharing.publish',
} as const

/** A token nothing has used: an address is never handed to a second page (PGS-290 rule 4). */
function freshToken(): string {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const token = newPublishToken()
    if (!publishTokenUsed(token)) return token
  }
  // Eight collisions in a row cannot happen by chance; refusing beats issuing a reused address.
  throw new ApiError(503, 'Could not allocate an address', undefined, 'address_unavailable')
}

/** The date the dialog sends is a calendar day; the takedown happens at 00:00 in the given zone. */
function resolveExpiry(
  date: string | null | undefined,
  timeZone: string | undefined,
): number | null | undefined {
  if (date === undefined) return undefined
  if (date === null) return null
  const zone = safeZone(timeZone)
  const at = zonedMidnight(date, zone)
  if (at === null)
    throw new ApiError(400, 'That expiry date is not a date', undefined, 'invalid_expiry')
  return at
}

/** A zone name the runtime accepts, or UTC. A bad name never schedules a takedown at the wrong hour. */
function safeZone(timeZone: string | undefined): string {
  if (!timeZone) return 'UTC'
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return timeZone
  } catch {
    return 'UTC'
  }
}

function stateOf(record: PublishedPageRecord | null, now: number) {
  if (!record) {
    return {
      status: 'off' as const,
      token: null,
      address: null,
      addressKnown: false,
      includeChildren: false,
      searchIndex: false,
      visibleProperties: [] as string[],
      publishedAt: null,
      expiresAt: null,
      revokedAt: null,
      revokedBy: null,
      revokedReason: null,
    }
  }
  const status = publishStatus(record, now)
  // The address exists only in the response that created or regenerated it; a stored row holds the
  // hash, so an owner who comes back sees that the page is live and can make a new address.
  const token = record.token
  return {
    status,
    token,
    address: status === 'live' && token ? publishAddress(token) : null,
    addressKnown: token !== null,
    includeChildren: record.includeChildren,
    searchIndex: record.searchIndex,
    visibleProperties: [...record.visibleProperties],
    publishedAt: record.publishedAt,
    expiresAt: record.expiresAt,
    revokedAt: record.revokedAt,
    revokedBy: record.revokedBy,
    revokedReason: record.revokedReason,
  }
}

/** Every live descendant of a page, deepest last, so "children publish too" covers the branch. */
function descendantsOf(workspaceId: string, pageId: string): string[] {
  const pages = listStoredPages(workspaceId)
  const children = new Map<string | null, string[]>()
  for (const page of pages) {
    const list = children.get(page.parentId) ?? []
    list.push(page.id)
    children.set(page.parentId, list)
  }
  const out: string[] = []
  const walk = (parentId: string) => {
    for (const childId of children.get(parentId) ?? []) {
      out.push(childId)
      walk(childId)
    }
  }
  walk(pageId)
  return out
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.publish')
  return pageAction(() => {
    // `getStoredPage` answers with the page and its body; the publish rules read the page only.
    const { page } = scopedPage(pageId, workspaceId)
    const now = Date.now()
    const record = getPublishedPage(pageId)
    const settings = getPagePermissionSettings(pageId)
    const blocks = readPageBlocks(pageId)
    const properties = Object.keys(page.properties ?? {})
    return Response.json({
      publish: stateOf(record, now),
      page: {
        id: page.id,
        title: page.title,
        locked: page.locked,
        hasChildren: listStoredPages(workspaceId).some((p) => p.parentId === pageId),
        privateBlockCount: blocks.filter((block) => isPrivateBlock(block)).length,
        properties,
      },
      linkState: settings.linkState,
      canPublish: settings.linkState === 'anyone' && !page.locked,
      rules: PUBLIC_EXPOSURE_RULES,
    })
  })
})

const settingsSchema = z
  .object({
    includeChildren: z.boolean().optional(),
    searchIndex: z.boolean().optional(),
    visibleProperties: z.array(z.string().min(1).max(200)).max(64).optional(),
    /** `YYYY-MM-DD`, or null to clear the expiry date. */
    expiresAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    /** The zone the expiry day is measured in; the dialog sends the workspace's zone. */
    timeZone: z.string().max(64).optional(),
    /** Ask for a new address: the old one stops answering at once (PGS-290 rule 6). */
    regenerate: z.boolean().optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.publish')
  const input = await readJson(req, settingsSchema)
  return pageAction(() => {
    const { page } = scopedPage(pageId, workspaceId)
    const settings = getPagePermissionSettings(pageId)
    const now = Date.now()
    // A publish write sweeps expired rows at once, so a change is never read against a stale sweep.
    expirePublishedPages(now, undefined, { force: true })
    const previous = getPublishedPage(pageId)
    const pages = listStoredPages(workspaceId)

    if (input.regenerate) {
      const retired = previous?.token ?? null
      const plan = planRegenerateToken({ record: previous, token: freshToken(), now })
      if (!plan.ok) refuse(plan.refusal)
      // The old address is recorded as retired before the new one is used, so it can never come back.
      if (retired) retirePublishToken({ token: retired, pageId, now })
      savePublishedPage(plan.record)
      return Response.json({ publish: stateOf(plan.record, now) })
    }
    const plan = planPublish({
      page: {
        id: page.id,
        locked: page.locked,
        hasChildren: pages.some((p) => p.parentId === pageId),
      },
      linkState: settings.linkState,
      previous,
      actorId: principal.actorId,
      now,
      token: previous?.token ?? freshToken(),
      includeChildren: input.includeChildren,
      searchIndex: input.searchIndex,
      visibleProperties: input.visibleProperties,
      expiresAt: resolveExpiry(input.expiresAt, input.timeZone),
    })
    if (!plan.ok) {
      if (plan.refusal === 'children_choice_required') conflict(plan.refusal)
      if (plan.refusal === 'invalid_expiry')
        throw new ApiError(400, 'Invalid expiry', { messageId: plan.refusal })
      refuse(plan.refusal)
    }
    // The plan check runs on a publish that would otherwise succeed, so a page that cannot be
    // published at all still answers with its own refusal and never with a limit refusal.
    // A page that is not live yet costs one of the plan's published pages; re-publishing or changing
    // a setting does not (USE-001 rule 8). The level is the live row count in this request, so the
    // check is exact before any meter row exists.
    // Children that publish with this page each cost one as well: every descendant the loop below
    // writes that is not live yet, counted from the same rows, so the check is exact for the write.
    const liveBefore = new Set(listLivePublishedPages(workspaceId, now).map((row) => row.pageId))
    const pageCost =
      !input.regenerate && (!previous || publishStatus(previous, now) !== 'live') ? 1 : 0
    const childCost = plan.record.includeChildren
      ? descendantsOf(workspaceId, pageId).filter((childId) => !liveBefore.has(childId)).length
      : 0
    if (pageCost + childCost > 0) {
      guardHostedWrite({
        workspaceId,
        limitKey: 'published_pages',
        usage: publishedPageLevel(workspaceId, now),
        pending: pageCost + childCost,
        now: new Date(now).toISOString(),
      })
    }

    const record: PublishedPageRecord = {
      ...plan.record,
      workspaceId,
      parentPublication: null,
    }
    savePublishedPage(record)

    // "Children publish too" gives every descendant its own address, so a link between published
    // pages resolves and the reader can show the branch. Turning it off takes those rows down.
    const publishedChildren: { pageId: string; title: string; address: string }[] = []
    if (record.includeChildren) {
      const live = new Set(listLivePublishedPages(workspaceId, now).map((row) => row.pageId))
      const titles = new Map(pages.map((p) => [p.id, p.title]))
      for (const childId of descendantsOf(workspaceId, pageId)) {
        if (live.has(childId)) continue
        const childRecord: PublishedPageRecord = {
          ...record,
          pageId: childId,
          parentPublication: pageId,
          publishedAt: now,
          updatedAt: now,
        }
        savePublishedPage(childRecord)
        // The address is only ever known here, so it is handed back with the response.
        if (childRecord.token)
          publishedChildren.push({
            pageId: childId,
            title: titles.get(childId) ?? '',
            address: publishAddress(childRecord.token),
          })
      }
    } else {
      revokePublishedDescendants({
        pageId,
        actorId: principal.actorId,
        reason: 'children_unpublished',
        now,
      })
    }
    // The meter is written only after the rows exist, so the usage screen and the rows agree.
    recordPublishedPageLevel(workspaceId, now)
    return Response.json({ publish: stateOf(record, now), publishedChildren })
  })
})

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.publish')
  const input = await readJson(req, settingsSchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const now = Date.now()
    // A publish write sweeps expired rows at once, so a change is never read against a stale sweep.
    expirePublishedPages(now, undefined, { force: true })
    const plan = planUpdatePublish({
      record: getPublishedPage(pageId),
      now,
      includeChildren: input.includeChildren,
      searchIndex: input.searchIndex,
      visibleProperties: input.visibleProperties,
      expiresAt: resolveExpiry(input.expiresAt, input.timeZone),
    })
    if (!plan.ok) {
      if (plan.refusal === 'invalid_expiry')
        throw new ApiError(400, 'Invalid expiry', { messageId: plan.refusal })
      refuse(plan.refusal)
    }
    savePublishedPage(plan.record)
    return Response.json({ publish: stateOf(plan.record, now) })
  })
})

const deleteSchema = z.object({ reason: z.string().max(200).optional() }).strict()

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.publish')
  const body = await req
    .json()
    .then((value) => deleteSchema.parse(value))
    .catch(() => ({ reason: undefined }))
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const now = Date.now()
    // A publish write sweeps expired rows at once, so a change is never read against a stale sweep.
    expirePublishedPages(now, undefined, { force: true })
    const plan = planUnpublish({
      record: getPublishedPage(pageId),
      actorId: principal.actorId,
      reason: body.reason ?? 'publisher_unpublished',
      now,
    })
    if (!plan.ok) refuse(plan.refusal)
    savePublishedPage(plan.record)
    const revokedChildren = revokePublishedDescendants({
      pageId,
      actorId: principal.actorId,
      reason: 'parent_unpublished',
      now,
    })
    // The rows just changed, so the level is rewritten: a usage screen that still shows the page
    // the owner just took down is the number they argue with.
    recordPublishedPageLevel(workspaceId, now)
    return Response.json({ publish: stateOf(plan.record, now), revokedChildren })
  })
})
