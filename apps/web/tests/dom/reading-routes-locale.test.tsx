/**
 * `/reading` and `/reading/studio` speak Arabic when the page language is `ar` (RV-5a, section 5 of #2065).
 *
 * The reading panels take their locale from `document.documentElement.lang` (`useReadingTranslator`),
 * not from the stored `language.locale` the scene page reads, so this test sets the document language.
 * The sweep harness loads pages from `file://`, drops a seeded locale and shoots English, so a sweep
 * frame is not an Arabic verdict; this is.
 *
 * Each case asserts three things against the real catalogs: the page chrome is the Arabic string, the
 * English string of the same key is gone from the tree, and no element is left whose whole text is an
 * English catalog value that has an Arabic counterpart (a literal that skipped the catalog shows up as
 * Latin text with no catalog key, which the last assertion lists by name).
 */
import React from 'react'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { CATALOGS, registerCatalog } from '@learning-hub/core/i18n'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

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
// The sweep's own transport stub: it has the whole surface and a fixture per reading route, so the
// pages mount with a shelf instead of crashing on an empty body.
//
// Resolved once, before any test imports a page, and handed to the factory synchronously (#4750).
// With the async factory this used to be, the stub's load was still in flight when the environment
// tore down in a multi-file run, and Vitest reported the leftover load as an unhandled
// `EnvironmentTeardownError` that turned a green run into exit 1.
const stubTransport = await import('../../render-preview/sweep/stub-transport-full')
vi.mock('@/lib/transport', () => stubTransport)

/** Fixture words (book titles, passages) are the reader's data, not interface copy. */
const FIXTURE_TEXT = readFileSync(
  resolve(WEB, 'render-preview/sweep/stub-transport-full.ts'),
  'utf8',
)

const lanes = Object.values(LANE_FILES)
const EN_ALL: Record<string, string> = Object.assign({}, ...lanes.map((l) => l.en))
const AR_ALL: Record<string, string> = Object.assign({}, ...lanes.map((l) => l.ar))
const en_studio = LANE_FILES['l6d-reading-studio']!.en

/**
 * Latin text still on `/reading` for an Arabic session. Mixed Arabic with a format name (PDF, EPUB,
 * Markdown, SQ3R) is correct and is listed only because the filter is by script. The rest are typed
 * into `app/reading/page.tsx` and `src/components/reading/ReadingLibraryPanel.tsx` instead of read
 * from a catalog; the three raw values (`paste`, `youtube`, `queued`, and the kind/status words in the
 * row summary) are database enum values shown as they are stored.
 */
const KNOWN_ENGLISH_LITERALS_ON_READING: string[] = [
  AR_ALL['l6.rpage.subtitle']!,
  EN_ALL['l6x.kind.pdf']!,
  EN_ALL['l6x.kind.epub']!,
  EN_ALL['l6u.export.markdown']!,
  '⁨PDF⁩ · ⁨62%⁩ · الأولوية ⁨2⁩ · ⁨قيد القراءة⁩',
  '⁨EPUB⁩ · ⁨18%⁩ · الأولوية ⁨1⁩ · ⁨غير مقروء⁩',
  '⁨The River and Its Delta⁩، لا تظليلات، حُذف في ⁨⁩، يمكن استعادته حتى ⁨⁩',
  '⁨Notes on Attention⁩، لا تظليلات، حُذف في ⁨⁩، يمكن استعادته حتى ⁨⁩',
  '⁨Two Columns, One Page⁩، لا تظليلات، حُذف في ⁨⁩، يمكن استعادته حتى ⁨⁩',
]

/**
 * Latin text still on `/reading/studio` for an Arabic session: acronyms inside Arabic copy are fine
 * (APA, MLA, CSV, the landmark names). Two are defects: an interpolated side word ("right") that is
 * the raw value, and two raw font-family values shown as option labels.
 */
const KNOWN_LATIN_ON_STUDIO: string[] = [
  AR_ALL['l6.cite.format.apaLike']!,
  AR_ALL['l6.cite.format.mlaLike']!,
  '(main)',
  '(complementary)',
  '(navigation)',
  AR_ALL['l6d.words.exportCsv']!,
]

const wrap = (Page: React.ComponentType) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <Page />
    </QueryClientProvider>,
  )

const ALL_TAGS = String.fromCharCode(42)

/** Text of every leaf element in the tree, trimmed. */
const leafTexts = (root: HTMLElement) =>
  Array.from(root.getElementsByTagName(ALL_TAGS))
    .filter((el) => el.children.length === 0)
    .map((el) => (el.textContent ?? '').trim())
    .filter(Boolean)

/** English catalog values that have a different Arabic value and still stand as a whole leaf. */
const englishLeft = (texts: string[]) => {
  const stale = new Set(
    Object.keys(EN_ALL)
      .filter((k) => AR_ALL[k] && AR_ALL[k] !== EN_ALL[k] && EN_ALL[k]!.length > 3)
      .map((k) => EN_ALL[k]!),
  )
  return texts.filter((t) => stale.has(t))
}

