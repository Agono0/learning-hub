/**
 * Bulk page share storage (section 6 slice U). The rules are `@learning-hub/core/share/bulk-share`;
 * this file writes what its plan names, in one transaction, so a failure part-way leaves every page
 * as it was. Each page goes through `setPageLinkAccess`, the same writer the single-page link row
 * uses, so the address a page already has is kept and a page turned on for the first time gets one.
 */
import { withTransaction } from '../transaction'
import { getPagePermissionSettings, setPageLinkAccess } from './page-permissions'
import type { LearningHubDB } from '../client'

export interface BulkLinkChange {
  pageId: string
  state: 'off' | 'workspace' | 'anyone'
  level: 'view' | 'comment'
}

export interface BulkLinkResult {
  pageId: string
  state: 'off' | 'workspace' | 'anyone'
  level: 'view' | 'comment'
  address: string | null
}

/** Writes every change or none. `newAddress` is called once per page that needs a fresh address. */
export function bulkSetPageLinkAccess(
  changes: readonly BulkLinkChange[],
  newAddress: () => string,
  opts: { db?: LearningHubDB; now?: number } = {},
): BulkLinkResult[] {
  return withTransaction((tx) => {
    const results: BulkLinkResult[] = []
    for (const change of changes) {
      const current = getPagePermissionSettings(change.pageId, {
        db: tx as unknown as LearningHubDB,
      })
      const address =
        change.state === 'off' ? current.linkAddress : (current.linkAddress ?? newAddress())
      const saved = setPageLinkAccess(
        { pageId: change.pageId, state: change.state, level: change.level, address },
        {
          db: tx as unknown as LearningHubDB,
          ...(opts.now === undefined ? {} : { now: opts.now }),
        },
      )
      results.push({
        pageId: change.pageId,
        state: saved.linkState,
        level: saved.linkLevel,
        address: saved.linkAddress,
      })
    }
    return results
  }, opts.db)
}
