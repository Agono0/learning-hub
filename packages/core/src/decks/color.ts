/**
 * A deck's colour mark (spec 10.100 DCL-001, DCL-002).
 *
 * The palette is fixed and small: eight colours plus none, each with a tested contrast pair for the
 * light and dark themes, because an author-picked hex that vanishes in dark mode is the same defect
 * we refuse on cards. The colour is a marker, never information: counts and states stay text, so a
 * colour-blind learner loses nothing. The default is none, and none looks like every deck does today.
 */
export interface DeckColor {
  id: string
  /** The catalogue key that carries the colour's name, so palette names localise. */
  nameKey: string
  /** The chip's fill, text and ring, with the tested pair for each theme. */
  chip: string
}

export const DECK_COLORS: readonly DeckColor[] = [
  {
    id: 'indigo',
    nameKey: 'l11b.deckColor.indigo',
    chip: 'bg-indigo-500/20 text-indigo-700 ring-indigo-500/40 dark:bg-indigo-400/20 dark:text-indigo-200 dark:ring-indigo-400/40',
  },
  {
    id: 'teal',
    nameKey: 'l11b.deckColor.teal',
    chip: 'bg-teal-500/20 text-teal-700 ring-teal-500/40 dark:bg-teal-400/20 dark:text-teal-200 dark:ring-teal-400/40',
  },
  {
    id: 'emerald',
    nameKey: 'l11b.deckColor.emerald',
    chip: 'bg-emerald-500/20 text-emerald-700 ring-emerald-500/40 dark:bg-emerald-400/20 dark:text-emerald-200 dark:ring-emerald-400/40',
  },
  {
    id: 'amber',
    nameKey: 'l11b.deckColor.amber',
    chip: 'bg-amber-500/20 text-amber-800 ring-amber-500/40 dark:bg-amber-400/20 dark:text-amber-200 dark:ring-amber-400/40',
  },
  {
    id: 'rose',
    nameKey: 'l11b.deckColor.rose',
    chip: 'bg-rose-500/20 text-rose-700 ring-rose-500/40 dark:bg-rose-400/20 dark:text-rose-200 dark:ring-rose-400/40',
  },
  {
    id: 'violet',
    nameKey: 'l11b.deckColor.violet',
    chip: 'bg-violet-500/20 text-violet-700 ring-violet-500/40 dark:bg-violet-400/20 dark:text-violet-200 dark:ring-violet-400/40',
  },
  {
    id: 'sky',
    nameKey: 'l11b.deckColor.sky',
    chip: 'bg-sky-500/20 text-sky-700 ring-sky-500/40 dark:bg-sky-400/20 dark:text-sky-200 dark:ring-sky-400/40',
  },
  {
    id: 'stone',
    nameKey: 'l11b.deckColor.stone',
    chip: 'bg-stone-500/20 text-stone-700 ring-stone-500/40 dark:bg-stone-400/20 dark:text-stone-200 dark:ring-stone-400/40',
  },
] as const

export const DECK_COLOR_IDS = DECK_COLORS.map((color) => color.id)

/** The colour a stored value names, or null for none: no value, an unknown value, or an explicit none. */
export function deckColor(value: string | null | undefined): DeckColor | null {
  if (!value) return null
  return DECK_COLORS.find((color) => color.id === value) ?? null
}

/** Only a palette id is accepted; there is no custom hex and no workspace colour policy (DCL-002). */
export function isDeckColor(value: unknown): value is string {
  return typeof value === 'string' && DECK_COLOR_IDS.includes(value)
}

/** The chip classes for one colour, so the mark cannot drift from the tested pair. */
export function deckColorChip(value: string | null | undefined): string {
  const color = deckColor(value)
  return color ? color.chip : ''
}
