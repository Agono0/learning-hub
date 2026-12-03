/**
 * Collaborator colours (COL-003 rule 4, COL-130).
 *
 * Ten fixed values, given out by join order and reused once released. Every value reaches 3:1
 * (the AA ratio for UI shapes) against both a white and a near-black page, which the unit test checks
 * with `contrastRatio` below.
 */
export const COLLAB_PALETTE = [
  '#d9480f',
  '#0b7285',
  '#7048e8',
  '#2b8a3e',
  '#c2255c',
  '#1971c2',
  '#e8590c',
  '#9c36b5',
  '#087f5b',
  '#c92a2a',
] as const

export const LIGHT_BACKGROUND = '#ffffff'
export const DARK_BACKGROUND = '#121212'

function channel(c: number): number {
  const v = c / 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16)
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  )
}

/** WCAG contrast ratio between two `#rrggbb` colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * Give each participant a colour. `current` keeps the colour a person already has on this page, so
 * nobody changes colour while others come and go. A new person takes the lowest free palette slot;
 * when all ten are taken the palette repeats in join order.
 */
export function assignColors(
  userIdsInJoinOrder: readonly string[],
  current: ReadonlyMap<string, string> = new Map(),
): Map<string, string> {
  const live = new Set(userIdsInJoinOrder)
  const out = new Map<string, string>()
  const used = new Set<string>()
  for (const id of userIdsInJoinOrder) {
    const had = current.get(id)
    if (had && !used.has(had) && (COLLAB_PALETTE as readonly string[]).includes(had)) {
      out.set(id, had)
      used.add(had)
    }
  }
  let overflow = 0
  for (const id of userIdsInJoinOrder) {
    if (!live.has(id) || out.has(id)) continue
    const free = COLLAB_PALETTE.find((c) => !used.has(c))
    if (free) {
      out.set(id, free)
      used.add(free)
    } else {
      out.set(id, COLLAB_PALETTE[overflow % COLLAB_PALETTE.length]!)
      overflow += 1
    }
  }
  return out
}
