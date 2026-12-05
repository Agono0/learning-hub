/**
 * Bookmarked views logic (spec 05.46 KNW-593): a view is a saved position
 * and zoom with a name (rule 1), at most 20 per board (rule 2), numbered
 * with shortcuts 1 to 9 (rule 3), names up to 40 characters (rule 7).
 * The storage and sharing live in the db repo and the route; this module
 * owns the rules the UI and the repo both check.
 */

export const VIEW_CAP = 20
export const VIEW_NAME_MAX = 40
/** Views are numbered; shortcuts exist for the first nine (rule 3). */
export const VIEW_SHORTCUT_COUNT = 9

export interface CanvasViewInput {
  name: string
  x: number
  y: number
  zoom: number
}

export type ViewProblem = 'bad-name' | 'name-taken' | 'cap'

export function validateViewName(
  name: string,
  existing: readonly string[],
): { ok: true; name: string } | { ok: false; problem: ViewProblem } {
  const trimmed = name.trim()
  if (trimmed.length < 1 || trimmed.length > VIEW_NAME_MAX)
    return { ok: false, problem: 'bad-name' }
  if (existing.some((n) => n.toLocaleLowerCase() === trimmed.toLocaleLowerCase()))
    return { ok: false, problem: 'name-taken' }
  return { ok: true, name: trimmed }
}

/** The 21st view is refused (acceptance). */
export function canAddView(count: number): boolean {
  return count < VIEW_CAP
}

/** The shortcut digit for a view's position, or null past nine (rule 3). */
export function viewShortcut(index: number): number | null {
  return index >= 0 && index < VIEW_SHORTCUT_COUNT ? index + 1 : null
}
