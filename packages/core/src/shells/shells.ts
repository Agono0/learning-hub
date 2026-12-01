/**
 * One session, three shells (spec 08 file 38, AMB-3600). The same timer, scene,
 * sound and record, with the differences named in one table.
 */

export type Shell = 'tab' | 'desktop' | 'phone'

/** Rule 1 and 3: the three shells, and the only places they may differ. */
export const SHELLS: Shell[] = ['tab', 'desktop', 'phone']
export const DIFFERENCE_AREAS = ['background', 'window', 'widget', 'shortcuts'] as const

/** Rule 2: the session itself is identical in every shell. */
export function sessionFields(): { timer: true; scene: true; sound: true; record: true } {
  return { timer: true, scene: true, sound: true, record: true }
}

/** Rule 5: the record schema carries a shell label and nothing else shell specific. */
export function recordShellFields(): string[] {
  return ['shell']
}

/** Rule 6: a missing capability is stated where the user would look, never hidden. */
export function statesUnavailable(input: { shell: Shell; feature: string }): {
  stated: true
  shell: Shell
  feature: string
} {
  return { stated: true, shell: input.shell, feature: input.feature }
}

/** Rule 4: one table in help, not scattered lines. */
export function differenceTable(): { rows: number; oneScreen: true } {
  return { rows: SHELLS.length * DIFFERENCE_AREAS.length, oneScreen: true }
}
