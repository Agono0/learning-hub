/**
 * RelatedPanel in Arabic (issue #5062): the panel had no translator at all, so its heading, its two
 * sentences and twelve kind labels were English on every page that renders it.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { en as enLane } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { ar as arLane } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture.ar'

const here = dirname(fileURLToPath(import.meta.url))
const panel = readFileSync(join(here, '..', 'src', 'ui', 'RelatedPanel.tsx'), 'utf8')

const KINDS = [
  'note',
  'card',
  'lesson',
  'highlight',
  'journal',
  'source',
  'idea',
  'mindmap',
  'canvas',
  'palace',
  'goal',
  'capture',
]

describe('RelatedPanel copy', () => {
  it('asks the catalog instead of printing English', () => {
    expect(panel).toContain('useAppTranslator')
    expect(panel).toContain("t('l6.related.title')")
    expect(panel).toContain("t('l6.related.notFound')")
    expect(panel).toContain("t('l6.related.empty')")
    for (const literal of ['= \'Related\'', 'No close neighbours yet.', 'Semantic index hasn']) {
      expect(panel, `${literal} is still a literal`).not.toContain(literal)
    }
    for (const kind of KINDS) expect(panel, `no key for ${kind}`).toContain(`l6.related.kind.${kind}`)
  })

  it('has the wording in both locales', () => {
    for (const [locale, lane] of [
      ['en', enLane],
      ['ar', arLane],
    ] as const) {
      for (const key of ['l6.related.title', 'l6.related.notFound', 'l6.related.empty']) {
        const text = lane[key] ?? ''
        expect(text, `${locale} ${key}`).not.toBe('')
      }
      for (const kind of KINDS) {
        const text = lane[`l6.related.kind.${kind}`] ?? ''
        expect(text, `${locale} l6.related.kind.${kind}`).not.toBe('')
      }
    }
  })
})
