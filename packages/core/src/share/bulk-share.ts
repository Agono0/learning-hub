/**
 * Bulk page share (section 6 slice U): put the link row of several pages in one state at once.
 *
 * The link row is the one `pages/link-access` defines: off, workspace or anyone, at view or comment.
 * This module is the plan that comes before any write, like `pages/bulk-plan` is for moves: who is
 * acted on, who is skipped and why, and whether the person has to confirm first. Pure: the caller
 * hands it the page facts and writes only what `act` names.
 *
 * Rules, each one a refusal the screen can say in words:
 * - Only a page the person has full access to can be shared, because sharing a page is a decision
 *   about everyone who is not in the room (PRM-084).
 * - A page in the trash is not shared.
 * - A page holding a private vault item cannot go to anyone (`setLinkState` says so).
 * - A page already in the requested state is reported as unchanged, not rewritten, so its address
 *   and its history stay as they were.
 * - Turning on "anyone with the link" for more than one page needs the person's confirmation, since
 *   one tap would otherwise publish several pages to whoever holds a link.
 */
import { setLinkState, type LinkState } from '../pages/link-access'

/** The most pages one request may name. */
export const BULK_SHARE_LIMIT = 200

export interface BulkSharePage {
  id: string
  title: string
  /** What the person may do on the page. */
  access: 'full' | 'edit' | 'comment' | 'view' | 'none'
  trashed: boolean
  hasPrivateVaultItem: boolean
  link: { state: LinkState; level: 'view' | 'comment' }
}

export interface BulkShareRequest {
  state: LinkState
  level: 'view' | 'comment'
}

export type BulkShareSkipReason =
  'missing' | 'trashed' | 'not-full-access' | 'vault-blocks-anyone' | 'unchanged'

export interface BulkShareSkip {
  id: string
  reason: BulkShareSkipReason
}

export interface BulkSharePlan {
  /** Pages whose link row will be written, in the order they were named. */
  act: string[]
  skipped: BulkShareSkip[]
  /** True when the request must carry `confirmAnyone` before anything is written. */
  needsConfirm: boolean
  /** Catalog key for the line the screen shows beside the confirmation, or null. */
  warningKey: string | null
}

/** Names each id once, in order, and drops ids the caller sent twice. */
function unique(ids: readonly string[]): string[] {
  return [...new Set(ids)]
}

export function planBulkShare(
  pages: readonly BulkSharePage[],
  ids: readonly string[],
  request: BulkShareRequest,
): BulkSharePlan {
  const byId = new Map(pages.map((page) => [page.id, page]))
  const act: string[] = []
  const skipped: BulkShareSkip[] = []
  let warningKey: string | null = null
  for (const id of unique(ids)) {
    const page = byId.get(id)
    if (!page) {
      skipped.push({ id, reason: 'missing' })
      continue
    }
    if (page.trashed) {
      skipped.push({ id, reason: 'trashed' })
      continue
    }
    if (page.access !== 'full') {
      skipped.push({ id, reason: 'not-full-access' })
      continue
    }
    const next = setLinkState({
      link: { state: page.link.state, level: request.level, address: '' },
      state: request.state,
      hasPrivateVaultItem: page.hasPrivateVaultItem,
    })
    if (!next.ok) {
      skipped.push({ id, reason: 'vault-blocks-anyone' })
      continue
    }
    if (page.link.state === request.state && page.link.level === request.level) {
      skipped.push({ id, reason: 'unchanged' })
      continue
    }
    warningKey = next.warningKey ?? warningKey
    act.push(id)
  }
  return {
    act,
    skipped,
    needsConfirm: request.state === 'anyone' && act.length > 1,
    warningKey,
  }
}
