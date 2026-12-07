/**
 * #5906: the two a11y behaviours that had no live home - a captions default and screen-reader
 * hints - now live in the settings registry, and the one choice that cannot act says why.
 */
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY, loadSetting } from '../src/settings/registry'
import {
  NO_OS_PREFERENCES,
  resolveCaptions,
  resolveRootState,
  resolveSrHints,
} from '../src/settings/appearance'

describe('captions and screen-reader hints', () => {
  it('declares both with the spec defaults and scopes', () => {
    expect(SETTINGS_REGISTRY.get('appearance.captions')).toMatchObject({
      type: 'enum',
      default: 'system',
      scope: 'account',
    })
    expect(SETTINGS_REGISTRY.get('appearance.sr-hints')).toMatchObject({
      type: 'boolean',
      default: true,
      scope: 'device',
    })
  })

  it('survives a reload: the stored value is what the registry reads back', () => {
    const def = SETTINGS_REGISTRY.get('appearance.captions')!
    expect(loadSetting(def, 'off')).toEqual({ value: 'off', fellBack: false })
    expect(loadSetting(def, undefined)).toEqual({ value: 'system', fellBack: true })
    expect(loadSetting(def, 'nonsense')).toEqual({ value: 'system', fellBack: true })
  })

  it('disables exactly the choice that cannot act, and names the reason', () => {
    expect(SETTINGS_REGISTRY.get('appearance.captions')!.optionReasons).toEqual({
      system: 'settings.appearance.captions.systemUnavailable',
    })
    expect(SETTINGS_REGISTRY.get('appearance.sr-hints')!.optionReasons).toBeUndefined()
  })

  it('resolves on, off and system without inventing a caption signal', () => {
    expect(resolveCaptions('on')).toBe(true)
    expect(resolveCaptions('off')).toBe(false)
    expect(resolveCaptions('system')).toBe(false)
    expect(resolveSrHints(undefined)).toBe(true)
    expect(resolveSrHints(false)).toBe(false)
  })

  it('carries both on the root state, so a consumer reads a value and not a promise', () => {
    const state = resolveRootState({ captions: 'on', srHints: false }, NO_OS_PREFERENCES)
    expect(state.attributes['data-lh-captions']).toBe('on')
    expect(state.attributes['data-lh-sr-hints']).toBe('off')
    const defaults = resolveRootState({}, NO_OS_PREFERENCES)
    expect(defaults.attributes['data-lh-captions']).toBe('off')
    expect(defaults.attributes['data-lh-sr-hints']).toBe('on')
  })
})
