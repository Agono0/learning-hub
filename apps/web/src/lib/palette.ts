/**
 * The palette the project and tag colour pickers offer.
 *
 * One definition, because the two pages that use it had drifted into two copies of the same six
 * keys and the same `colorDot` mapping (page audit: /tasks/projects, /tasks/tags).
 */
export const PALETTE = ['neutral', 'indigo', 'teal', 'amber', 'rose', 'lime'] as const

export type PaletteKey = (typeof PALETTE)[number]

const DOT: Record<PaletteKey, string> = {
  neutral: 'bg-neutral-400',
  indigo: 'bg-indigo-500',
  teal: 'bg-teal-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  lime: 'bg-lime-500',
}

/** Dot class per palette key; unknown keys fall back to neutral. */
export function colorDot(color: string | null): string {
  return DOT[(color ?? 'neutral') as PaletteKey] ?? DOT.neutral
}
