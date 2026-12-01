import { describe, expect, it } from 'vitest'
import type { SettingDef } from '../src/settings/registry'
import { buildSettingsSearchIndex } from '../src/i18n/settings-search'
import {
  MAX_TABS,
  accessibleName,
  checkArabicSynonyms,
  checkDuplicateLabels,
  checkLabelSearch,
  checkSynonyms,
  checkTabReach,
  runDiscoveryChecks,
  type DiscoveryFixture,
} from '../src/discover/checks'

function def(over: Partial<SettingDef> & { id: string }): SettingDef {
  return {
    section: 'appearance',
    labelKey: `${over.id}.label`,
    descriptionKey: `${over.id}.description`,
    type: 'boolean',
    default: false,
    scope: 'device',
    apply: 'live',
    keywords: { en: ['size', 'big text'], ar: ['حجم', 'خط كبير'] },
    ...over,
  } as SettingDef
}

const catalogs = {
  en: {
    'a.font.label': 'Text size',
    'a.font.description': 'Make every word bigger.',
    'a.contrast.label': 'Contrast',
    'a.contrast.description': 'Stronger edges.',
  },
  ar: {
    'a.font.label': 'حجم النص',
    'a.font.description': 'اجعل كل كلمة أكبر.',
    'a.contrast.label': 'التباين',
    'a.contrast.description': 'حواف أقوى.',
  },
}

const settings = [def({ id: 'a.font' }), def({ id: 'a.contrast' })]

function fixture(over: Partial<DiscoveryFixture> = {}): DiscoveryFixture {
  const labels = {
    'a.font': { en: 'Text size', ar: 'حجم النص' },
    'a.contrast': { en: 'Contrast', ar: 'التباين' },
  }
  return {
    settings,
    index: buildSettingsSearchIndex(settings, catalogs),
    labels,
    states: { 'a.font': 'On', 'a.contrast': 'Off' },
    tabOrder: ['a.font', 'a.contrast'],
    ...over,
  }
}

describe('settings discoverability checks', () => {
  it('passes on a good fixture', () => {
    expect(runDiscoveryChecks(fixture())).toEqual([])
  })

  it('fails a setting with one missing synonym, with the named code', () => {
    const thin = def({ id: 'a.font', keywords: { en: ['size'], ar: ['حجم', 'خط كبير'] } })
    expect(checkSynonyms([thin]).map((f) => f.code)).toContain('missing_synonyms:a.font')
  })

  it('finds a setting by its own label inside the top three', () => {
    expect(checkLabelSearch(fixture())).toEqual([])
  })

  it('finds a setting by an Arabic synonym after folding', () => {
    expect(checkArabicSynonyms(fixture())).toEqual([])
  })

  it('fails a setting that cannot be reached within the Tab budget', () => {
    const order = Array.from({ length: MAX_TABS }, (_, i) => `filler.${i}`)
    const findings = checkTabReach(fixture({ tabOrder: [...order, 'a.font'] }))
    expect(findings.map((f) => f.code)).toEqual([
      'tab_unreachable:a.font',
      'tab_unreachable:a.contrast',
    ])
  })

  it('names a row by its label plus its state', () => {
    expect(accessibleName(fixture(), 'a.font')).toBe('Text size On')
  })

  it('fails two settings that share a label on one page, with the named code', () => {
    const labels = {
      'a.font': { en: 'Text size', ar: 'حجم النص' },
      'a.contrast': { en: 'Text size', ar: 'التباين' },
    }
    expect(checkDuplicateLabels(fixture({ labels })).map((f) => f.code)).toEqual([
      'duplicate_label:a.contrast',
    ])
  })
})
