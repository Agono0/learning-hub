import { describe, expect, it } from 'vitest'
import { PARAM_KINDS, type ParamKind } from '../src/i18n/param-kinds'
import { LANE_EN_MAPS } from '../src/i18n/catalogs/lanes/en-lanes'
import { hasMessageBlock } from '../src/i18n/plural'
import { createTranslator } from '../src/i18n/index'

/**
 * `PARAM_KINDS` is the table that says which `t()` arguments are numbers and which kind of number.
 * Two things can silently rot in it: a key that no catalog defines, and an argument name that the
 * key's sentence does not interpolate. Either one makes the entry look like protection while typing
 * nothing, so both are checked here against the catalogs themselves.
 *
 * The third check is the path the kind is applied on. A kind is honoured when the translator writes a
 * plain argument; a template carrying a plural or number block goes through `formatMessage` instead,
 * where the kind is not read. A mapped key with a block would therefore look typed and be written
 * exactly as before.
 */
const KINDS: readonly ParamKind[] = ['quantity', 'identifier', 'text']

const templateFor = (key: string): string | undefined => {
  for (const map of LANE_EN_MAPS) if (key in map) return map[key]
  return undefined
}

describe('PARAM_KINDS', () => {
  it('names only the three kinds', () => {
    for (const [key, args] of Object.entries(PARAM_KINDS)) {
      for (const [name, kind] of Object.entries(args)) {
        expect(KINDS, `${key}.${name} is "${kind}"`).toContain(kind)
      }
    }
  })

  it('names keys the English catalogs define', () => {
    for (const key of Object.keys(PARAM_KINDS)) {
      expect(templateFor(key), `${key} is not a catalog key`).toBeDefined()
    }
  })

  it('names arguments its own sentence interpolates', () => {
    for (const [key, args] of Object.entries(PARAM_KINDS)) {
      const template = templateFor(key) ?? ''
      for (const name of Object.keys(args)) {
        expect(template, `${key} does not interpolate {${name}}`).toContain(`{${name}`)
      }
    }
  })

  it('maps only keys whose sentence has no plural or number block', () => {
    for (const key of Object.keys(PARAM_KINDS)) {
      expect(hasMessageBlock(templateFor(key) ?? ''), `${key} carries a block`).toBe(false)
    }
  })
})

/**
 * The point of the two number kinds: an identifier is written in the reader's digits and never
 * grouped, and a quantity is written in the reader's digits and grouped. Both run through the real
 * translator with a catalog of the mapped keys, so this fails if `write` stops reading the kind.
 */
describe('a kind decides the digits and the grouping', () => {
  const catalogs = {
    en: {
      'pageCanvas.hubOn': '{pages} pages in {sections} sections',
      's4m.threshold.competencies': '{count} Competencies',
    },
  }

  it('writes an identifier without a grouping separator, in the reader digits', () => {
    const t = createTranslator('en', catalogs, { numerals: 'arab' })
    const written = t.t('pageCanvas.hubOn', { pages: 1024, sections: 3 })
    expect(written).toContain('١٠٢٤')
    expect(written).not.toMatch(/[٬,]/)
  })

  it('writes a quantity grouped, in the reader digits', () => {
    const t = createTranslator('en', catalogs, { numerals: 'arab' })
    expect(t.t('s4m.threshold.competencies', { count: 1024 })).toMatch(/[٬,]/)
  })

  it('keeps Western digits ungrouped for an identifier', () => {
    const t = createTranslator('en', catalogs, { numerals: 'latn' })
    expect(t.t('pageCanvas.hubOn', { pages: 1024, sections: 3 })).toBe('1024 pages in 3 sections')
  })

  it('still groups a quantity under Western digits', () => {
    const t = createTranslator('en', catalogs, { numerals: 'latn' })
    expect(t.t('s4m.threshold.competencies', { count: 1024 })).toBe('1,024 Competencies')
  })

  it('leaves a key the map does not name exactly as it was', () => {
    const t = createTranslator('en', { en: { 'test.unnamed': '{n} of {m}' } }, { numerals: 'arab' })
    // Unmapped, so both are written as numbers with the default grouping: unchanged behaviour. The
    // separator is left to the formatter here, because which one an Arabic-Indic run carries is the
    // formatter's business and this test is about the kind, not the punctuation.
    expect(t.t('test.unnamed', { n: 1024, m: 1024 })).toMatch(/^١.٠٢٤ of ١.٠٢٤$/)
  })
})
