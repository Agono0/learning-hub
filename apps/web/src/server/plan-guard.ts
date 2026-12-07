/**
 * The hosted-write plan guard (ENT-003; spec 15.2): the one call a route makes before a write that
 * could pass a hosted limit.
 *
 * The check runs before the write, on the same limit table the usage screen reads (ENT-003 rule 1),
 * and a refusal changes nothing (rule 2) because it throws before the caller touches a row. The
 * refusal carries PAPI-005's body shape with `plan.limit.exceeded` and the numbers a client needs to
 * act on: which limit, the usage, the cap, and the way forward (rule 3, rule 7).
 *
 * A caller passes the usage it can see. For a level meter (published pages, hosted bytes, seats) that
 * is the row count computed in the same request, never the meter table: a limit that is computable
 * exactly must not fail open while a meter row is missing, which is how the check stayed decorative
 * before this. Event meters (AI requests, automation runs) read their meter and increment after the
 * write succeeds.
 *
 * When the usage itself cannot be read the check allows the write and logs (rule 10), because a
 * metering outage must not stop the product.
 */
import { LIMIT_REFUSAL_CODE, checkHostedWrite } from '@learning-hub/core/plans'
import { isPubliclyVisible } from '@learning-hub/core/forms'
import { listFormsByWorkspace } from '@learning-hub/db/repos/forms'
import { resolveWorkspaceEntitlements, setLevelMeter } from '@learning-hub/db/repos/plans-usage'
import { listLivePublishedPages } from '@learning-hub/db/repos/published-pages'
import { workspaceStorageBytes } from '@learning-hub/db/repos/storage-usage'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { ApiError } from '@/lib/api'
import { currentCycleByLimit } from '@/server/usage-readings'

export interface HostedWriteCheck {
  /** The workspace the write belongs to: the plan that applies is that workspace's own (ENT-002). */
  workspaceId: string
  limitKey: string
  /** Current usage for this workspace, or null when the usage could not be read. */
  usage: number | null
  /** How many units this write adds; defaults to 1. A batch passes its size (rule 4). */
  pending?: number
  /** ISO reset moment for a windowed meter, so the refusal can say when waiting works. */
  resetAt?: string
  now?: string
}

/**
 * Refuse the write when it would pass a hard hosted limit. Returns quietly when it fits, so a route
 * reads `guardHostedWrite(...)` on the line before the write and nothing else.
 */
export function guardHostedWrite(input: HostedWriteCheck): void {
  const now = input.now ?? new Date().toISOString()
  const resolved = resolveWorkspaceEntitlements(now, { workspaceId: input.workspaceId })
  const check = checkHostedWrite({
    limitKey: input.limitKey,
    entitlements: resolved.set,
    usage: input.usage,
    ...(input.pending !== undefined ? { pending: input.pending } : {}),
    ...(input.resetAt ? { resetAt: input.resetAt } : {}),
  })
  if (!check.ok) {
    const refusal = check.refusal
    throw new ApiError(
      403,
      refusal.message,
      {
        code: refusal.code,
        limitKey: refusal.limitKey,
        usage: refusal.usage,
        limit: refusal.limit,
        action: refusal.action,
        ...(refusal.resetAt ? { resetAt: refusal.resetAt } : {}),
        ...(refusal.fits !== undefined ? { fits: refusal.fits } : {}),
      },
      LIMIT_REFUSAL_CODE,
    )
  }
  // The logged line travels with the decision, so a caller cannot keep one and drop the other.
  if ('meterOutage' in check && check.meterOutage) console.warn(`[plan-guard] ${check.meterOutage}`)
}

/**
 * The published-pages level, in the unit the spec names (USE-001 rule 8: "Publishing counts hosted
 * pages that exist, not publish actions, so re-publishing does not consume a quota", and the limit
 * table's own note: "hosted pages that exist"). The unit is a page, so:
 *
 * - a standalone published page costs one;
 * - a live site costs its live page count, with a floor of one, because a live site with no pages is
 *   still a hosted address;
 * - a page that is both published alone and inside a live site is one hosted page and is counted
 *   once, which is why the ids are unioned rather than the counts added;
 * - a site whose include list is about to change is counted by the list it will have when the caller
 *   says so, so the route that sets that list measures the level its own write creates.
 *
 * Everything this counts is guarded by a route and everything guarded is counted here, so the number
 * the usage screen shows and the number a refusal is measured against are the same number. Forms
 * join this count when their publish route is guarded.
 */
export function publishedPageLevel(
  workspaceId: string,
  now: number,
  /**
   * The site whose include list this call should count as it will be after the write. The route that
   * sets the list passes the ids it is about to set, because that write raises the level and the
   * guard has to measure the level it creates, not the one it replaces.
   */
  prospective?: { siteId: string; pageIds: readonly string[] },
): number {
  const hosted = new Set(listLivePublishedPages(workspaceId, now).map((row) => row.pageId))
  const liveSites = sitesRepo
    .listSites(workspaceId)
    .filter((site) => site.publishedAt !== null && site.unpublishedAt === null)
  let floor = 0
  for (const site of liveSites) {
    const ids =
      prospective && prospective.siteId === site.id
        ? prospective.pageIds
        : sitesRepo.sitePageIds(site.id)
    if (ids.length === 0) floor += 1
    for (const id of ids) hosted.add(id)
  }
  // Forms are their own hosted address and never a page inside a site, so they add rather than join
  // the union above.
  const forms = listFormsByWorkspace(workspaceId).filter(
    (form) => form.publicId !== null && isPubliclyVisible(form.state),
  ).length
  return hosted.size + floor + forms
}

/**
 * Write the hosted-storage level after an upload succeeded, so the usage screen shows the bytes that
 * exist. Like the published-pages level this is written from the rows, never read back for a check.
 */
export function recordHostedStorageLevel(workspaceId: string, now: number): void {
  setLevelMeter({
    workspaceId,
    limitKey: 'hosted_storage_bytes',
    windowStart: currentCycleByLimit('UTC', new Date(now).toISOString()).hosted_storage_bytes,
    windowEnd: null,
    unit: 'bytes',
    value: workspaceStorageBytes(workspaceId),
  })
}

/**
 * Rewrite the level for each workspace an expiry sweep took pages out of. The sweep runs on a public
 * read, which is the only takedown path with no owner behind it, so the usage screen would otherwise
 * keep showing a page that stopped answering until the owner's next publish.
 */
export function recordExpiredPageLevels(expired: { workspaceId: string }[], now: number): void {
  for (const workspaceId of new Set(expired.map((row) => row.workspaceId))) {
    recordPublishedPageLevel(workspaceId, now)
  }
}

/**
 * Write the level meter after a publish succeeded, so the usage screen agrees with the rows. Never
 * read this back for a check: the check computes the level from the rows (see the header).
 */
export function recordPublishedPageLevel(workspaceId: string, now: number): void {
  setLevelMeter({
    workspaceId,
    limitKey: 'published_pages',
    windowStart: currentCycleByLimit('UTC', new Date(now).toISOString()).published_pages,
    windowEnd: null,
    unit: 'count',
    value: publishedPageLevel(workspaceId, now),
  })
}
