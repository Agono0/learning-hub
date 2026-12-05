/** Recovering a broken layout (DSG-705). */
import { describe, expect, it } from 'vitest'
import {
  REPAIR_ACTIONS,
  SAFE_MODE_FLAG,
  repairOptions,
  repairSummary,
  safeModePlan,
  safeModeRequested,
} from '../src/designer/safe-mode'

describe('entry', () => {
  it('is reachable from the url flag', () => {
    expect(SAFE_MODE_FLAG).toBe('safe')
    expect(safeModeRequested('?safe=1')).toBe(true)
    expect(safeModeRequested('safe=true')).toBe(true)
    expect(safeModeRequested('?safe=0')).toBe(false)
    expect(safeModeRequested('?other=1')).toBe(false)
  })
})

describe('plan', () => {
  it('loads the default layout and theme, keeps the broken layout and needs no network', () => {
    expect(safeModePlan()).toEqual({
      layout: 'default',
      theme: 'default',
      keepsBrokenLayout: true,
      requiresNetwork: false,
    })
  })
})

describe('repairs', () => {
  it('lists what each repair removes and confirms only the delete', () => {
    const options = repairOptions({
      unsupportedWidgets: 2,
      nonDefaultConfigs: 3,
      layoutName: 'My dashboard',
    })
    expect(options.map((o) => o.action)).toEqual([...REPAIR_ACTIONS])
    expect(options[0].removes).toContain('2 widget')
    expect(options[2]).toMatchObject({ needsConfirmation: true })
    expect(options[0].needsConfirmation).toBe(false)
  })

  it('summarizes what changed after a repair', () => {
    expect(repairSummary('reset-widget-configs', '3 widgets reset')).toEqual({
      action: 'reset-widget-configs',
      changed: '3 widgets reset',
    })
  })
})
