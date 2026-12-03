/**
 * The owner compliance checklist (CPL-001 to CPL-003, spec 15.32).
 *
 * One screen that reads the real controls at read time. It is a map of where the
 * controls live, never a parallel control panel, and it keeps no score.
 *
 * The rules this module holds:
 *
 * - The items are a stated closed list, and each state is computed from the control
 *   itself on every read (CPL-001 rules 1 and 2), so the screen cannot disagree
 *   with the settings it describes.
 * - Each item links the screen that owns it, and nothing is switched from the
 *   checklist (rule 3).
 * - The screen says what it is and is not in one line (rule 4), and a control that
 *   errors while being read shows unknown with the reason, never a guessed green
 *   (rule 5).
 * - An off item carries the cost and the action in the same breath (CPL-002 rules 1
 *   and 2), a partial item names its gap (rule 3), and an item the plan does not
 *   include shows unavailable with the plan named (rule 4).
 * - No score and no percentage (rule 5), and the export is a dated point-in-time
 *   summary that says it is not an attestation (CPL-003).
 */

export const CHECKLIST_ITEMS = [
  'agreement',
  'region_pin',
  'retention',
  'two_factor',
  'ip_allow_list',
  'audit_log',
  'export_path',
] as const
export type ChecklistItem = (typeof CHECKLIST_ITEMS)[number]

export const CHECKLIST_STATEMENT =
  'This is a summary of the controls this workspace has, not a legal determination of compliance.'

export const CHECKLIST_NO_SCORE_NOTE =
  'There is no score and no percentage here. Each item state is the whole message.'

export const ITEM_COPY: Record<ChecklistItem, { title: string; screen: string; cost: string }> = {
  agreement: {
    title: 'Data processing agreement',
    screen: '/settings/legal',
    cost: 'Without an accepted agreement version there is no record of the terms your workspace agreed to.',
  },
  region_pin: {
    title: 'Data region',
    screen: '/settings/data-region',
    cost: 'Without a region pin, data can be processed outside the region you told your own customers about.',
  },
  retention: {
    title: 'Retention rules',
    screen: '/settings/retention',
    cost: 'Without retention rules, old data stays forever and every deletion request becomes manual work.',
  },
  two_factor: {
    title: 'Two-factor requirement',
    screen: '/settings/security',
    cost: 'Without two-factor, one stolen password is enough to read everything in this workspace.',
  },
  ip_allow_list: {
    title: 'IP allow-list',
    screen: '/settings/security/ip',
    cost: 'Without an allow-list, a password alone gets in from anywhere in the world.',
  },
  audit_log: {
    title: 'Audit log',
    screen: '/settings/audit',
    cost: 'Without an audit log you cannot answer who changed what, which is the first question after any incident.',
  },
  export_path: {
    title: 'Export path',
    screen: '/settings/export',
    cost: 'Without an export path, leaving with your data depends on someone else doing it for you.',
  },
}

export type ItemState = 'on' | 'off' | 'partial' | 'unknown' | 'unavailable'

export interface ControlReading {
  item: ChecklistItem
  state: ItemState
  /** CPL-001 rule 5 and CPL-002 rule 3: the reason for unknown, or the named gap for partial. */
  detail?: string
  /** CPL-002 rule 4: the plan that would include this item. */
  planName?: string
}


/**
 * The state of a control that can be stored and separately enforced.
 *
 * `on` needs both: a policy the workspace wrote, and an enforcement path that reads it. A policy
 * that is stored and enforced by nothing is `partial`, with the gap named by the caller. This is a
 * function rather than a literal so the answer follows the measurement
 * (`enforcement-wiring.generated.ts`) instead of someone's memory of what is wired.
 */
export function controlState(input: { policyPresent: boolean; enforced: boolean }): ItemState {
  if (!input.policyPresent) return 'off'
  return input.enforced ? 'on' : 'partial'
}

export interface ChecklistRow {
  item: ChecklistItem
  title: string
  state: ItemState
  cost: string
  action: string
  detail: string
}

/** CPL-001 and CPL-002: the screen, computed from the readings, with no stored state and no score. */
export function checklist(readings: readonly ControlReading[]): {
  rows: ChecklistRow[]
  statement: string
  noScoreNote: string
  score: null
} {
  const rows = CHECKLIST_ITEMS.map((item) => {
    const reading = readings.find((r) => r.item === item)
    const copy = ITEM_COPY[item]
    const state: ItemState = reading ? reading.state : 'unknown'
    const detail = reading?.detail
      ? reading.detail
      : state === 'unavailable'
        ? `Not included in this plan (${reading?.planName ?? 'a higher plan'}).`
        : ''
    return {
      item,
      title: copy.title,
      state,
      cost: copy.cost,
      action: `open ${copy.screen}`,
      detail,
    }
  })
  return { rows, statement: CHECKLIST_STATEMENT, noScoreNote: CHECKLIST_NO_SCORE_NOTE, score: null }
}

/** CPL-003: the dated snapshot, which says what it is not. */
export function checklistSnapshot(input: {
  workspaceName: string
  at: string
  rows: readonly ChecklistRow[]
  versions: Partial<Record<ChecklistItem, string>>
}): { filename: string; body: string; attestation: false; dated: string } {
  const lines = [
    `Compliance controls snapshot: ${input.workspaceName}`,
    `Taken ${input.at}`,
    '',
    ...input.rows.map((row) => {
      const version = input.versions[row.item]
      const suffix = version ? ` (version ${version})` : ''
      return `${row.title}: ${row.state}${suffix}`
    }),
    '',
    'This document is a point-in-time summary of the controls in this workspace. It is not an attestation, an audit opinion or a certification.',
  ]
  return {
    filename: `compliance-snapshot-${input.at.slice(0, 10)}.txt`,
    body: lines.join('\n'),
    attestation: false,
    dated: input.at,
  }
}
