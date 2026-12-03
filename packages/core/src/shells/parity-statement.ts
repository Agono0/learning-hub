/**
 * What parity does not mean (spec 08 file 38, AMB-3606). The same session and
 * record, not an identical screen.
 */

/** Rules 1 and 5: one statement, above the differences table. */
export const PARITY_STATEMENT =
  'Each shell is laid out for its screen. The session and the record are the same in all of them.'

export function whereShown(): 'help-above-differences-table' {
  return 'help-above-differences-table'
}

/** Rules 2 and 4: the phrases that would claim identity or completeness. */
export const PROHIBITED_PHRASES = [
  'identical',
  'feature complete',
  'fully in sync',
  'full version',
  'the real app',
  'coming soon',
]

export function wordingCheck(copy: string): { clean: boolean; found: string[] } {
  const lowered = copy.toLowerCase()
  const found = PROHIBITED_PHRASES.filter((phrase) => lowered.includes(phrase))
  return { clean: found.length === 0, found }
}

/** Rule 3: the differences table is a list of differences, not a roadmap. */
export function describedAs(): 'list-of-differences' {
  return 'list-of-differences'
}
