/**
 * The lists behind the database, view and property pickers (DSG-601).
 *
 * A picker offers only what the person can read, narrowed to the kind it asks for and, for a view
 * or a property, to the database already chosen. Names match in either language, with Arabic
 * normalized so a plain typed query finds an alef or a taa marbuta written another way. Recent
 * choices come first, a choice that has since gone shows as unavailable rather than as an empty
 * select, and a list longer than 200 rows is searched on the server with the same ordering. Nothing
 * here creates anything: a picker only reads.
 */
export type PickerKind = 'database' | 'view' | 'property'

export interface PickerOption {
  id: string
  kind: PickerKind
  /** The name in the language it was written in. */
  name: string
  /** The Arabic name, when the entity carries one. */
  nameAr?: string
  /** For a view or a property: the database it belongs to. */
  parentId?: string
  /** For a property: its value type, matched against the setting that asks. */
  type?: string
  /** A computed property is shown read only. */
  computed?: boolean
  /** False when the person may not read it; it never reaches the list. */
  readable?: boolean
}

export interface PickerScope {
  kind: PickerKind
  /** The chosen database, for a view or a property. */
  parentId?: string
  /** The property type a setting asks for, e.g. a date field asking for date properties. */
  propertyType?: string
}

/** Rows beyond this are searched on the server, with the same ordering (rule 7). */
export const PICKER_SERVER_THRESHOLD = 200
export const RECENT_LIMIT = 5

/** Alef forms and taa marbuta folded, diacritics dropped, so a typed query still matches. */
export function normalizeArabic(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0640/g, '')
    .toLowerCase()
    .trim()
}

function matches(option: PickerOption, query: string): boolean {
  if (query.length === 0) return true
  const needle = normalizeArabic(query)
  return (
    normalizeArabic(option.name).includes(needle) ||
    (option.nameAr !== undefined && normalizeArabic(option.nameAr).includes(needle))
  )
}

/** Rules 1 to 3: readable, the right kind, the right database, the right property type. */
export function pickerOptions(
  options: readonly PickerOption[],
  scope: PickerScope,
  query = '',
  recents: readonly string[] = [],
): PickerOption[] {
  const inScope = options.filter((option) => {
    if (option.readable === false) return false
    if (option.kind !== scope.kind) return false
    if (scope.parentId !== undefined && option.parentId !== scope.parentId) return false
    if (
      scope.kind === 'property' &&
      scope.propertyType !== undefined &&
      option.type !== scope.propertyType
    )
      return false
    return matches(option, query)
  })
  const rank = (option: PickerOption) => {
    const at = recents.indexOf(option.id)
    return at === -1 ? Number.MAX_SAFE_INTEGER : at
  }
  return inScope.sort((a, b) => {
    const byRecent = rank(a) - rank(b)
    if (byRecent !== 0) return byRecent
    return a.name.localeCompare(b.name)
  })
}

/** Rule 7: a list this long is searched on the server, with the same ordering. */
export function pickerNeedsServer(count: number): boolean {
  return count > PICKER_SERVER_THRESHOLD
}

/** Rule 4: recents per person, most recent first, kept short. */
export function addRecent(recents: readonly string[], id: string): string[] {
  return [id, ...recents.filter((other) => other !== id)].slice(0, RECENT_LIMIT)
}

export type SelectionState = 'none' | 'ok' | 'unavailable'

/** Rule 5: a choice that was deleted or became unreadable says so, and offers Rechoose. */
export function selectionState(
  options: readonly PickerOption[],
  selectedId: string | undefined,
): SelectionState {
  if (!selectedId) return 'none'
  const found = options.find((option) => option.id === selectedId)
  if (!found || found.readable === false) return 'unavailable'
  return 'ok'
}

/** The badge a row carries: its kind, and read only for a computed property (rule 3). */
export function optionBadge(option: PickerOption): string {
  if (option.kind === 'property') return option.computed ? 'property.computed' : 'property'
  return option.kind
}
