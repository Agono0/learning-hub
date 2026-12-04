/**
 * The glossary's three views (spec 18.57, TXM-002 to TXM-007), rendered as markup.
 *
 * The assertions are the ones a reader can be misled by: a term underlined somewhere other than the
 * word it is (Arabic diacritics fold and the offsets are mapped back), two definitions shown as one
 * without saying so, and a lookup that answers with an empty panel instead of the fallback sentence.
 *
 * The copy comes from the lane file this slice owns, in both locales, so the test proves the keys
 * exist in English and in Arabic. Registering the lane in the catalog aggregators is the section
 * orchestra's shared edit; until it lands these views render their keys as a fallback, which is why
 * the labels are passed in here.
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { GlossaryEntry, Term } from '@learning-hub/core/terms'
import { findTermMatches } from '@learning-hub/core/terms'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l18-terms-glossary-S6-I.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l18-terms-glossary-S6-I.en'
import { CourseGlossaryView, HighlightedText, LookupView } from '@/components/terms/terms-views'

const term = (id: string, spelling: string, definition = ''): Term => ({
  id,
  term: spelling,
  definition,
  documentId: null,
  courseId: null,
  tags: [],
  anchor: null,
  links: [],
  createdAt: '2026-12-04T00:00:00.000Z',
  updatedAt: '2026-12-04T00:00:00.000Z',
})

const ARABIC = /[\u0600-\u06FF]/

describe('the glossary copy', () => {
  it('has the same keys in English and Arabic', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    expect(Object.keys(en).length).toBeGreaterThan(20)
    for (const key of Object.keys(ar)) expect(ar[key]).toMatch(ARABIC)
  })
})

describe('TXM-002 known terms underlined in a text', () => {
  it('underlines the word a reader sees, even when the term folds to it', () => {
    const terms = [term('txm_erab', 'إعراب')]
    // The diacritics in the text are not in the term, so a naive indexOf would underline the wrong
    // characters; the folded offsets are mapped back to the text the reader sees.
    const text = 'درسنا إِعْرَاب اليوم'
    const matches = findTermMatches(text, terms)
    expect(matches).toHaveLength(1)
    expect(text.slice(matches[0]!.start, matches[0]!.end)).toBe('إِعْرَاب')

    const html = renderToStaticMarkup(
      <HighlightedText text={text} terms={terms} matches={matches} />,
    )
    // The hit renders the original spelling with its diacritics, not the folded key.
    expect(html).toContain('>إِعْرَاب</button>')
    expect(html).toContain('<button')
    expect(html).toContain('aria-label="إعراب"')
  })

  it('renders the text untouched when no term is in it', () => {
    const html = renderToStaticMarkup(
      <HighlightedText text="Nothing here" terms={[]} matches={[]} />,
    )
    expect(html).toBe('<span>Nothing here</span>')
  })
})

describe('TXM-004 the merged course glossary', () => {
  const entry: GlossaryEntry = {
    key: 'mitosis',
    term: 'Mitosis',
    definitions: [
      { definition: 'Cell division.', termIds: ['txm_1'], documentIds: ['d1'] },
      { definition: 'Nuclear division.', termIds: ['txm_2'], documentIds: ['d2'] },
    ],
    conflict: true,
    sources: ['d1', 'd2'],
  }

  it('says two definitions are a conflict and names both sources', () => {
    const html = renderToStaticMarkup(
      <CourseGlossaryView
        entries={[entry]}
        conflicts={1}
        terms={[term('txm_1', 'Mitosis'), term('txm_2', 'Mitosis')]}
        labels={{
          count: (entries, conflicts) => `${entries} entries, ${conflicts} with two definitions`,
          conflict: en['terms.course.conflict']!,
          sources: en['terms.course.sources']!,
          empty: en['terms.course.empty']!,
          emptyHint: en['terms.course.empty.hint']!,
        }}
      />,
    )
    expect(html).toContain(en['terms.course.conflict'])
    expect(html).toContain('d1 · d2')
    expect(html).toContain('Cell division.')
    expect(html).toContain('Nuclear division.')
  })

  it('shows the empty state rather than an empty list', () => {
    const html = renderToStaticMarkup(
      <CourseGlossaryView
        entries={[]}
        conflicts={0}
        terms={[]}
        labels={{
          count: (entries) => `${entries}`,
          conflict: en['terms.course.conflict']!,
          sources: en['terms.course.sources']!,
          empty: en['terms.course.empty']!,
          emptyHint: en['terms.course.empty.hint']!,
        }}
      />,
    )
    expect(html).toContain(en['terms.course.empty'])
  })
})

describe('TXM-003 the lookup answer', () => {
  const labels = {
    title: en['terms.lookup.title']!,
    fallback: en['terms.lookup.fallback']!,
    none: en['terms.lookup.none']!,
    found: en['terms.lookup.found']!,
  }

  it('says the platform has no dictionary instead of showing a blank panel', () => {
    const html = renderToStaticMarkup(
      <LookupView
        answer={{ plan: { status: 'fallback', term: 'x', language: 'ar' }, matches: [] }}
        labels={labels}
      />,
    )
    expect(html).toContain(en['terms.lookup.fallback'])
  })

  it('says no term matches when the dictionary exists and the word is absent', () => {
    const html = renderToStaticMarkup(
      <LookupView
        answer={{ plan: { status: 'lookup', term: 'enthalpy', language: 'en' }, matches: [] }}
        labels={labels}
      />,
    )
    expect(html).toContain(en['terms.lookup.none'])
  })

  it('shows the definition it found', () => {
    const html = renderToStaticMarkup(
      <LookupView
        answer={{
          plan: { status: 'lookup', term: 'entropy', language: 'en' },
          matches: [{ id: 'txm_e', term: 'Entropy', definition: 'Disorder.' }],
        }}
        labels={labels}
      />,
    )
    expect(html).toContain('Entropy')
    expect(html).toContain('Disorder.')
  })
})
