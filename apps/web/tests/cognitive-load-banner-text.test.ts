/** The review banner words: Arabic comes from the catalog, English from the route. */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { bannerText } from '../src/components/CognitiveLoadBannerCheck'

const overload = (intervention: string, text?: string) => ({
  evaluation: { flowZone: 'overload', intervention, interventionSuggestion: text },
})

describe('bannerText', () => {
  const en = createTranslator('en')
  const ar = createTranslator('ar')
  it('shows nothing outside overload', () => {
    expect(bannerText({ evaluation: { flowZone: 'flow' } }, en.t, en.has, 'en')).toBeNull()
    expect(bannerText({}, en.t, en.has, 'en')).toBeNull()
  })
  it('shows the route text in English', () => {
    expect(bannerText(overload('scaffold_hint', 'Route words'), en.t, en.has, 'en')).toBe(
      'Route words',
    )
  })
  it('shows the Arabic catalog text for each known intervention', () => {
    for (const k of ['worked_example', 'format_stepdown', 'scaffold_hint']) {
      const out = bannerText(overload(k, 'English words'), ar.t, ar.has, 'ar')!
      expect(out).toMatch(/[\u0600-\u06FF]/)
      expect(out).not.toBe('English words')
    }
  })
  it('falls back to the route text for an intervention the catalog does not know', () => {
    expect(bannerText(overload('new_one', 'Route words'), ar.t, ar.has, 'ar')).toBe('Route words')
  })
})
