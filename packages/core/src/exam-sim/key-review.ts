/**
 * ARE-056: answer keys. Every auto-graded question carries a key; a question without one cannot join
 * an auto-graded exam, and the profile editor can list what is missing before the profile is shared.
 */
export type AutoGradedType =
  | 'choice'
  | 'multi_choice'
  | 'true_false'
  | 'typed'
  | 'matching'
  | 'ordering'
  | 'fill_blank'
  | 'numeric'

export interface KeyedQuestion {
  id: string
  type: AutoGradedType | 'oral_reading'
  /** False when the question has no key at all. */
  hasKey: boolean
  /** Accepted-answer list for typed questions (ARE-046). Empty for other types. */
  accepted?: readonly string[]
}

/** Rule 1: the questions that would break an auto-graded sitting, named rather than counted. */
export function keyGaps(questions: readonly KeyedQuestion[]): string[] {
  return questions.filter((q) => q.type !== 'oral_reading' && !q.hasKey).map((q) => q.id)
}

/** Rule 1: assembly refuses, and the refusal names the question so the editor can jump to it. */
export function assemblyRefusal(
  questions: readonly KeyedQuestion[],
): { ok: true } | { ok: false; reason: 'keyless_question'; questionId: string } {
  const gaps = keyGaps(questions)
  if (gaps.length === 0) return { ok: true }
  return { ok: false, reason: 'keyless_question', questionId: gaps[0]! }
}

export interface KeyReviewRow {
  id: string
  type: KeyedQuestion['type']
  /** The key as the reviewer reads it: the accepted list, joined for display. */
  display: string
  /** True when a typed key carries no accepted alternatives, which is suspicious rather than wrong. */
  suspicious: boolean
}

/** Rule 3: one table a teacher can scan for the whole profile before sharing it. */
export function keyReviewRows(questions: readonly KeyedQuestion[]): KeyReviewRow[] {
  return questions.map((q) => {
    const accepted = q.accepted ?? []
    const suspicious = q.type === 'typed' && accepted.length === 0
    return {
      id: q.id,
      type: q.type,
      display: q.hasKey ? accepted.join(' | ') : '',
      suspicious,
    }
  })
}

/**
 * Rule 4: a key edit is a profile version change, so the caller must offer the regrade (ARE-053)
 * whenever attempts already exist. Returning the flag keeps that decision out of the UI.
 */
export function keyEditConsequence(attempts: number): {
  offersRegrade: boolean
  bumpsVersion: true
} {
  return { offersRegrade: attempts > 0, bumpsVersion: true }
}
