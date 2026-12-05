/**
 * What the printed certificate page may hold (spec LMS-231, LMS-233, LMS-234). The page is made
 * from the stored snapshot, never from current course data. It holds the title, the date, the
 * hours and the code. The score is only there when the learner chose it. No learner id or device
 * id is ever part of it. Pure, so the page and its tests read the same rules.
 */

export interface SheetSnapshot {
  title?: string
  lessons?: number
  estHours?: number | null
  examScore?: number | null
  projects?: string[]
}

export interface SheetFacts {
  title: string
  /** An ISO date, shown by the page in the reader's language. */
  issuedAt: string
  code: string
  lessons: number | null
  hours: number | null
  /** Whole percent, present only when the learner chose to include it and a score exists. */
  scorePercent: number | null
  projects: string[]
  state: 'issued' | 'revoked' | 'expired'
}

export function sheetFacts(input: {
  snapshot: SheetSnapshot
  fallbackTitle: string
  issuedAt: string
  code: string
  state: 'issued' | 'revoked' | 'expired'
  includeScore: boolean
}): SheetFacts {
  const s = input.snapshot
  const score = typeof s.examScore === 'number' ? Math.round(s.examScore * 100) : null
  return {
    title: s.title?.trim() || input.fallbackTitle,
    issuedAt: input.issuedAt,
    code: input.code,
    lessons: typeof s.lessons === 'number' ? s.lessons : null,
    hours: typeof s.estHours === 'number' && s.estHours > 0 ? s.estHours : null,
    scorePercent: input.includeScore ? score : null,
    projects: input.includeScore ? (s.projects ?? []) : [],
    state: input.state,
  }
}

/** Keys of a sheet that must never appear on it, whatever the snapshot carries. */
export const SHEET_FORBIDDEN_KEYS = ['userId', 'learnerId', 'deviceId', 'email'] as const

/**
 * Print rules for the sheet. `size: auto` lets the printer use A4 or Letter, and the margin keeps
 * the border off the paper edge, so neither size clips.
 */
export const SHEET_PRINT_CSS =
  '@page { size: auto; margin: 12mm; } @media print { .cert-sheet { break-inside: avoid; box-shadow: none; max-width: 100%; } }'

/** A state line for a certificate that is no longer in good standing; none when it is current. */
export function sheetStateKey(state: SheetFacts['state']): string | null {
  return state === 'issued' ? null : `l9.sheet.state.${state}`
}
