import {
  canonicalOperator,
  validateClause,
  validateView,
  type DatabaseProperty,
  type DatabaseState,
  type DatabaseView,
  type Filter,
  type FilterCondition,
  type FilterGroup,
  type FilterOperator,
  type PropertyType,
  type ViewConfig,
} from '@learning-hub/core/databases/index'
/** Calendar date-property and mode share the same validated explicit-save draft as filters. */
export interface ViewDraft {
  version: 1
  base: ViewConfig
  config: ViewConfig
  savedAt: number
}
export function viewDraftKey(workspaceId: string, databaseId: string, viewId: string): string {
  return `database-view-draft:${workspaceId}:${databaseId}:${viewId}`
}
export function sameConfig(a: ViewConfig, b: ViewConfig): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
export function readViewDraft(
  raw: string | null,
  state: DatabaseState,
  view: DatabaseView,
): ViewDraft | null {
  try {
    if (!raw || raw.length > 500000) return null
    const parsed = JSON.parse(raw) as ViewDraft
    if (parsed.version !== 1 || !Number.isSafeInteger(parsed.savedAt) || parsed.savedAt < 0)
      return null
    validateView(state, { ...view, config: parsed.base })
    validateView(state, { ...view, config: parsed.config })
    return {
      version: 1,
      base: structuredClone(parsed.base),
      config: structuredClone(parsed.config),
      savedAt: parsed.savedAt,
    }
  } catch {
    return null
  }
}
export function draftConflict(draft: ViewDraft, saved: ViewConfig): boolean {
  return !sameConfig(draft.base, saved)
}
export function filterCount(filter: Filter): number {
  return 'op' in filter ? filter.items.reduce((sum, item) => sum + filterCount(item), 0) : 1
}
export function replaceFilter(
  root: FilterGroup,
  path: readonly number[],
  replacement: Filter | null,
): FilterGroup {
  if (!path.length)
    return replacement && 'op' in replacement
      ? structuredClone(replacement)
      : { op: root.op, items: [] }
  const [index, ...rest] = path
  return {
    ...root,
    items: root.items
      .flatMap((item, i) => {
        if (i !== index) return [item]
        if (rest.length) return 'op' in item ? [replaceFilter(item, rest, replacement)] : [item]
        return replacement ? [structuredClone(replacement)] : []
      })
      .filter((item) => !('op' in item) || item.items.length > 0),
  }
}
export function newCondition(state: DatabaseState): FilterCondition | null {
  const property = state.properties.find((p) => p.deletedAt === null)
  return property ? { propertyId: property.id, operator: 'not_empty' } : null
}

/**
 * What choosing a filter operator should do (DBS-415 rules 4 and 5).
 *
 * The operator is always canonicalized first, because the select can carry a legacy short id and
 * the registry throws on one it does not know. Then the clause is validated: when the operand the
 * new operator needs is already there and valid, the clause commits; when it is not, the operator
 * comes back as pending and the caller keeps it in local state so its operand editor can render.
 * Returning null instead of committing an incomplete clause is the point: a config with an empty
 * required operand is refused by `validateView`, which is why the select used to snap back to the
 * previous operator and the operand field never appeared.
 */
export function chooseOperatorDraft(
  property: DatabaseProperty,
  clause: FilterCondition,
  picked: FilterOperator,
  resultType?: PropertyType,
): { operator: FilterOperator; commit: FilterCondition | null } {
  const operator = canonicalOperator(property.type, picked)
  try {
    return { operator, commit: validateClause(property, { ...clause, operator }, resultType) }
  } catch {
    return { operator, commit: null }
  }
}
export function moveId(ids: readonly string[], id: string, direction: -1 | 1): string[] {
  const next = [...ids],
    index = next.indexOf(id),
    target = index + direction
  if (index >= 0 && target >= 0 && target < next.length)
    [next[index], next[target]] = [next[target], next[index]]
  return next
}
