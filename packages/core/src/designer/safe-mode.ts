/**
 * Recovering a broken layout (DSG-705).
 *
 * Safe mode loads the shipped default layout and theme whatever is stored, keeps the broken layout
 * instead of deleting it, and offers repairs that say what they will remove before anything happens.
 * It is reachable from a URL flag, from the error banner and from settings, and it works offline.
 */

export const SAFE_MODE_FLAG = 'safe'
export const SAFE_MODE_ENTRY_POINTS = ['url-flag', 'error-banner', 'settings'] as const
export type SafeModeEntry = (typeof SAFE_MODE_ENTRY_POINTS)[number]

/** Safe mode is reachable from `?safe=1` without a working layout (rule 1). */
export function safeModeRequested(search: string): boolean {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`)
  const value = params.get(SAFE_MODE_FLAG)
  return value === '1' || value === 'true'
}

export interface SafeModePlan {
  /** Always the shipped default layout and default theme (rule 2). */
  layout: 'default'
  theme: 'default'
  /** The broken layout is kept for repair (rule 3). */
  keepsBrokenLayout: true
  /** Safe mode never needs more than the local session, so it works offline (rule 7). */
  requiresNetwork: false
}

export function safeModePlan(): SafeModePlan {
  return { layout: 'default', theme: 'default', keepsBrokenLayout: true, requiresNetwork: false }
}

export const REPAIR_ACTIONS = [
  'remove-unsupported-widgets',
  'reset-widget-configs',
  'delete-layout',
] as const
export type RepairAction = (typeof REPAIR_ACTIONS)[number]

export interface RepairOption {
  action: RepairAction
  /** What the action removes, listed before applying (rule 5). */
  removes: string
  /** Deleting the layout is the only destructive action and needs confirmation (acceptance 2). */
  needsConfirmation: boolean
}

export function repairOptions(input: {
  unsupportedWidgets: number
  nonDefaultConfigs: number
  layoutName: string
}): RepairOption[] {
  return [
    {
      action: 'remove-unsupported-widgets',
      removes: `${input.unsupportedWidgets} widget(s) this version cannot render`,
      needsConfirmation: false,
    },
    {
      action: 'reset-widget-configs',
      removes: `settings for ${input.nonDefaultConfigs} widget(s), back to defaults`,
      needsConfirmation: false,
    },
    {
      action: 'delete-layout',
      removes: `the layout "${input.layoutName}" and its placements`,
      needsConfirmation: true,
    },
  ]
}

export interface RepairSummary {
  action: RepairAction
  changed: string
}

/** After a repair the user lands back on the layout with a short summary (rule 6). */
export function repairSummary(action: RepairAction, changed: string): RepairSummary {
  return { action, changed }
}
