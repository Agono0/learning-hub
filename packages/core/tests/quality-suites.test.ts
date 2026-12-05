/**
 * Accessibility and localisation checks (spec 22/06 REL-701 … REL-708).
 */
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '../src/i18n'
import {
  A11Y_EXCEPTION_CAP,
  ARABIC_FIXTURES,
  CONTRAST_TARGET,
  KEYBOARD_FLOWS,
  RTL_SCREENS,
  SCREEN_READER_SCREENS,
  checkPage,
  colourWithoutPair,
  contrastRatio,
  coverageProblems,
  coverageReport,
  failingPairs,
  reviewFixtures,
  reviewScreenReaderRecords,
  runA11y,
  uncovered,
  type PageNode,
} from '../src/quality-suites'

describe('static accessibility rules (REL-701)', () => {
  it('names the rule and the selector for each violation', () => {
    const nodes: PageNode[] = [
      { selector: 'img.hero', tag: 'img' },
      { selector: 'img.logo', tag: 'img', alt: '' },
      { selector: 'input#q', tag: 'input' },
      { selector: 'button.go', tag: 'button', name: ' ' },
      { selector: 'h1', tag: 'h1' },
      { selector: 'h3.skip', tag: 'h3' },
      { selector: 'a.bad', tag: 'a', tabindex: 2 },
    ]
    expect(checkPage(nodes)).toEqual([
      { rule: 'img-alt', selector: 'img.hero' },
      { rule: 'form-label', selector: 'input#q' },
      { rule: 'button-name', selector: 'button.go' },
      { rule: 'heading-order', selector: 'h3.skip' },
      { rule: 'tabindex-positive', selector: 'a.bad' },
    ])
  })

  it('accepts a decorative image and a labelled control', () => {
    expect(
      checkPage([
        { selector: 'img', tag: 'img', decorative: true },
        { selector: 'input', tag: 'input', label: 'Search' },
      ]),
    ).toEqual([])
  })

  it('reports how many pages ran and flags a run that checked nothing', () => {
    expect(runA11y([]).problems).toEqual(['No pages were checked.'])
    expect(runA11y([{ name: 'a', nodes: [] }]).pagesChecked).toBe(1)
  })

  it('applies a dated exception, and caps the list', () => {
    const page = [{ name: 'a', nodes: [{ selector: 'img.x', tag: 'img' }] }]
    const exception = {
      rule: 'img-alt' as const,
      selector: 'img.x',
      reason: 'pending',
      date: '2026-12-01',
    }
    expect(runA11y(page, [exception]).violations).toEqual([])
    const many = Array.from({ length: A11Y_EXCEPTION_CAP + 1 }, (_, i) => ({
      ...exception,
      selector: `s${i}`,
    }))
    expect(runA11y(page, many).problems.length).toBe(1)
    expect(runA11y(page, [{ ...exception, reason: '' }]).problems.length).toBe(1)
  })
})

describe('what is covered (REL-702, REL-703, REL-706)', () => {
  it('lists the flows and screens the suites must cover', () => {
    expect(KEYBOARD_FLOWS.length).toBe(8)
    expect(RTL_SCREENS).toEqual([...SCREEN_READER_SCREENS, 'room', 'exam-day'])
    expect(uncovered(RTL_SCREENS, ['dashboard'])).toContain('exam-day')
  })

  it('wants a reader, platform and date, an item for a failure, and an Arabic pass', () => {
    const ar = SCREEN_READER_SCREENS.map((screen) => ({
      screen,
      locale: 'ar' as const,
      status: 'not-checked' as const,
    }))
    expect(reviewScreenReaderRecords(ar)).toEqual([])
    expect(
      reviewScreenReaderRecords([{ screen: 'planner', locale: 'en', status: 'pass' }, ...ar])
        .length,
    ).toBe(1)
    expect(
      reviewScreenReaderRecords([
        { screen: 'planner', locale: 'en', status: 'fail', reader: 'r', platform: 'p', date: 'd' },
        ...ar,
      ]).length,
    ).toBe(1)
    expect(reviewScreenReaderRecords([]).length).toBe(SCREEN_READER_SCREENS.length)
  })
})

