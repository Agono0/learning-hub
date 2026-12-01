import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import {
  QUICK_ACCESS_DEFAULT_IDS,
  QUICK_ACCESS_LIMIT,
  buildQuickAccess,
  nextQuickIndex,
  stateKeyFor,
} from '../src/discover/quick'

describe('quick access panel', () => {
  it('shows five controls from the defaults', () => {
    const panel = buildQuickAccess(SETTINGS_REGISTRY, {})
    expect(panel).toHaveLength(QUICK_ACCESS_LIMIT)
    expect(panel.map((t) => t.id)).toEqual([...QUICK_ACCESS_DEFAULT_IDS])
  })

  it('skips an id the registry does not declare instead of drawing a dead row', () => {
    const panel = buildQuickAccess(SETTINGS_REGISTRY, {}, ['a11y.missing', 'appearance.font-scale'])
    expect(panel.map((t) => t.id)).toEqual(['appearance.font-scale'])
  })

  it('never grows past five, even with a longer custom list', () => {
    const custom = [
      'appearance.font-scale',
      'appearance.increased-contrast',
      'appearance.reduced-motion',
      'audio.autoplay-cards',
      'language.numerals',
      'appearance.editor-width',
    ]
    expect(buildQuickAccess(SETTINGS_REGISTRY, {}, custom)).toHaveLength(QUICK_ACCESS_LIMIT)
  })

  it('states each control in words', () => {
    const booleanDef = SETTINGS_REGISTRY.get('shortcuts.enabled')
    expect(booleanDef).toBeDefined()
    if (!booleanDef) return
    expect(stateKeyFor(booleanDef, true)).toBe('a11y.state.on')
    expect(stateKeyFor(booleanDef, false)).toBe('a11y.state.off')
    const enumDef = SETTINGS_REGISTRY.get('appearance.reduced-motion')
    expect(enumDef).toBeDefined()
    if (!enumDef) return
    expect(stateKeyFor(enumDef, 'on')).toBe('a11y.state.choice')
  })

  it('wraps the keyboard order', () => {
    expect(nextQuickIndex(4, 5, 1)).toBe(0)
    expect(nextQuickIndex(0, 5, -1)).toBe(4)
    expect(nextQuickIndex(0, 0, 1)).toBe(-1)
  })
})
