/**
 * Accessibility setup at first reading (spec 18/49 WLC-005): contrast, text size and motion, with a
 * preview. The screen can be skipped, the choice is stored, and the same screen opens later.
 */
export const CONTRASTS = ['normal', 'high'] as const
export const TEXT_SCALES = [1, 1.15, 1.3, 1.5] as const
export const MOTIONS = ['system', 'reduced'] as const

export interface ReadingA11y {
  contrast: (typeof CONTRASTS)[number]
  textScale: (typeof TEXT_SCALES)[number]
  motion: (typeof MOTIONS)[number]
  /** True once the reader chose or skipped, so the screen is not offered again unasked (rule 4). */
  seen: boolean
}

export const DEFAULT_A11Y: ReadingA11y = {
  contrast: 'normal',
  textScale: 1,
  motion: 'system',
  seen: false,
}

export function cleanA11y(raw: unknown): ReadingA11y {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_A11Y }
  const r = raw as Partial<Record<keyof ReadingA11y, unknown>>
  return {
    contrast: r.contrast === 'high' ? 'high' : 'normal',
    textScale: (TEXT_SCALES as readonly unknown[]).includes(r.textScale)
      ? (r.textScale as ReadingA11y['textScale'])
      : 1,
    motion: r.motion === 'reduced' ? 'reduced' : 'system',
    seen: r.seen === true,
  }
}

/** Rule 1: skip keeps the defaults and records that the screen was shown. */
export function skipA11y(): ReadingA11y {
  return { ...DEFAULT_A11Y, seen: true }
}

/** Rule 3: a choice is stored and marks the screen seen. */
export function chooseA11y(
  current: ReadingA11y,
  patch: Partial<Omit<ReadingA11y, 'seen'>>,
): ReadingA11y {
  return cleanA11y({ ...current, ...patch, seen: true })
}

/**
 * Rule 2: the style the preview paragraph wears.
 *
 * The theme is an input because the preview is also the sample a first reading reads: a light card
 * on a dark page is not a preview of anything, it is a flash. High contrast stays black on white in
 * both themes (that is the point of it); the normal pair follows the page.
 */
export function previewStyle(
  a: ReadingA11y,
  theme: 'light' | 'dark' = 'light',
): {
  fontSize: string
  color: string
  background: string
  transition: string
} {
  const high = a.contrast === 'high'
  const dark = theme === 'dark'
  return {
    fontSize: `${a.textScale}em`,
    color: high ? (dark ? '#ffffff' : '#000000') : dark ? 'var(--text-primary)' : '#1f2937',
    background: high ? (dark ? '#000000' : '#ffffff') : dark ? 'var(--hub-panel)' : '#f8fafc',
    transition: a.motion === 'reduced' ? 'none' : 'font-size 150ms ease',
  }
}
