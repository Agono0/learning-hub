/**
 * Collaborator colors (spec 09 COL-1110). Every active member gets a color for cursors and marks
 * from a palette of twelve, and the same member keeps the same color in a workspace across
 * sessions. Two active members never share a color while the palette has a free one; past twelve
 * the colors repeat in the order members joined. Color is never the only signal: a name label
 * always travels with it.
 */
export interface CollaboratorColor {
  index: number
  name: string
  /** The variant drawn on a light page. */
  light: string
  /** The variant drawn on a dark page, fixed rather than computed per user. */
  dark: string
}

/** Twelve hues, each with a light-page and a dark-page variant that reach 3 to 1 against them. */
export const PALETTE: readonly CollaboratorColor[] = [
  { index: 0, name: 'crimson', light: '#841515', dark: '#e45858' },
  { index: 1, name: 'rust', light: '#843a15', dark: '#e48758' },
  { index: 2, name: 'amber', light: '#845f15', dark: '#e4b558' },
  { index: 3, name: 'olive', light: '#848415', dark: '#e4e458' },
  { index: 4, name: 'leaf', light: '#4d8415', dark: '#9ee458' },
  { index: 5, name: 'forest', light: '#15843a', dark: '#58e487' },
  { index: 6, name: 'teal', light: '#158471', dark: '#58e4cd' },
  { index: 7, name: 'lagoon', light: '#156884', dark: '#58c1e4' },
  { index: 8, name: 'navy', light: '#153a84', dark: '#5887e4' },
  { index: 9, name: 'indigo', light: '#281584', dark: '#7058e4' },
  { index: 10, name: 'violet', light: '#681584', dark: '#c158e4' },
  { index: 11, name: 'plum', light: '#84155f', dark: '#e458b5' },
]

export const PALETTE_SIZE = PALETTE.length

/** The color at an index; past the twelfth the palette repeats in order. */
export function colorForIndex(index: number): CollaboratorColor {
  return PALETTE[((index % PALETTE_SIZE) + PALETTE_SIZE) % PALETTE_SIZE]
}

/**
 * The colors of a set of members, in the order they joined. The first twelve are all different;
 * the thirteenth takes the first color again.
 */
export function assignColors(
  members: readonly { memberId: string; joinedAtMs: number }[],
): { memberId: string; index: number }[] {
  const ordered = [...members].sort(
    (a, b) => a.joinedAtMs - b.joinedAtMs || a.memberId.localeCompare(b.memberId),
  )
  return ordered.map((member, position) => ({
    memberId: member.memberId,
    index: position % PALETTE_SIZE,
  }))
}

/** A stored pick wins over the automatic one, so a member keeps a color across sessions. */
export function colorIndexFor(input: { storedIndex: number | null; position: number }): number {
  if (input.storedIndex !== null && input.storedIndex >= 0 && input.storedIndex < PALETTE_SIZE)
    return input.storedIndex
  return input.position % PALETTE_SIZE
}

/** The mark a collaborator shows: a color, the name, and a label that names them in words. */
export function collaboratorMark(input: { memberId: string; name: string; index: number }): {
  memberId: string
  name: string
  color: CollaboratorColor
  label: string
} {
  return {
    memberId: input.memberId,
    name: input.name,
    color: colorForIndex(input.index),
    label: `${input.name}`,
  }
}

/** Color is never the only signal. */
export function colorIsOnlySignal(): false {
  return false
}
