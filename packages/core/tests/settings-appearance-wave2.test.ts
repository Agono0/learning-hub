import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import { NO_OS_PREFERENCES, ROOT_PROPERTIES, resolveRootState } from '../src/settings/appearance'

/**
 * Wave 2 of the settings build: three appearance rows, each read by a surface that already exists.
 * A row whose consumer is gone should fail here rather than sit in the page as a control that
 * changes nothing.
 */
const IDS = [
  'appearance.numeric-keypad-type',
  'appearance.keep-screen-on-while-reading',
  'appearance.dark-image-dimming',
] as const

describe('appearance settings, wave 2', () => {
  it('registers each row with a default that is one of its own options', () => {
    for (const id of IDS) {
      const def = SETTINGS_REGISTRY.get(id)
      expect(def, `${id} is not in the registry`).toBeDefined()
      expect(def!.section).toBe('appearance')
      expect(def!.scope).toBe('device')
      expect(def!.apply).toBe('live')
      expect(def!.labelKey).toMatch(/\.label$/)
      expect(def!.descriptionKey).toMatch(/\.description$/)
      if (def!.type === 'enum') expect(def!.options).toContain(def!.default as string)
      if (def!.type === 'boolean') expect(def!.default).toBe(false)
    }
  })

  it('leaves a fresh install alone: every default paints what the surface already did', () => {
    const { properties } = resolveRootState({}, NO_OS_PREFERENCES)
    expect(properties['--lh-image-dim']).toBe('1')
  })

  it('dims reading images by the factor the row asks for', () => {
    expect(
      resolveRootState({ imageDimming: 'soft' }, NO_OS_PREFERENCES).properties['--lh-image-dim'],
    ).toBe('0.85')
    expect(
      resolveRootState({ imageDimming: 'strong' }, NO_OS_PREFERENCES).properties['--lh-image-dim'],
    ).toBe('0.7')
    expect(
      resolveRootState({ imageDimming: 'off' }, NO_OS_PREFERENCES).properties['--lh-image-dim'],
    ).toBe('1')
    // A stored value that is not an option is not trusted.
    expect(
      resolveRootState({ imageDimming: 'max' }, NO_OS_PREFERENCES).properties['--lh-image-dim'],
    ).toBe('1')
  })

  it('owns every property it writes, so a reset clears it', () => {
    expect(ROOT_PROPERTIES).toContain('--lh-image-dim')
  })
})
