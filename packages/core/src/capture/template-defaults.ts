/**
 * Database default values and when they apply (spec 17.04, TPL-003).
 *
 * A default applies at creation only. On an update it never fills a gap, because a person who
 * cleared a field meant to clear it (rule 1). A value the person set always wins over the default
 * (rule 2), and changing a default says how many future rows it affects, never how many existing
 * rows (rule 3).
 */

export interface PropertyDefault {
  property: string
  value: string
}

/** Apply defaults to a new row. Values already set by the person are left alone. */
export function applyDefaults(
  values: Record<string, string>,
  defaults: PropertyDefault[],
): { values: Record<string, string>; applied: string[] } {
  const next = { ...values }
  const applied: string[] = []
  for (const item of defaults) {
    const current = next[item.property]
    if (current === undefined || current.trim().length === 0) {
      next[item.property] = item.value
      applied.push(item.property)
    }
  }
  return { values: next, applied }
}

/** Defaults never touch an update: this is false for every input, and that is the rule. */
export function defaultsOnUpdate(): false {
  return false
}

/** What changing a default affects: future rows only, counted as a statement, not a query. */
export function defaultImpact(
  property: string,
  rowsPerWeek: number,
): {
  property: string
  affects: 'future-rows'
  futureRowsPerWeek: number
  existingRows: 0
} {
  return {
    property,
    affects: 'future-rows',
    futureRowsPerWeek: Math.max(0, Math.floor(rowsPerWeek)),
    existingRows: 0,
  }
}

/** A bulk apply to existing rows is a separate action with a preview and a count (rule 4). */
export function bulkApplyPlan(
  rows: { id: string; values: Record<string, string> }[],
  defaults: PropertyDefault[],
): { preview: { id: string; property: string; from: string; to: string }[]; count: number } {
  const preview: { id: string; property: string; from: string; to: string }[] = []
  for (const row of rows) {
    for (const item of defaults) {
      const current = row.values[item.property]
      if (current === undefined || current.trim().length === 0) {
        preview.push({ id: row.id, property: item.property, from: current ?? '', to: item.value })
      }
    }
  }
  return { preview, count: preview.length }
}

/**
 * A default pointing at an option that no longer exists is cleared with a warning (rule 5), so the
 * next created row does not fail on a value the database would refuse.
 */
export function orphanDefault(
  item: PropertyDefault,
  options: string[],
): { cleared: boolean; warning: string | null; value: string } {
  if (options.includes(item.value)) return { cleared: false, warning: null, value: item.value }
  return { cleared: true, warning: 'capture.template.orphanDefault', value: '' }
}
