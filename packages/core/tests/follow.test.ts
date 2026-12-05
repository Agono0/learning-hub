import { describe, expect, it } from 'vitest'
import {
  FOLLOWABLE_SETTINGS,
  resolveFollow,
  systemChangeNotice,
  systemSourceFor,
} from '../src/discover/follow'

describe('follow the system value', () => {
  it('follows the system by default', () => {
    const state = resolveFollow(
      'appearance.reduced-motion',
      undefined,
      {
        'prefers-reduced-motion': true,
      },
      false,
    )
    expect(state.following).toBe(true)
    expect(state.effective).toBe(true)
    expect(state.labelKey).toBe('a11y.follow.on')
  })

  it('falls back to the declared default when the system says nothing', () => {
    expect(resolveFollow('appearance.reduced-motion', undefined, {}, true).effective).toBe(true)
  })

  it('uses the override and labels it', () => {
    const state = resolveFollow(
      'appearance.reduced-motion',
      false,
      {
        'prefers-reduced-motion': true,
      },
      true,
    )
    expect(state.following).toBe(false)
    expect(state.effective).toBe(false)
    expect(state.labelKey).toBe('a11y.follow.off')
  })

  it('only offers following for settings that have a system counterpart', () => {
    expect(systemSourceFor('appearance.reduced-motion')).toBe('prefers-reduced-motion')
    expect(systemSourceFor('appearance.increased-contrast')).toBe('prefers-contrast')
    expect(systemSourceFor('language.locale')).toBeUndefined()
    expect(Object.keys(FOLLOWABLE_SETTINGS)).toHaveLength(2)
  })

  it('notices a system change only while the setting follows it', () => {
    expect(systemChangeNotice('appearance.reduced-motion', undefined, false, true)).toBe(
      'a11y.follow.systemChanged',
    )
    expect(systemChangeNotice('appearance.reduced-motion', true, false, true)).toBeUndefined()
    expect(systemChangeNotice('appearance.reduced-motion', undefined, true, true)).toBeUndefined()
    expect(systemChangeNotice('language.locale', undefined, true, false)).toBeUndefined()
  })
})
