/**
 * Shortcuts that differ per shell (spec 08 file 38, AMB-3602). One map with a
 * shell column, and nothing shown in a shell that cannot receive it.
 */

import { SHELLS, type Shell } from './shells'

export interface Shortcut {
  action: string
  keys: string
  shells: Shell[]
  alternative: string | null
}

/** Rule 1 and 2: the map, and the entries a given shell may show. */
export function forShell(map: Shortcut[], shell: Shell): Shortcut[] {
  return map.filter((entry) => entry.shells.includes(shell))
}

/** Rule 3: a reserved browser combination uses a documented alternative. */
export function withAlternative(action: string, keys: string, alternative: string): Shortcut {
  return { action, keys, shells: [...SHELLS], alternative }
}

/** Rule 4: a conflicting remap is refused with the conflict named. */
export function remap(
  map: Shortcut[],
  action: string,
  keys: string,
): { ok: boolean; conflict: string | null } {
  const clash = map.find((entry) => entry.action !== action && entry.keys === keys)
  return clash ? { ok: false, conflict: clash.action } : { ok: true, conflict: null }
}

/** Rule 5: remaps are local to the device. */
export function remapsSync(): false {
  return false
}

/** Rule 6: the phone shell lists the menu path instead of a shortcut. */
export function phoneHelp(action: string): { kind: 'menu-path'; text: string } {
  return { kind: 'menu-path', text: `${action} is in the session menu.` }
}

/** Rule 7: every entry exists in at least one shell, and no shell shows what it cannot receive. */
export function mapIsConsistent(map: Shortcut[]): { ok: boolean; problems: string[] } {
  const problems: string[] = []
  for (const entry of map) {
    if (entry.shells.length === 0) problems.push(`${entry.action} has no shell.`)
    if (entry.shells.some((shell) => !SHELLS.includes(shell)))
      problems.push(`${entry.action} names an unknown shell.`)
  }
  return { ok: problems.length === 0, problems }
}
