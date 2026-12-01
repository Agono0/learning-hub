/**
 * Block direction in shared editing (spec 09 COL-1210). A block carries a direction of auto, ltr or
 * rtl; auto reads it from the first strong letter. A direction change is an ordinary edit that
 * merges last writer wins, a new block copies the direction of the one before it, and lists and
 * tables follow the direction of the block they sit in.
 */
export type BlockDirection = 'auto' | 'ltr' | 'rtl'
export type ResolvedDirection = 'ltr' | 'rtl'

export const DIRECTIONS: readonly BlockDirection[] = ['auto', 'ltr', 'rtl']

const RTL_STRONG =
  /[\u0591-\u07FF\u0860-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u
const LTR_STRONG =
  /[\u0041-\u005A\u0061-\u007A\u00C0-\u024F\u0370-\u058F\u0900-\u1FFF\u2C00-\uD7FF\u{F900}-\u{FAFF}]/u
const NEUTRAL = /[\s\p{P}\p{N}\p{M}\p{S}]/u

export function isBlockDirection(value: unknown): value is BlockDirection {
  return value === 'auto' || value === 'ltr' || value === 'rtl'
}

/** The direction the first strong letter in the text states, or null when it states none. */
export function firstStrongDirection(text: string): ResolvedDirection | null {
  for (const character of text) {
    if (NEUTRAL.test(character)) continue
    if (RTL_STRONG.test(character)) return 'rtl'
    if (LTR_STRONG.test(character)) return 'ltr'
  }
  return null
}

/** What a block actually draws: its own choice, or what auto reads from its text. */
export function resolveDirection(
  direction: BlockDirection,
  text: string,
  fallback: ResolvedDirection = 'ltr',
): ResolvedDirection {
  if (direction !== 'auto') return direction
  return firstStrongDirection(text) ?? fallback
}

/** A new block copies the direction of the one before it. */
export function inheritsDirection(previous: BlockDirection): BlockDirection {
  return previous
}

/** A direction change merges like any other edit: the later write wins. */
export function directionMergeWins(
  local: { direction: BlockDirection; updatedAtMs: number },
  incoming: { direction: BlockDirection; updatedAtMs: number },
): BlockDirection {
  return incoming.updatedAtMs >= local.updatedAtMs ? incoming.direction : local.direction
}

/** A list or a table draws in the direction of the block it sits in. */
export function listDirection(direction: ResolvedDirection): ResolvedDirection {
  return direction
}
