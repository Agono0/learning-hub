/**
 * RV5q: the last English literals on `/reading` speak Arabic, and a library status or kind the
 * catalog does not know reads as a word instead of its key (section 5 of #2065).
 *
 * Same shape as `reading-routes-locale.test.tsx`: the real lane catalogs, the sweep's transport
 * stub (every export of `@/lib/transport`, nothing on the network), and the sweep's
 * `__sweepFixtures` hook so this test answers the routes it drives without editing the
 * sweep-owned fixture file. Fixture words (titles, passages, card fronts) are the reader's data.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { CATALOGS, registerCatalog } from '@learning-hub/core/i18n'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import { ReadingLibraryPanel } from '../../src/components/reading/ReadingLibraryPanel'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/reading',
  useSearchParams: () => new URLSearchParams(''),
}))
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))
vi.mock(
  '@/lib/transport',
  async () => await import('../../render-preview/sweep/stub-transport-full'),
)

const lanes = Object.values(LANE_FILES)
const EN_ALL: Record<string, string> = Object.assign({}, ...lanes.map((l) => l.en))
const AR_ALL: Record<string, string> = Object.assign({}, ...lanes.map((l) => l.ar))

const FRAGMENT_TEXT =
  'Rivers carry sediment downstream and the delta keeps what the river dropped. Sediment settles where the current slows.'

/** The sweep stub answers every other route; these are the answers this test's flow reads. */
const SWEEP_FIXTURES: Record<string, unknown> = {
  '/api/reading/1': {
    source: { id: 1, title: 'The River and Its Delta', content: FRAGMENT_TEXT, position: 62 },
    highlights: [],
    fragment: { text: FRAGMENT_TEXT, nextPosition: 100, done: false, words: 30 },
  },
  '/api/reading/sq3r': {
    ok: true,
    session: {
      id: 7,
      sourceId: 1,
      surveyHeadings: [],
      questions: [
        { id: 'q1', question: 'What does the delta record?', answer: 'What the river dropped.' },
        { id: 'q2', question: 'Where does sediment settle?', answer: '' },
      ],
      reciteNotes: 'The delta is the record.',
      completedSteps: ['survey'],
      updatedAt: '2026-12-04T00:00:00.000Z',
    },
  },
  '/api/cards': {
    cards: [{ id: 41, front: 'delta', back: 'Where a river drops its sediment' }],
  },
  '/api/reading/exposure': { encounters: [], coverageAnalysis: null },
}

const wrap = (node: React.ReactElement) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {node}
    </QueryClientProvider>,
  )

const placeholders = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('[placeholder]')).map((el) => el.getAttribute('placeholder'))

