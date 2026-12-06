/**
 * The reading surface's body copy is a key, and the key has Arabic (slice S15, READ-2).
 *
 * The attributes were the easy half. The prose a reader actually reads - the SQ3R hints, the coverage
 * legend, the library notes, the resurface card - was typed into the JSX, so it stayed English in an
 * Arabic interface. Each string now lives in the surface's lane and is rendered through `t`. This test
 * renders every one of them from the Arabic catalog and fails if English survives in the result, which
 * is the failure a reader would see: a sentence of English in the middle of an Arabic screen.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture.ar'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')
// A comment may name the words a component must not render - that is what a comment is for. These
// checks are about the code, so block and whole-line comments come out first.
const code = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/** Proper nouns and format tokens that stay Latin in Arabic. */
const ALLOWED = /^(SQ3R|FSRS|PDF|EPUB|YouTube|Markdown|CSV|MB|Nation|Webb)$/

const KEYS = [
  'l6.rpage.markSeen',
  'l6.rpage.surveyHint',
  'l6.rpage.surveyHeading',
  'l6.rpage.untitledNote',
  'l6.rpage.answerQuestions',
  'l6.rpage.reciteHint',
  'l6.rpage.mineCards',
  'l6.rpage.lexicalCoverage',
  'l6.rpage.noEncounters',
  'l6.rpage.alreadyCard',
  'l6.rpage.turnIntoCard',
  'l6.rpage.allHighlights',
  'l6.rpage.epubOr',
  'l6.rpage.webHint',
  'l6.rpage.youtubeHint',
  'l6.rtools.back',
  'l6.rtools.seeEmpty',
  'l6.rtools.seeContent',
  'l6.rlib.searchTitles',
  'l6.rlib.sourceKindLabel',
  'l6.rlib.statusLabel',
  'l6.rlib.clearFilters',
  'l6.rlib.refreshFromStart',
  'l6.rlib.searchOnlyNote',
  'l6.rlib.outsideNote',
  'l6.rlib.retry',
  'l6.rlib.openAsBook',
  'l6.resurface.intro',
  'l6.resurface.keep',
  'l6.resurface.drop',
  'l6.rpage.ambientTitle',
  'l6.rpage.ambientNote',
  'l6.rpage.threshold',
  'l6.rtools.inkTitle',
  'l6.rtools.inkCaption',
]

/**
 * ICU plural syntax is not prose: the block head (`{count, plural,`) and the case selectors
 * (`zero {`, `other {`) are syntax, and the text between them is Arabic like the rest. Dropping them
 * keeps the English-word scan on what a reader reads, and keeps a six-branch Arabic message equal to
 * its one-placeholder English twin.
 */
const stripIcu = (text: string) =>
  text
    .replace(/\{\s*\w+\s*,\s*(?:plural|selectordinal|select)\s*,/g, '')
    .replace(/\b(?:zero|one|two|few|many|other)\s*\{/g, '')

const latinWords = (text: string) =>
  (stripIcu(text).match(/[A-Za-z][A-Za-z0-9]*/g) ?? []).filter((word) => !ALLOWED.test(word))

describe('the reading body copy', () => {
  it('is defined in both locales, and the Arabic is not the English', () => {
    for (const key of KEYS) {
      expect(en[key], `${key} has no English`).toBeTypeOf('string')
      expect(ar[key], `${key} has no Arabic`).toBeTypeOf('string')
      expect(ar[key], `${key} is still the English text`).not.toBe(en[key])
    }
  })

  it('renders with no English left in the Arabic', () => {
    const html = renderToString(
      h(
        'ul',
        null,
        KEYS.map((key) => h('li', { key, lang: 'ar', dir: 'rtl' }, ar[key])),
      ),
    )
    for (const key of KEYS) {
      expect(latinWords(ar[key]), `${key} still carries English words`).toEqual([])
    }
    expect(html).toContain(ar['l6.rpage.markSeen'])
    expect(html).not.toContain('l6.rpage.markSeen')
  })

  it('is no longer typed into the components', () => {
    const files = [
      'app/reading/page.tsx',
      'app/reading/tools/page.tsx',
      'src/components/reading/ReadingLibraryPanel.tsx',
      'src/components/reading/ResurfacePanel.tsx',
    ]
    for (const file of files) {
      const source = code(read(file))
      for (const key of KEYS) {
        const english = en[key]
        if (english === undefined) continue
        expect(source, `${file} still types "${english}"`).not.toContain(english)
      }
    }
  })
})

describe('the reading copy that used to be built inside expressions (RV-5b)', () => {
  const keys = Object.keys(en).filter((k) => k.startsWith('l6.rcopy.'))
  const fill = (s: string, values: Record<string, string | number>) =>
    s.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]))
  // An argument is `{count}` or the head of `{count, plural, ...}`: the plural's name is the
  // argument, and the `#` inside its branches is that same number written out.
  const holes = (s: string) => [...s.matchAll(/\{\s*(\w+)\s*[,}]/g)].map((m) => m[1]).sort()

  it('has every key in both locales with the same placeholders', () => {
    expect(keys.length).toBeGreaterThan(0)
    for (const key of keys) {
      expect(ar[key], `${key} missing in Arabic`).toBeTruthy()
      expect(holes(ar[key]!), key).toEqual(holes(en[key]!))
      expect(/[\u0600-\u06FF]/.test(ar[key]!), `${key} has no Arabic letters`).toBe(true)
    }
  })

  it('renders the count-bearing strings in both locales, with the number in the sentence', () => {
    for (const [key, values] of [
      ['l6.rpage.wordsYouKeepMeeting', { count: 7 }],
      ['l6.rcopy.libLoaded', { count: 7 }],
      ['l6.rcopy.hlCopied', { count: 7 }],
      ['l6.rcopy.resBusy', { count: 7 }],
    ] as const) {
      const english = fill(en[key]!, values)
      const arabic = fill(ar[key]!, values)
      expect(english).toContain('7')
      expect(arabic).toContain('7')
      expect(arabic).not.toBe(english)
      expect(arabic).not.toMatch(/\{\w+\}/)
    }
  })

  it('is no longer typed into the reading components', () => {
    const files = [
      'src/components/reading/HighlightLinks.tsx',
      'src/components/reading/HighlightList.tsx',
      'src/components/reading/ReadingLibraryPanel.tsx',
      'src/components/reading/ReadingSourceTools.tsx',
      'src/components/reading/ResurfacePanel.tsx',
    ]
    for (const file of files) {
      const source = code(read(file))
      for (const key of keys) {
        const english = en[key]!.replace(/\{\w+\}/g, '')
        // A single word is a label or an enum value, and a component may legitimately compare
        // against it; this check is about sentences built in expressions.
        if (english.trim().length < 8 || !/\s/.test(english.trim())) continue
        expect(source, `${file} still types "${english}"`).not.toContain(english)
      }
    }
  })
})
