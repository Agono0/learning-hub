import {
  validateView,
  type DatabaseState,
  type DatabaseView,
  type ViewConfig,
  type Filter,
  type FilterGroup,
  type FilterCondition,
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
export function moveId(ids: readonly string[], id: string, direction: -1 | 1): string[] {
  const next = [...ids],
    index = next.indexOf(id),
    target = index + direction
  if (index >= 0 && target >= 0 && target < next.length)
    [next[index], next[target]] = [next[target], next[index]]
  return next
}