describe('reading page: the last English literals are keyed (RV5q)', () => {
  beforeEach(() => {
    registerCatalog('ar', AR_ALL)
    registerCatalog('en', { ...CATALOGS.en, ...EN_ALL })
    document.documentElement.lang = 'ar'
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    document.documentElement.dir = 'rtl'
    ;(globalThis as { __sweepFixtures?: Record<string, unknown> }).__sweepFixtures = SWEEP_FIXTURES
  })
  afterEach(() => {
    cleanup()
    document.documentElement.lang = ''
    document.documentElement.dir = ''
    window.localStorage.clear()
    delete (globalThis as { __sweepFixtures?: Record<string, unknown> }).__sweepFixtures
  })

  it('gloss, highlights and SQ3R review speak Arabic, and no listed English literal remains', async () => {
    const Page = (await import('../../app/reading/page')).default
    const { container } = wrap(<Page />)

    // Activate the fixture source: the detail pane (gloss, highlights) mounts.
    await waitFor(() => expect(container.textContent).toContain('The River and Its Delta'))
    fireEvent.click(
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('The River and Its Delta'),
      )!,
    )
    await waitFor(() =>
      expect(container.textContent).toContain(AR_ALL['l6.rpage.highlightsOfSource']),
    )

    // Incremental mode: the gloss heading and the empty-highlights note are Arabic.
    expect(container.textContent).toContain(AR_ALL['l6.rpage.incidentalVocab'])
    expect(container.textContent).toContain(AR_ALL['l6.rpage.noHighlightsYet'])

    // Guided SQ3R mode, review step: the mint badges are Arabic.
    fireEvent.click(
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(AR_ALL['l6rs.studyTab.sq3r']!),
      )!,
    )
    await waitFor(() =>
      expect(
        Array.from(container.querySelectorAll('button')).some((b) =>
          b.textContent?.includes(AR_ALL['l6rs.sq3r.step.review']!),
        ),
      ).toBe(true),
    )
    fireEvent.click(
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(AR_ALL['l6rs.sq3r.step.review']!),
      )!,
    )
    await waitFor(() => expect(container.textContent).toContain(AR_ALL['l6.rpage.readyToMint']))
    expect(container.textContent).toContain(AR_ALL['l6.rpage.needsAnswer'])

    // The typed placeholders are Arabic too (question step, recite step, ingest sheet).
    fireEvent.click(
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(AR_ALL['l6rs.sq3r.step.question']!),
      )!,
    )
    // The question asks about spacing "after {days} days": the number is a placeholder now, and the
    // step passes 7 in the reader's own digits, so compare the copy up to the number.
    const questionCopy = AR_ALL['l6.rpage.questionPlaceholder']!
    const questionStem = questionCopy.slice(0, questionCopy.indexOf('{days}'))
    await waitFor(() =>
      expect(placeholders(container).some((p) => p?.startsWith(questionStem))).toBe(true),
    )
    fireEvent.click(
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(AR_ALL['l6rs.sq3r.step.recite']!),
      )!,
    )
    await waitFor(() =>
      expect(placeholders(container)).toContain(AR_ALL['l6.rpage.recitePlaceholder']),
    )

    // Ingest sheet: the URL, YouTube and paste placeholders are Arabic.
    fireEvent.click(
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(AR_ALL['l6x.page.addSource']),
      )!,
    )
    for (const [tabLabel, key] of [
      [AR_ALL['l6rs.ingest.tabUrl']!, 'l6.rpage.urlPlaceholder'],
      [AR_ALL['l6rs.ingest.tabYoutube']!, 'l6.rpage.youtubeUrlPlaceholder'],
      [AR_ALL['l6rs.ingest.tabMarkdown']!, 'l6.rpage.pastePlaceholder'],
    ] as const) {
      fireEvent.click(
        Array.from(container.querySelectorAll('button')).find((b) =>
          b.textContent?.includes(tabLabel),
        )!,
      )
      await waitFor(() => expect(placeholders(container)).toContain(AR_ALL[key]))
    }

    // None of the English originals from the RV5q list is left anywhere on the page.
    const text = container.textContent ?? ''
    for (const gone of [
      EN_ALL['l6.rpage.incidentalVocab']!,
      EN_ALL['l6.rpage.highlightsOfSource']!,
      EN_ALL['l6.rpage.noHighlightsYet']!,
      EN_ALL['l6.rpage.readyToMint']!,
      EN_ALL['l6.rpage.needsAnswer']!,
    ]) {
      expect(text).not.toContain(gone)
    }
    for (const key of [
      'l6.rpage.questionPlaceholder',
      'l6.rpage.recitePlaceholder',
      'l6.rpage.pastePlaceholder',
    ]) {
      expect(placeholders(container)).not.toContain(EN_ALL[key])
    }
  })

  it('study tabs, SQ3R, ingest sheet, triage and plurals speak Arabic (RV5t)', async () => {
    const Page = (await import('../../app/reading/page')).default
    const { container } = wrap(<Page />)
    const button = (label: string) =>
      Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes(label))!
    await waitFor(() => expect(container.textContent).toContain('The River and Its Delta'))
    fireEvent.click(button('The River and Its Delta'))

    // Study-mode tabs.
    await waitFor(() =>
      expect(container.textContent).toContain(AR_ALL['l6rs.studyTab.incremental']),
    )
    expect(container.textContent).toContain(AR_ALL['l6rs.studyTab.ledger'])
    expect(container.textContent).toContain(AR_ALL['l6rs.read.next'])
    expect(container.textContent).toContain(AR_ALL['l6rs.read.extractAuto'])

    // SQ3R: header, ICU plural progress (one step done), five step tabs.
    fireEvent.click(button(AR_ALL['l6rs.studyTab.sq3r']!))
    await waitFor(() => expect(container.textContent).toContain(AR_ALL['l6rs.sq3r.tagline']))
    await waitFor(() => expect(container.textContent).toContain('اكتملت خطوة واحدة'))
    for (const k of Object.keys(AR_ALL).filter((x) => x.startsWith('l6rs.sq3r.step.'))) {
      expect(container.textContent).toContain(AR_ALL[k])
    }
    fireEvent.click(button(AR_ALL['l6rs.sq3r.step.recite']!))
    await waitFor(() => expect(container.textContent).toContain(AR_ALL['l6rs.sq3r.closedBook']))
    expect(container.textContent).toContain(AR_ALL['l6rs.sq3r.proceedReview'])
    fireEvent.click(button(AR_ALL['l6rs.sq3r.step.review']!))
    await waitFor(() => expect(container.textContent).toContain(AR_ALL['l6rs.sq3r.convert']))

    // Ingest sheet: buttons, tab labels and field labels.
    fireEvent.click(button(AR_ALL['l6x.page.addSource']!))
    await waitFor(() => expect(container.textContent).toContain(AR_ALL['l6rs.ingest.customTitle']))
    expect(container.textContent).toContain(AR_ALL['l6rs.ingest.priority'])
    expect(container.textContent).toContain(AR_ALL['l6rs.ingest.tabFile'])
    fireEvent.click(button(AR_ALL['l6rs.ingest.tabUrl']!))
    await waitFor(() => expect(container.textContent).toContain(AR_ALL['l6rs.ingest.articleUrl']))
    fireEvent.click(button(AR_ALL['l6rs.ingest.tabYoutube']!))
    await waitFor(() => expect(container.textContent).toContain(AR_ALL['l6rs.ingest.youtubeUrl']))
    fireEvent.click(button(AR_ALL['l6rs.ingest.tabMarkdown']!))
    await waitFor(() => expect(container.textContent).toContain(AR_ALL['l6rs.ingest.markdownText']))
    expect(container.textContent).toContain(AR_ALL['l6rs.ingest.import'])

    // None of the English originals is left.
    const text = container.textContent ?? ''
    for (const key of [
      'studyTab.incremental',
      'studyTab.sq3r',
      'studyTab.ledger',
      'read.next',
      'read.extractAuto',
      'sq3r.tagline',
      'sq3r.step.survey',
      'sq3r.step.review',
      'sq3r.closedBook',
      'sq3r.proceedReview',
      'sq3r.convert',
      'ingest.import',
      'ingest.tabFile',
      'ingest.tabUrl',
      'ingest.tabMarkdown',
      'ingest.customTitle',
      'ingest.priority',
      'ingest.articleUrl',
      'ingest.youtubeUrl',
      'ingest.markdownText',
    ]) {
      expect(text).not.toContain(EN_ALL[`l6rs.${key}`])
    }
    expect(text).not.toMatch(/l6rs\./)
  })

  it('the RV5t strings exist in both locales and the plurals cover every Arabic form', () => {
    const keys = Object.keys(EN_ALL).filter((k) => k.startsWith('l6rs.'))
    expect(keys.length).toBeGreaterThan(50)
    for (const k of keys) expect(AR_ALL[k], k).toBeTruthy()
    for (const k of keys.filter((x) => EN_ALL[x]!.includes(', plural,'))) {
      for (const form of ['one', 'two', 'few', 'many', 'other']) {
        expect(AR_ALL[k], `${k} ${form}`).toContain(`${form} {`)
      }
    }
  })

  it('a status or kind the catalog does not know reads as a word, never as its key', async () => {
    const sources = [
      {
        id: 9,
        title: 'Mystery Document',
        kind: 'scroll',
        status: 'archived',
        priority: 3,
        position: 40,
      },
      { id: 1, title: 'Known Source', kind: 'pdf', status: 'reading', priority: 2, position: 62 },
    ]
    const { container } = wrap(
      <ReadingLibraryPanel
        scope={{ query: '', kind: 'all', status: 'all' }}
        onScope={() => {}}
        sources={sources}
        activeId={null}
        onSelect={() => {}}
        pending={false}
        error={false}
        moreError={false}
        fetchingMore={false}
        hasMore={false}
        onMore={() => {}}
        onRetry={() => {}}
        onRefresh={() => {}}
      />,
    )
    await waitFor(() => expect(container.textContent).toContain('Mystery Document'))
    // Unknown kind and status fall back to the "other" word; known values keep their labels.
    const summary = Array.from(container.querySelectorAll('span')).find((s) =>
      s.textContent?.includes('40'),
    )
    expect(summary?.textContent).toContain(AR_ALL['l6x.kind.other'])
    expect(summary?.textContent).toContain(AR_ALL['l6x.status.other'])
    expect(container.textContent).toContain(AR_ALL['l6x.status.reading'])
    const text = container.textContent ?? ''
    expect(text).not.toContain('archived')
    expect(text).not.toContain('l6x.status.scroll')
    expect(text).not.toContain('l6x.kind.scroll')
    expect(text).not.toContain('l6x.status.archived')
    expect(text).not.toContain('l6x.kind.archived')
  })
})
