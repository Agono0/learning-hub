/**
 * The six onboarding-tip settings (section 6 slice G, SET-4): each is a valid device-scope registry
 * row with the default the spec names, none collides with an id already in the registry, and the
 * catalog text every key resolves to exists in both locales.
 */
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY, defineRegistry, loadSetting } from '../src/settings/registry'
import {
  DEFAULT_TIP_PREFS,
  SKIP_WORDINGS,
  TIP_PREF_DEFS,
  TIP_WORDINGS,
  effectiveTipMotion,
  resetDescriptionKey,
  shouldSpeakTip,
  showReplayControl,
  skipLabelKey,
  spokenTip,
  tipBodyKey,
  tipPrefDefaults,
  tipTitleKey,
} from '../src/tips/prefs'
import { en as tipsEn } from '../src/i18n/catalogs/lanes/onboarding-tips-S6-G'
import { ar as tipsAr } from '../src/i18n/catalogs/lanes/onboarding-tips-S6-G.ar'

describe('the definitions', () => {
  it('are accepted by the registry and stay on this device', () => {
    const registry = defineRegistry(TIP_PREF_DEFS)
    expect(registry.size).toBe(6)
    for (const def of registry.values()) {
      expect(def.scope).toBe('device')
      expect(def.apply).toBe('live')
    }
  })

  it('use the defaults the spec entries name', () => {
    expect(DEFAULT_TIP_PREFS).toEqual({
      wording: 'short', // 13.1327 UXS-001 rule 1
      replay: true, // 13.1328 VOC-001 rule 1
      motion: 'none', // 13.1331 KLX-001 rule 1
      audio: false, // 13.1332 FDW-001 rule 1
      resetWording: 'short', // 13.1339 MMZ-001 rule 1
      skipWording: 'skip', // 13.1042 LOB-001 rule 1
    })
    expect(tipPrefDefaults()).toEqual({
      'tips.wording': 'short',
      'tips.replay': true,
      'tips.motion': 'none',
      'tips.audio': false,
      'tips.reset-wording': 'short',
      'tips.skip-wording': 'skip',
    })
  })

  it('are registered in the shared registry exactly once, as the same definitions', () => {
    // The shared registry spreads TIP_PREF_DEFS, so every id is present; what must not happen is a
    // second, different declaration of the same id.
    const ids = TIP_PREF_DEFS.map((def) => def.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const def of TIP_PREF_DEFS) expect(SETTINGS_REGISTRY.get(def.id)).toBe(def)
  })

  it('fall back to the default on a stored value outside the allowed set', () => {
    const wording = TIP_PREF_DEFS.find((d) => d.id === 'tips.wording')!
    expect(loadSetting(wording, 'detailed')).toEqual({ value: 'detailed', fellBack: false })
    expect(loadSetting(wording, 'loud')).toEqual({ value: 'short', fellBack: true })
    const replay = TIP_PREF_DEFS.find((d) => d.id === 'tips.replay')!
    expect(loadSetting(replay, 'yes').fellBack).toBe(true)
  })
})

describe('the rules', () => {
  it('names the skip control Skip or Later, never nothing', () => {
    for (const w of SKIP_WORDINGS) expect(tipsEn[skipLabelKey(w)]).toBeTruthy()
    expect(tipsEn[skipLabelKey('skip')]).toBe('Skip')
    expect(tipsEn[skipLabelKey('later')]).toBe('Later')
  })

  it('lets reduced motion win over a chosen fade', () => {
    expect(effectiveTipMotion('fade', false)).toBe('fade')
    expect(effectiveTipMotion('fade', true)).toBe('none')
    expect(effectiveTipMotion('none', true)).toBe('none')
  })

  it('reads aloud only when asked and only when the device can speak', () => {
    expect(shouldSpeakTip(false, true)).toBe(false)
    expect(shouldSpeakTip(true, false)).toBe(false)
    expect(shouldSpeakTip(true, true)).toBe(true)
    expect(spokenTip('Title', 'Body')).toBe('Title. Body')
  })

  it('offers the replay control only when replay is on', () => {
    expect(showReplayControl({ replay: true })).toBe(true)
    expect(showReplayControl({ replay: false })).toBe(false)
  })
})

describe('the catalog text', () => {
  const steps = ['duel', 'guardian', 'crit', 'shield', 'boss']
  const keys = [
    ...TIP_PREF_DEFS.flatMap((d) => [d.labelKey, d.descriptionKey]),
    ...steps.flatMap((id) => [tipTitleKey(id), ...TIP_WORDINGS.map((w) => tipBodyKey(id, w))]),
    ...TIP_WORDINGS.map(resetDescriptionKey),
  ]

  it('has every key the settings and the tip card use, in English and Arabic', () => {
    for (const key of keys) {
      expect(tipsEn[key], `en ${key}`).toBeTruthy()
      expect(tipsAr[key], `ar ${key}`).toBeTruthy()
    }
  })

  it('has the same keys in both locales', () => {
    expect(Object.keys(tipsAr).sort()).toEqual(Object.keys(tipsEn).sort())
  })

  it('keeps the short wording shorter than the detailed wording for every tip', () => {
    for (const id of steps) {
      expect(tipsEn[tipBodyKey(id, 'short')]!.length).toBeLessThan(
        tipsEn[tipBodyKey(id, 'detailed')]!.length,
      )
    }
  })
})
