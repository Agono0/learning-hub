/**
 * A quantity inside a message follows the stored numerals preference.
 *
 * `settings.appearance.arabicFace.previewLabel` said "Preview at 150% text size" and its Arabic
 * twin said "معاينة بحجم نص ١٥٠٪": a Latin 150 in English and a hardcoded Arabic-Indic ١٥٠ in
 * Arabic, so neither locale could follow the preference and an Arabic screen with the preference
 * set to Latin digits still read ١٥٠. The same shape in `settings.reminders.kind.curriculum_nudge`
 * ("2+ days dormant" / "خامل منذ يومين أو أكثر").
 *
 * Both are now ICU number arguments, so the digits come from the preference the caller passes
 * rather than from the string.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { en } from '../src/i18n/catalogs/lanes/l3-designer-settings'
import { ar } from '../src/i18n/catalogs/lanes/l3-designer-settings.ar'

const CATALOGS = { en, ar }
const PREVIEW = 'settings.appearance.arabicFace.previewLabel'
const NUDGE = 'settings.reminders.kind.curriculum_nudge'

describe('a quantity in a message follows the numerals preference', () => {
  it('writes the preview size in Arabic-Indic digits when that is the preference', () => {
    const { t } = createTranslator('en', CATALOGS, { numerals: 'arab' })
    const text = t(PREVIEW, { percent: 150 })
    expect(text).toContain('١٥٠')
    expect(text).not.toContain('150')
  })

  it('writes the preview size in Latin digits when that is the preference', () => {
    const { t } = createTranslator('en', CATALOGS, { numerals: 'latn' })
    expect(t(PREVIEW, { percent: 150 })).toContain('150')
  })

  it('writes the Arabic message in Latin digits when the reader asked for them', () => {
    const { t } = createTranslator('ar', CATALOGS, { numerals: 'latn' })
    const text = t(PREVIEW, { percent: 150 })
    expect(text).toContain('150')
    expect(text).not.toContain('١٥٠')
    expect(text).toContain('معاينة')
  })

  it('writes the Arabic message in Arabic-Indic digits when that is the preference', () => {
    const { t } = createTranslator('ar', CATALOGS, { numerals: 'arab' })
    expect(t(NUDGE, { days: 2 })).toContain('٢')
  })

  it('keeps the dormant-days sentence readable in both locales', () => {
    expect(createTranslator('en', CATALOGS).t(NUDGE, { days: 2 })).toBe(
      'Curriculum nudge (2+ days dormant)',
    )
    expect(createTranslator('ar', CATALOGS).t(NUDGE, { days: 2 })).toContain('أيام أو أكثر')
  })
})