const latinOnly = (texts: string[]) =>
  texts.filter((t) => /[A-Za-z]{3,}/.test(t) && !FIXTURE_TEXT.includes(t))

describe('reading routes follow the page language', () => {
  beforeEach(() => {
    registerCatalog('ar', AR_ALL)
    registerCatalog('en', { ...CATALOGS.en, ...EN_ALL })
    document.documentElement.lang = 'ar'
    // `/reading` itself reads the stored locale; the reading panels read the document language.
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    document.documentElement.dir = 'rtl'
  })
  afterEach(() => {
    cleanup()
    document.documentElement.lang = ''
    document.documentElement.dir = ''
    window.localStorage.clear()
  })

  it('/reading/studio: chrome is Arabic', async () => {
    const Page = (await import('../../app/reading/studio/page')).default
    const { container } = wrap(Page)
    const arKeys = ['l6d.studio.back', 'l6d.studio.title', 'l6d.studio.description']
    // The studio lane has no Arabic file: report which of its chrome keys have an Arabic value.
    const missing = arKeys.filter((k) => !CATALOGS.ar[k])
    await waitFor(() =>
      expect(container.querySelector('[data-testid="reading-sub-nav"]')).not.toBeNull(),
    )
    expect(missing, 'studio chrome keys with no Arabic value').toEqual([])
    const texts = leafTexts(container)
    expect(texts.some((t) => t === CATALOGS.ar['l6d.studio.title'])).toBe(true)
    expect(texts.some((t) => t === en_studio['l6d.studio.title'])).toBe(false)
  })

  it('/reading/studio: no English catalog copy is left, and the Latin text still there is pinned', async () => {
    const Page = (await import('../../app/reading/studio/page')).default
    const { container } = wrap(Page)
    await waitFor(() =>
      expect(container.querySelector('[data-testid="reading-sub-nav"]')).not.toBeNull(),
    )
    const texts = leafTexts(container)
    // "English" is the option label for the English language, written in its own language on purpose
    // (AnnotationsPanel.tsx and WordsPanel.tsx, `<option value="en">`).
    const left = (xs: string[]) =>
      xs.filter((t) => t !== CATALOGS.en['settings.language.option.en'])
    expect(left(englishLeft(texts))).toEqual([])
    expect(left(latinOnly(texts))).toEqual(KNOWN_LATIN_ON_STUDIO)
  })

  it('/reading: catalog copy is Arabic, and the English literals still on the page are pinned', async () => {
    const Page = (await import('../../app/reading/page')).default
    const { container } = wrap(Page)
    await waitFor(() => expect(container.textContent).toContain('The River and Its Delta'))
    const texts = leafTexts(container)
    expect(texts).toContain(CATALOGS.ar['l6.rpage.title'])
    expect(texts).not.toContain(CATALOGS.en['l6.rpage.title'])
    // What is left after the RV-5l pass keyed the literals RV-5a found. The list is exact on purpose:
    // fixing a literal removes it from the page and this assertion then fails until the entry is deleted
    // here, which is how the fix is recorded. What remains is Latin that belongs inside an Arabic
    // sentence (PDF, EPUB, Markdown, SQ3R, the percent and priority figures), not English copy.
    expect(latinOnly(texts)).toEqual(KNOWN_ENGLISH_LITERALS_ON_READING)
  })

  it('/reading: the empty deleted-sources state is Arabic (RV5u)', async () => {
    // The sweep stub answers `/api/reading/trash` with the shelf, so the panel always has rows there;
    // an empty trash needs its own answer, handed in through the stub's fixture hook.
    const hook = globalThis as { __sweepFixtures?: Record<string, unknown> }
    hook.__sweepFixtures = { '/api/reading/trash': { sources: [] } }
    try {
      const Page = (await import('../../app/reading/page')).default
      const { container } = wrap(Page)
      await waitFor(() => expect(container.textContent).toContain(AR_ALL['l6.sourceTrash.empty']!))
      const texts = leafTexts(container)
      expect(texts).toContain(AR_ALL['l6.sourceTrash.empty'])
      expect(texts).not.toContain(EN_ALL['l6.sourceTrash.empty'])
    } finally {
      delete hook.__sweepFixtures
    }
  })
})

// The reading page's appearance hook loads ThemeSync on demand with a fire-and-forget
// `void import('@/components/ThemeSync')` (`src/components/reading/use-reading-appearance.ts:77-79`,
// deferred on purpose because ThemeSync carries the query client and the core barrel). Resolving it
// once here keeps that load from still being in flight when this file's environment tears down,
// which Vitest reports as an unhandled `EnvironmentTeardownError` and an exit code of 1 on an
// otherwise green run (#4750). The fix belongs in the harness: the production graph is correct.
beforeAll(async () => {
  await import('@/components/ThemeSync')
})
