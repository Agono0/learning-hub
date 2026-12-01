/**
 * Gradebook categories, weights and periods (spec LMS-008). Weights are stated, not assumed: a set
 * that does not sum to 100 carries a warning and still computes by dividing by the weight total.
 * Missing grades follow one stated rule, skip by default, and an excluded item never counts.
 */
export type MissingRule = 'skip' | 'zero'

export interface GradeCategory {
  id: string
  label: string
  weight: number
}

export interface GradeItem {
  id: string
  label: string
  categoryId: string | null
  points: number | null
  maximum: number
  excluded?: boolean
  periodId?: string | null
}

export interface GradePeriod {
  id: string
  label: string
  from: number
  to: number
}

export function weightsSum(categories: GradeCategory[]): number {
  return categories.reduce((sum, category) => sum + category.weight, 0)
}

/** A weight set that misses 100 says so, and names the rule the total still uses. */
export function weightsWarning(categories: GradeCategory[]): string | null {
  if (categories.length === 0) return null
  const total = weightsSum(categories)
  if (Math.abs(total - 100) < 1e-9) return null
  return `The weights add up to ${total}, not 100. The total is computed by dividing by ${total}, so the weights still decide the share of each category.`
}

export function normaliseWeights(categories: GradeCategory[]): { id: string; share: number }[] {
  const total = weightsSum(categories)
  if (total <= 0) return categories.map((category) => ({ id: category.id, share: 0 }))
  return categories.map((category) => ({ id: category.id, share: (category.weight / total) * 100 }))
}

export interface CategoryScore {
  categoryId: string | null
  label: string
  earned: number
  maximum: number
  percent: number | null
  counted: number
  skipped: number
}

/** One category's score. `skip` drops a missing grade from the denominator, `zero` keeps it. */
export function scoreCategory(
  items: GradeItem[],
  missing: MissingRule,
  categoryId: string | null,
): CategoryScore {
  const inCategory = items.filter((item) => (item.categoryId ?? null) === categoryId)
  let earned = 0
  let maximum = 0
  let counted = 0
  let skipped = 0
  for (const item of inCategory) {
    if (item.excluded) continue
    if (item.points === null) {
      if (missing === 'zero') {
        maximum += item.maximum
        counted += 1
      } else {
        skipped += 1
      }
      continue
    }
    earned += item.points
    maximum += item.maximum
    counted += 1
  }
  return {
    categoryId,
    label: categoryId ?? 'Uncategorised',
    earned,
    maximum,
    percent: maximum > 0 ? Math.round((earned / maximum) * 1000) / 10 : null,
    counted,
    skipped,
  }
}

export interface GradebookTotal {
  percent: number | null
  categories: CategoryScore[]
  uncategorised: CategoryScore | null
  warning: string | null
  missing: MissingRule
}

/**
 * The course total. Categories carry the weight; items outside every category form their own group
 * that is reported but does not enter the weighted total.
 */
export function courseTotal(
  items: GradeItem[],
  categories: GradeCategory[],
  missing: MissingRule = 'skip',
): GradebookTotal {
  const counted = items.filter((item) => !item.excluded)
  const scores = categories.map((category) => ({
    ...scoreCategory(counted, missing, category.id),
    label: category.label,
  }))
  const shares = normaliseWeights(categories)
  let weighted = 0
  let weightUsed = 0
  scores.forEach((score, index) => {
    if (score.percent === null) return
    weighted += (score.percent * (shares[index]?.share ?? 0)) / 100
    weightUsed += shares[index]?.share ?? 0
  })
  const uncategorised = counted.some((item) => item.categoryId === null)
    ? scoreCategory(counted, missing, null)
    : null
  return {
    percent: weightUsed > 0 ? Math.round((weighted / (weightUsed / 100)) * 10) / 10 : null,
    categories: scores,
    uncategorised,
    warning: weightsWarning(categories),
    missing,
  }
}

/** A period limits what counts: an item outside the window is left out of the total. */
export function itemsInPeriod(items: GradeItem[], period: GradePeriod | null): GradeItem[] {
  if (!period) return items
  return items.filter((item) => item.periodId === period.id)
}

export function periodsOverlap(periods: GradePeriod[]): boolean {
  const sorted = [...periods].sort((a, b) => a.from - b.from)
  for (let index = 1; index < sorted.length; index += 1) {
    if (sorted[index]!.from < sorted[index - 1]!.to) return true
  }
  return false
}
