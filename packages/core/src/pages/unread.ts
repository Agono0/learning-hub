/**
 * Unread markers in a shared page (spec 09 COL-1150 to COL-1155). A page remembers the moment each
 * member last looked; blocks another member changed after that moment get a thin marker, the lists
 * show a count, and one action jumps to the first of them.
 *
 * Two rules keep this from becoming noise: a large change turns the markers into one banner instead
 * of hundreds of lines, and a member's own edits never mark anything. Seen state is private: nobody
 * sees another member's position, and a young member only ever gets a count, never per-block marks.
 */
import type { Block } from '../blocks/tree'

/** Past this many changed blocks the page shows one banner rather than individual markers. */
export const LARGE_CHANGE_THRESHOLD = 40

/** A count shown in a list never grows past this; the flag says there is more. */
export const UNREAD_COUNT_CAP = 99

export interface SeenState {
  pageId: string
  principalId: string
  /** Epoch ms of the moment the member last looked at the page. */
  seenAt: number
}

export interface BlockEdit {
  blockId: string
  principalId: string
  at: number
}

export interface UnreadResult {
  /** Blocks another member changed after the member last looked, in page order. */
  blockIds: string[]
  count: number
  /** True when the count was capped, so the badge can say 99+. */
  over: boolean
  /** True when the change is large enough to show a banner instead of markers. */
  large: boolean
  /** The block a jump should land on, or null when nothing is unread. */
  firstBlockId: string | null
}

/** The last edit of a block, from the edit log, so an author is known rather than guessed. */
function lastEditOf(edits: readonly BlockEdit[], blockId: string): BlockEdit | null {
  let latest: BlockEdit | null = null
  for (const edit of edits) {
    if (edit.blockId !== blockId) continue
    if (!latest || edit.at > latest.at) latest = edit
  }
  return latest
}

/**
 * What one member has not seen yet. A block counts when it changed after `seenAt` and its last edit
 * was by someone else; a block with no edit row falls back to its own updatedAt and counts as
 * another member's change, which is the safe direction for a marker.
 */
export function unreadFor(input: {
  blocks: readonly Block[]
  seenAt: number
  viewerId: string
  edits: readonly BlockEdit[]
}): UnreadResult {
  const changed: string[] = []
  for (const block of input.blocks) {
    const edit = lastEditOf(input.edits, block.id)
    const at = edit?.at ?? block.updatedAt
    if (at <= input.seenAt) continue
    if (edit && edit.principalId === input.viewerId) continue
    changed.push(block.id)
  }
  const count = changed.length
  return {
    blockIds: changed,
    count: Math.min(count, UNREAD_COUNT_CAP),
    over: count > UNREAD_COUNT_CAP,
    large: count > LARGE_CHANGE_THRESHOLD,
    firstBlockId: changed[0] ?? null,
  }
}

/** A count for a list row: the cap and the flag, with no per-block detail. */
export function unreadCountOnly(unread: UnreadResult): { count: number; over: boolean } {
  return { count: unread.count, over: unread.over }
}

/**
 * Whether the viewer may see the owner's position. Seen state is private, so the answer is only ever
 * the viewer's own state.
 */
export function seenStateVisibleTo(owner: string, viewer: string): boolean {
  return owner === viewer
}

/**
 * What a young member sees: a count, no markers. Rule COL-1155 keeps individual state away from a
 * young member's page, so the marker list comes back empty while the count stays.
 */
export function forYoungMember(unread: UnreadResult): UnreadResult {
  return { ...unread, blockIds: [], firstBlockId: null }
}

/**
 * Where a jump lands. `fromIndex` is the block the member is looking at now, so a jump goes forward
 * to the next unread block and wraps to the first when there is none after it.
 */
export function nextUnreadBlockId(
  unread: UnreadResult,
  blocks: readonly Block[],
  fromIndex: number,
): string | null {
  if (unread.blockIds.length === 0) return null
  const order = new Map(blocks.map((block, index) => [block.id, index]))
  const after = unread.blockIds.find((id) => (order.get(id) ?? -1) > fromIndex)
  return after ?? unread.blockIds[0]
}
