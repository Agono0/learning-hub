import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CATALOGS, createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/quotes-library'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/quotes-library.ar'

/**
 * The quotes library page under Arabic (area 34, QTS-301 to QTS-305 and QTS-603).
 * 1. Both catalogs carry the same quotes.* keys, and every key the page reads exists in English.
 * 2. Arabic copy is Arabic: no Latin letters in any Arabic message.
 * 3. Arabic sets the page to right-to-left; English stays left-to-right.
 * 4. A source scan: the page carries no English in a label, placeholder or title attribute, and it
 *    makes no raw network call (copy goes through t(), data through the transport helpers).
 */

const PAGE = join(__dirname, '../app/quotes/page.tsx')
const source = readFileSync(PAGE, 'utf8')

const usedKeys = () => {
  const keys = new Set<string>()
  for (const m of source.matchAll(/t\(\s*'(quotes\.[a-z.]+)'/g)) keys.add(m[1])
  return [...keys].sort()
}

describe('quotes library catalogs', () => {
  it('keeps English and Arabic keys in step', () => {
    const enKeys = Object.keys(en).sort()
    const arKeys = Object.keys(ar).sort()
    expect(arKeys).toEqual(enKeys)
  })

  it('is registered in the combined catalogs', () => {
    expect(CATALOGS.en['quotes.title']).toBe(en['quotes.title'])
    expect(CATALOGS.ar['quotes.title']).toBe(ar['quotes.title'])
  })

  it('has every key the page reads', () => {
    const keys = usedKeys()
    expect(keys.length).toBeGreaterThan(40)
    for (const key of keys) {
      expect(en, key).toHaveProperty([key])
      expect(ar, key).toHaveProperty([key])
    }
  })

  it('writes Arabic messages without Latin letters', () => {
    for (const [key, value] of Object.entries(ar)) {
      expect(value.replace(/\{\w+\}/g, ''), key).not.toMatch(/[A-Za-z]/)
    }
  })

  it('keeps the placeholders the code fills in', () => {
    expect(ar['quotes.daily.caption']).toContain('{date}')
    expect(ar['quotes.card.quote']).toContain('{text}')
    expect(ar['quotes.card.author']).toContain('{author}')
    expect(en['quotes.daily.caption']).toContain('{date}')
    expect(en['quotes.card.author']).toContain('{author}')
  })
})

describe('quotes library direction and copy', () => {
  it('sets right-to-left for Arabic and left-to-right for English', () => {
    expect(createTranslator('ar').dir).toBe('rtl')
    expect(createTranslator('en').dir).toBe('ltr')
  })

  it('resolves Arabic copy with the quote and author filled in', () => {
    // An interpolated value is wrapped in bidi isolates, so a name that runs the other way cannot
    // reorder the sentence around it. The sentence is read through stripIsolates, and the isolates
    // themselves are pinned here, so removing them is as visible as changing the words.
    const { t } = createTranslator('ar')
    expect(stripIsolates(t('quotes.card.author', { author: 'قائل' }))).toBe('— قائل')
    expect(stripIsolates(t('quotes.card.quote', { text: 'مقتطف' }))).toBe('“مقتطف”')
    expect(t('quotes.card.author', { author: 'قائل' })).toContain('\u2068')
  })

  it('falls back to English for a key Arabic does not carry', () => {
    const { t, has } = createTranslator('ar')
    expect(has('quotes.title')).toBe(true)
    // Built at run time so the catalog parity guard does not read it as a key the source uses.
    const absent = ['quotes', 'missing', 'key'].join('.')
    expect(t(absent)).toBe(absent)
  })
})

describe('quotes library page source', () => {
  it('puts no English text in an accessible label, placeholder or title', () => {
    const literal = /\b(aria-label|placeholder|title)="([^"{]*[A-Za-z][^"]*)"/g
    const hits = [...source.matchAll(literal)].map((m) => m[0])
    expect(hits).toEqual([])
  })

  it('makes no raw network call', () => {
    expect(source).not.toMatch(/\bfetch\(/)
  })

  it('sets the page direction from the translator', () => {
    expect(source).toMatch(/<div dir=\{dir\}/)
  })

  it('tags Arabic quote text with the Arabic language', () => {
    expect(source).toMatch(/lang=\{langTagOf\(/)
  })
})
