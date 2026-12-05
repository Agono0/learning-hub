/**
 * WDW-002: linked scrolling, off by default, by page or by heading, with an
 * offset the reader can nudge when the two documents do not line up.
 */
export type LinkMode = 'off' | 'page' | 'heading'

export interface LinkState {
  mode: LinkMode
  /** Added to the follower's position, in the same units as the mode. */
  offset: number
}

export const LINK_DEFAULT: LinkState = { mode: 'off', offset: 0 }

/** Rule 4: one key toggles linking, and it cycles off, page, heading, off. */
export function toggleLink(state: LinkState): LinkState {
  const mode: LinkMode = state.mode === 'off' ? 'page' : state.mode === 'page' ? 'heading' : 'off'
  return { ...state, mode }
}

export interface FollowerTarget {
  /** Where the follower should go, clamped to the document. */
  position: number
  /** True when the position was clamped, so the UI can say the pair ran out. */
  clamped: boolean
}

/**
 * Where the other pane should be, given this one's position. Page mode is a
 * straight copy of the fraction; heading mode is a copy of the heading index,
 * which is why it needs the two heading lists rather than the positions alone.
 */
export function followerTarget(
  mode: LinkMode,
  leaderPosition: number,
  state: LinkState,
  headings?: { leader: number[]; follower: number[] },
): FollowerTarget | null {
  if (mode === 'off') return null
  let raw = leaderPosition + state.offset
  if (mode === 'heading' && headings) {
    // The section the leader is inside is the last heading at or before it, not
    // the next one: 0.45 in a document whose headings start at 0 and 0.4 is in
    // the section that starts at 0.4.
    let index = -1
    for (let i = 0; i < headings.leader.length; i += 1) {
      if (headings.leader[i]! <= leaderPosition) index = i
    }
    const target = index === -1 ? headings.follower.at(-1) : headings.follower[index]
    if (target !== undefined) raw = target + state.offset
  }
  const position = Math.min(1, Math.max(0, raw))
  return { position, clamped: position !== raw }
}
