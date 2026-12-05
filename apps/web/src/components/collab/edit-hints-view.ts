/**
 * The soft edit hints the block editor renders (COL-006). The rule lives in core
 * (`aggregateHints`): one hint per block, the local user never in their own hint, a stale focus
 * dropped, and a viewer never producing one. This is the page's side of it: which of the live
 * cursors count as someone editing a block, and what to call them.
 *
 * A cursor the presence route still returns is fresh by construction, because the route hides a
 * cursor 5 s after its last update. Names follow the same rule the row cursor labels use, so one
 * person is spelled the same way everywhere on the page.
 */
import { aggregateHints, type EditHint } from '@learning-hub/core/collaborative'
import { clampLabel } from '@learning-hub/core/collab-presence'
import type { RemoteCursor } from './useRemoteCursors'

export function hintsByBlock(
  cursors: readonly RemoteCursor[],
  opts: {
    selfUserId?: string
    now: number
    readOnly?: boolean
    focusMode?: boolean
    hintsInFocusMode?: boolean
    visibleBlockIds?: ReadonlySet<string>
    typedBlockId?: string
    typedAt?: number
  },
): Map<string, EditHint> {
  const participants = cursors
    .filter((c) => c.state === 'editing')
    .map((c) => ({
      userId: c.userId,
      name: clampLabel(c.userId),
      blockId: c.blockId,
      lastRefreshAt: opts.now,
      canEdit: true,
    }))
  const hints = aggregateHints(participants, opts)
  return new Map(hints.map((hint) => [hint.blockId, hint]))
}
