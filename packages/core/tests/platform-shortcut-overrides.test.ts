import { describe, expect, it } from 'vitest'
import {
  SHORTCUT_OVERRIDES_STORAGE_KEY,
  clearOverride,
  isEmptyReset,
  overridesLiveInSettingsColumn,
  parseShortcutOverrides,
  serverOverrides,
  storeAdjudicatesConflicts,
} from '../src/platform-shortcut-overrides'

describe('shortcut overrides (PLAT-973)', () => {
  it('lives under its own key, not a settings column (rule 1)', () => {
    expect(SHORTCUT_OVERRIDES_STORAGE_KEY).toBe('lh:shortcut-overrides')
    expect(overridesLiveInSettingsColumn()).toBe(false)
  })

  it('validates every read and resets to defaults on corruption (rules 2-3, acceptance 2)', () => {
    expect(parseShortcutOverrides(null)).toEqual({})
    expect(parseShortcutOverrides('')).toEqual({})
    expect(parseShortcutOverrides('{oops')).toEqual({})
    expect(parseShortcutOverrides('{"task.new": 42}')).toEqual({})
    expect(parseShortcutOverrides('[1, 2]')).toEqual({})
    expect(serverOverrides()).toEqual({})
  })

  it('clears one override back to its default and leaves the rest (rule 5)', () => {
    const overrides = { 'task.new': 'mod+k', 'task.done': 'mod+d' }
    expect(clearOverride(overrides, 'task.new')).toEqual({ 'task.done': 'mod+d' })
    expect(isEmptyReset({})).toBe(true)
    expect(isEmptyReset(overrides)).toBe(false)
  })

  it('persists without adjudicating conflicts (rule 4, acceptance 3)', () => {
    expect(storeAdjudicatesConflicts()).toBe(false)
  })
})
