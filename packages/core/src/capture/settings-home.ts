/**
 * The capture settings home (spec 17.07, CST-001).
 *
 * Every row shows its current value and one line of what that means, so a person can read the
 * section without opening each row. A row that needs a permission shows its state and a link.
 * A change applies to the next capture and never to one in progress, and reset is scoped to the
 * section and lists what it will change before it does.
 *
 * A row carries its label as a catalog key (`labelKey`), never as the key it is stored under: the
 * screen printed `destinations: 3 remembered, 1 pinned` for a whole section because the key stood in
 * for the label (CAP-30). `row()` derives the label key from the row key, so a new row gets a
 * catalog slot the moment it is added and the lane test fails when the sentence is missing.
 */

export interface SettingRow {
  key: string
  /** The catalog key this row's label resolves from. A raw key is never rendered as its label. */
  labelKey: string
  /**
   * A label that is not a catalog sentence: a name the row is about, such as a language written the
   * way its own readers write it. When set, it is rendered instead of `labelKey`.
   */
  labelText?: string
  value: string
  /** One line of consequence, in a message key plus its values. */
  consequence: string
  permission: { name: string; granted: boolean } | null
}

/** Where the section lives, for the row that the extension popup links to (rule 5). */
export const CAPTURE_SETTINGS_HREF = '/settings/capture'

/** The one place a row's label key is spelled: `capture.settings.row.<key>.label`. */
export function rowLabelKey(key: string): string {
  return `capture.settings.row.${key}.label`
}

/** A row carries its value, its consequence and its label key together (rule 1). */
export function row(
  key: string,
  value: string,
  consequence: string,
  labelKey: string = rowLabelKey(key),
  labelText?: string,
): SettingRow {
  return labelText === undefined
    ? { key, labelKey, value, consequence, permission: null }
    : { key, labelKey, value, consequence, permission: null, labelText }
}

/** A row that depends on a permission shows the state and where to fix it (rule 2). */
export function withPermission(base: SettingRow, name: string, granted: boolean): SettingRow {
  return { ...base, permission: { name, granted } }
}

/**
 * The line a row shows when its permission is missing, so the row reads "needs the microphone"
 * instead of doing nothing when it is pressed. Null while the permission is granted.
 */
export function permissionNote(entry: SettingRow): string | null {
  if (entry.permission === null || entry.permission.granted) return null
  return `capture.settings.needs.${entry.permission.name}`
}

/** A change is queued for the next capture, never applied to one in flight (rule 3). */
export function applyWhen(changeAt: number, captureStartedAt: number): 'next-capture' | 'blocked' {
  return changeAt <= captureStartedAt ? 'blocked' : 'next-capture'
}

/** Reset is scoped and lists what changes before it happens (rule 4). */
export function resetPlan(
  current: Record<string, string>,
  defaults: Record<string, string>,
): { changes: { key: string; from: string; to: string }[]; scopedTo: 'section' } {
  const changes = Object.keys(defaults)
    .filter((key) => current[key] !== defaults[key])
    .map((key) => ({ key, from: current[key] ?? '', to: defaults[key] }))
  return { changes, scopedTo: 'section' }
}

/**
 * One click from the popup and reachable from app settings (rule 5).
 *
 * `from` is where the reader came from, so the row that the popup links to can say so and the
 * extension's own screen can offer the same section. `popupClicks` is one: the popup opens the
 * section itself, not a page that links to it.
 */
export function reachableFrom(from: 'popup' | 'app-settings'): {
  from: 'popup' | 'app-settings'
  popupClicks: 1
  appSettings: true
  href: string
} {
  return { from, popupClicks: 1, appSettings: true, href: CAPTURE_SETTINGS_HREF }
}
