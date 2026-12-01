/**
 * The capture settings home (spec 17.07, CST-001).
 *
 * Every row shows its current value and one line of what that means, so a person can read the
 * section without opening each row. A row that needs a permission shows its state and a link.
 * A change applies to the next capture and never to one in progress, and reset is scoped to the
 * section and lists what it will change before it does.
 */

export interface SettingRow {
  key: string
  value: string
  /** One line of consequence, in a message key plus its values. */
  consequence: string
  permission: { name: string; granted: boolean } | null
}

/** A row carries its value and its consequence together (rule 1). */
export function row(key: string, value: string, consequence: string): SettingRow {
  return { key, value, consequence, permission: null }
}

/** A row that depends on a permission shows the state and where to fix it (rule 2). */
export function withPermission(base: SettingRow, name: string, granted: boolean): SettingRow {
  return { ...base, permission: { name, granted } }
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

/** One click from the popup and reachable from app settings (rule 5). */
export function reachableFrom(): { popup: 1; appSettings: true } {
  return { popup: 1, appSettings: true }
}
