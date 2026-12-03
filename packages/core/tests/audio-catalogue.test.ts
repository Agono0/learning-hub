import { describe, expect, it } from 'vitest'
import {
  CATALOGUE_FAMILIES,
  COST_NODE_BUDGET,
  groupByFamily,
  missingCatalogueEntries,
  searchCatalogue,
  validateCatalogue,
  type CatalogueEntry,
} from '../src/audio/catalogue'

const entry = (over: Partial<CatalogueEntry> = {}): CatalogueEntry => ({
  id: 'rain',
  nameEn: 'Rain',
  nameAr: 'مطر',
  family: 'weather',
  description: 'Steady rain on a window',
  cost: 'low',
  headphoneHint: false,
  ...over,
})

describe('validateCatalogue (AMB-952 rules 1, 5 and 7)', () => {
  it('accepts a complete entry', () => {
    expect(validateCatalogue([entry()])).toEqual([])
  })

  it('names a missing Arabic name, English name or description', () => {
    expect(validateCatalogue([entry({ nameAr: '  ' })])).toEqual([
      { id: 'rain', problem: 'missing-name-ar' },
    ])
    expect(validateCatalogue([entry({ nameEn: '' })])).toEqual([
      { id: 'rain', problem: 'missing-name-en' },
    ])
    expect(validateCatalogue([entry({ description: '' })])).toEqual([
      { id: 'rain', problem: 'missing-description' },
    ])
  })

  it('refuses a sampled sound with no license reference', () => {
    expect(validateCatalogue([entry({ sampled: true })])).toEqual([
      { id: 'rain', problem: 'sample-without-license' },
    ])
    expect(validateCatalogue([entry({ sampled: true, licenseRef: 'CC0-1.0' })])).toEqual([])
  })

  it('fails a duplicate name in the same language and allows it across languages', () => {
    const problems = validateCatalogue([
      entry(),
      entry({ id: 'rain2', nameEn: 'RAIN', nameAr: 'مطر ثانٍ' }),
    ])
    expect(problems).toEqual([
      { id: 'rain2', problem: 'duplicate-name', language: 'en', name: 'RAIN' },
    ])
    const acrossLanguages = validateCatalogue([
      entry(),
      entry({ id: 'rain2', nameEn: 'Shower', nameAr: 'مطر' }),
    ])
    expect(acrossLanguages).toEqual([
      { id: 'rain2', problem: 'duplicate-name', language: 'ar', name: 'مطر' },
    ])
  })
})

describe('missingCatalogueEntries (AMB-952 rule 6)', () => {
  it('lists generators with no entry', () => {
    expect(missingCatalogueEntries(['rain', 'wind', 'fire'], [entry()])).toEqual(['wind', 'fire'])
    expect(missingCatalogueEntries(['rain'], [entry()])).toEqual([])
  })
})

describe('searchCatalogue (AMB-952 rule 3)', () => {
  it('finds a sound by its Arabic name', () => {
    const found = searchCatalogue(
      [
        entry(),
        entry({ id: 'fire', nameEn: 'Fire', nameAr: 'نار', description: 'Crackling fire' }),
      ],
      'نار',
    )
    expect(found.map((e) => e.id)).toEqual(['fire'])
  })

  it('matches the description and ignores case and surrounding space', () => {
    expect(searchCatalogue([entry()], '  WINDOW ').map((e) => e.id)).toEqual(['rain'])
    expect(searchCatalogue([entry()], 'nothing')).toEqual([])
  })

  it('returns everything for an empty query', () => {
    expect(searchCatalogue([entry()], '   ')).toHaveLength(1)
  })
})

describe('groupByFamily and cost (AMB-952 rules 2 and 4)', () => {
  it('groups in the declared family order', () => {
    const groups = groupByFamily([
      entry(),
      entry({ id: 'hum', nameEn: 'Hum', nameAr: 'طنين', family: 'tonal' }),
    ])
    expect(groups.weather.map((e) => e.id)).toEqual(['rain'])
    expect(groups.tonal.map((e) => e.id)).toEqual(['hum'])
    expect(groups.noise).toEqual([])
  })

  it('maps every cost hint to a node budget', () => {
    expect(Object.keys(COST_NODE_BUDGET).sort()).toEqual(['high', 'low', 'medium'])
    expect(COST_NODE_BUDGET.low).toBeLessThan(COST_NODE_BUDGET.high)
  })
})

describe('families (AMB-952 rule 1)', () => {
  it('keeps the four generator families and adds mechanical', () => {
    expect([...CATALOGUE_FAMILIES]).toEqual(['noise', 'weather', 'place', 'tonal', 'mechanical'])
  })
})
