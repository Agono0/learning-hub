/**
 * Accent colour choice (THM-003) - the parts a person meets.
 *
 * The maths lives in core and is tested there. What is tested here is that the
 * setting exists in the registry in both languages, that the picker offers only
 * presets that pass, and that a stored accent reaches the page through exactly
 * one custom property.
 */
import { describe, expect, it } from 'vitest'
import { ACCENT_PRESETS, ACCENT_PROPERTY, accentPropertyValue, checkAccent } from '@learning-hub/core/settings/accent-choice'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { createTranslator } from '@learning-hub/core/i18n'

const setting = SETTINGS_REGISTRY.get('appearance.accent')

describe('the setting', () => {
  it('is declared once, in the appearance section, and follows the person', () => {
    expect(setting).toBeDefined()
    expect(setting?.section).toBe('appearance')
    expect(setting?.default).toBe('indigo')
    expect(setting?.scope).toBe('account')
  })

  it('is named in English and in Arabic', () => {
    for (const locale of ['en', 'ar']) {
      const { t } = createTranslator(locale)
      expect(t(setting!.labelKey), locale).not.toBe(setting!.labelKey)
      expect(t(setting!.descriptionKey), locale).not.toBe(setting!.descriptionKey)
      for (const preset of ACCENT_PRESETS) {
        expect(t(preset.labelKey), `${locale} ${preset.id}`).not.toBe(preset.labelKey)
      }
    }
  })
})

describe('what the picker offers', () => {
  it('only presets that clear the floor on both themes', () => {
    expect(ACCENT_PRESETS.length).toBeGreaterThan(0)
    for (const preset of ACCENT_PRESETS) {
      expect(checkAccent(preset.value).passes, preset.id).toBe(true)
    }
  })
})

describe('what reaches the page', () => {
  it('one property, and only for a value that passes', () => {
    expect(ACCENT_PROPERTY).toBe('--color-hub-accent')
    expect(accentPropertyValue('indigo')).toBe('#4f46e5')
    expect(accentPropertyValue('#eeeeee')).toBeNull()
  })
})
