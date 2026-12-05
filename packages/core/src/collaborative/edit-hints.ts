/**
 * Soft edit hints on blocks (COL-006).
 *
 * A hint is advisory: it never blocks input and never rejects a write. It is set when a participant
 * focuses a block, refreshed every 10 s, and cleared 15 s after the last refresh. At most one hint
 * per block; two people read "2 people editing" with both names in the tooltip. Typing into a hinted
 * block shows "you and Nour" for 5 s. Hints are off in focus mode and hidden in read-only mode.
 */

/** A focused block is refreshed this often while focus is held (rule 2). */
export const HINT_REFRESH_MS = 10_000
/** A hint clears this long after the last refresh (rule 2). */
export const HINT_CLEAR_MS = 15_000
/** A local user typing over a hint shows the overlap for this long (rule 5). */
export const OVERLAP_MS = 5_000

export interface HintParticipant {
  userId: string
  name: string
  blockId: string
  /** Last time this participant refreshed focus on the block, ms. */
  lastRefreshAt: number
  /** A read-only participant never produces a hint. */
  canEdit: boolean
}

export interface EditHint {
  blockId: string
  userIds: string[]
  names: string[]
  label: string
  plural: boolean
  overlap: boolean
}

export interface HintOptions {
  now: number
  selfUserId?: string
  /** The page is in read-only mode; every hint disappears (rule 6). */
  readOnly?: boolean
  /** The page is in focus mode; hints are off unless the user turned them on (rule 7). */
  focusMode?: boolean
  hintsInFocusMode?: boolean
  /** Blocks the local user can see; a hint on a collapsed block is not rendered (rule 8). */
  visibleBlockIds?: ReadonlySet<string>
  /** The block the local user just typed into, and when (rule 5). */
  typedBlockId?: string
  typedAt?: number
}

function dedupeById(list: readonly HintParticipant[]): HintParticipant[] {
  const byId = new Map<string, HintParticipant>()
  for (const p of list) if (!byId.has(p.userId)) byId.set(p.userId, p)
  return [...byId.values()]
}

/**
 * One hint per block for every participant whose focus is still fresh. The local user is never
 * listed in their own hint. The label is English here; the UI translates it and uses the locale's
 * plural rules.
 */
export function aggregateHints(
  participants: readonly HintParticipant[],
  opts: HintOptions,
): EditHint[] {
  if (opts.readOnly) return []
  if (opts.focusMode && !opts.hintsInFocusMode) return []

  const byBlock = new Map<string, HintParticipant[]>()
  for (const p of participants) {
    if (!p.canEdit) continue
    if (opts.selfUserId && p.userId === opts.selfUserId) continue
    if (opts.visibleBlockIds && !opts.visibleBlockIds.has(p.blockId)) continue
    if (opts.now - p.lastRefreshAt >= HINT_CLEAR_MS) continue
    const list = byBlock.get(p.blockId) ?? []
    list.push(p)
    byBlock.set(p.blockId, list)
  }

  const hints: EditHint[] = []
  for (const [blockId, list] of byBlock) {
    const unique = dedupeById(list)
    const names = unique.map((p) => p.name)
    const overlap =
      opts.typedBlockId === blockId &&
      opts.typedAt !== undefined &&
      opts.now - opts.typedAt <= OVERLAP_MS
    const plural = unique.length > 1
    const label = overlap
      ? unique.length === 1
        ? `you and ${names[0]}`
        : `you and ${unique.length} people`
      : plural
        ? `${unique.length} people editing`
        : `${names[0]} is editing`
    hints.push({
      blockId,
      userIds: unique.map((p) => p.userId),
      names,
      label,
      plural,
      overlap,
    })
  }
  return hints
}
