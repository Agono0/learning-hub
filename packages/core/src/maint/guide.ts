/**
 * The one page a contributor reads first (MNT-005).
 *
 * Accessibility rules are cheap to follow and expensive to discover. One page holds them, with an
 * example per rule and a link to the tools, and it is re-read once a year so it does not drift.
 *
 * What it does not do: it does not render the page. It says whether the page is complete and current.
 */

/** The sections the page has (rules 1 to 4). */
export const GUIDE_SECTIONS = ['rules', 'examples', 'tools', 'links'] as const

/** A guide page. */
export interface Guide {
  sections: Partial<Record<(typeof GUIDE_SECTIONS)[number], string>>
  lastReviewedAt: number
}

/** Sections the page is missing. */
export function missingSections(guide: Guide): string[] {
  return GUIDE_SECTIONS.filter((section) => {
    const text = guide.sections[section]
    return text === undefined || text.trim() === ''
  })
}

/** True when the page is a year old or older (rule 5). */
export function needsYearlyReview(guide: Guide, now: number): boolean {
  const YEAR = 365 * 24 * 60 * 60 * 1000
  return now - guide.lastReviewedAt >= YEAR
}

/** True when every rule has an example beside it (rule 2). */
export function everyRuleHasExample(guide: Guide): boolean {
  const rules = (guide.sections.rules ?? '').split('\n').filter((line) => line.trim() !== '').length
  const examples = (guide.sections.examples ?? '')
    .split('\n')
    .filter((line) => line.trim() !== '').length
  return rules > 0 && examples >= rules
}