describe('contrast (REL-704)', () => {
  it('computes the known extremes', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1)
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
  })

  it('names a failing pair with both colours and the ratio', () => {
    const out = failingPairs([
      { name: 'ok', foreground: '#000000', background: '#ffffff' },
      { name: 'grey', foreground: '#aaaaaa', background: '#ffffff' },
    ])
    expect(out.length).toBe(1)
    expect(out[0]).toMatch(/^grey: #aaaaaa on #ffffff is 2\.\d\d:1, target 4\.5:1$/)
    expect(CONTRAST_TARGET).toBe(4.5)
  })

  it('fails a theme colour that has no pair, and rejects a bad hex', () => {
    expect(
      colourWithoutPair(
        ['#000000', '#ff0000'],
        [{ name: 'a', foreground: '#000000', background: '#ffffff' }],
      ),
    ).toEqual(['#ff0000'])
    expect(() => contrastRatio('red', '#fff')).toThrow(/hex/)
  })
})

describe('localisation coverage (REL-705)', () => {
  it('reports missing, orphan and placeholder problems per language', () => {
    const source = { a: 'Hello {name}', b: 'Bye', c: '{count} items' }
    const translation = { a: 'مرحبا', b: '', d: 'extra' }
    const report = coverageReport('ar', source, translation)
    expect(report.missing).toEqual(['b', 'c'])
    expect(report.orphans).toEqual(['d'])
    expect(report.placeholderMismatches).toEqual(['a'])
    expect(report.percent).toBe(33.3)
    expect(coverageProblems(report, null).length).toBe(5)
  })

  it('reads a plural message by its argument, not by the words in its branches', () => {
    const en = { n: '{count, plural, =0 {nothing} one {# part} other {# parts}}' }
    const ar = { n: '{count, plural, zero {لا شيء} one {جزء واحد} other {# جزء}}' }
    expect(coverageReport('ar', en, ar).placeholderMismatches).toEqual([])
    const wrong = { n: '{total, plural, other {# جزء}}' }
    expect(coverageReport('ar', en, wrong).placeholderMismatches).toEqual(['n'])
  })

  it('reads an argument written inside a plural branch, so a wrapped translation still matches', () => {
    const en = { m: '{count} items, {size} in total' }
    const ar = { m: '{count, plural, one {{size} في عنصر واحد} other {# عنصر، {size} في المجموع}}' }
    expect(coverageReport('ar', en, ar).placeholderMismatches).toEqual([])
    const dropped = { m: '{count, plural, one {عنصر} other {# عنصر}}' }
    expect(coverageReport('ar', en, dropped).placeholderMismatches).toEqual(['m'])
  })

  it('does not read a plural branch word as an argument', () => {
    const en = { m: '{count, plural, =0 {nothing} other {# parts}}' }
    const ar = { m: '{count, plural, zero {لا شيء} other {# جزء}}' }
    expect(coverageReport('ar', en, ar).placeholderMismatches).toEqual([])
  })

  it('asserts the stated number matches the computed one', () => {
    const report = coverageReport('ar', { a: 'x', b: 'y' }, { a: 'س' })
    expect(coverageProblems(report, 50)).toEqual(['ar: missing b'])
    expect(coverageProblems(report, 90).some((p) => /stated 90%/.test(p))).toBe(true)
  })

  it('holds for the real English and Arabic catalogs', () => {
    const report = coverageReport('ar', CATALOGS.en, CATALOGS.ar)
    expect(report.missing).toEqual([])
    expect(report.orphans).toEqual([])
    expect(report.placeholderMismatches).toEqual([])
    expect(report.percent).toBe(100)
  })
})

describe('Arabic fixtures (REL-708)', () => {
  it('carry every required kind', () => {
    expect(reviewFixtures(ARABIC_FIXTURES)).toEqual([])
  })

  it('flags a missing kind and a kind with no Arabic', () => {
    const broken = { ...ARABIC_FIXTURES, 'url-in-arabic': 'https://example.test' }
    const { 'number-in-arabic': _gone, ...rest } = broken
    const out = reviewFixtures(rest)
    expect(out.some((p) => p.startsWith('number-in-arabic'))).toBe(true)
    expect(out.some((p) => p.startsWith('url-in-arabic'))).toBe(true)
  })
})
