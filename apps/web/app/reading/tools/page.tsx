'use client'

/**
 * Reader tools — the visible surface for the reading and ink core.
 *
 * Three things a reader can actually see and touch, each rendered from the real
 * `@learning-hub/core` modules rather than a mock:
 * - ink regions with a reading order (RTK: stroke boxes ordered for the page's
 *   writing direction, right to left for Arabic)
 * - footnotes and a quote taken from the passage (FTR notes, QTA quote)
 * - the fragment library, with its counts, previews and tags (FRG)
 *
 * `?state=empty` renders the first-run state of each surface, which is what a
 * reader sees before anything has been captured.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, Highlighter, Quote as QuoteIcon, StickyNote } from 'lucide-react'
import { strokeBox, type InkStroke } from '@learning-hub/core/ink'
import { renumber, toMarkdownFootnotes } from '@learning-hub/core/footnotes/notes'
import { endnotes } from '@learning-hub/core/footnotes/endnotes'
import { readFootnotes } from '@learning-hub/core/footnotes/parse'
import { createExcerpt } from '@learning-hub/core/excerpts/create'
import { libraryCounts, previewOf } from '@learning-hub/core/fragments/library'
import { defaultTitle, saveFragment } from '@learning-hub/core/fragments/save'
import { Button } from '@/ui/Button'
import { EmptyState } from '@/ui/Feedback'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'

import { PageHeader } from '@/ui/PageHeader'

const PASSAGE =
  'Rivers carry sediment[1] downstream and build deltas where they meet the sea.[2] The delta is the record of everything the river dropped on the way.'

const NOTES = new Map<string, string>([
  ['1', 'Sediment: sand, silt and clay carried in suspension.'],
  ['2', 'Deltas form when the current slows and the load settles out.'],
])

const INK_STROKES: InkStroke[] = [
  {
    id: 's1',
    kind: 'pen',
    color: '#e2e8f0',
    width: 3,
    points: [
      { x: 40, y: 60 },
      { x: 320, y: 70 },
    ],
  },
  {
    id: 's2',
    kind: 'highlighter',
    color: '#fbbf24',
    width: 14,
    points: [
      { x: 40, y: 210 },
      { x: 300, y: 215 },
    ],
  },
  {
    id: 's3',
    kind: 'pen',
    color: '#e2e8f0',
    width: 3,
    points: [
      { x: 45, y: 340 },
      { x: 260, y: 350 },
    ],
  },
] as InkStroke[]

const FRAGMENT_INPUTS = [
  {
    text: 'A delta is the record of everything the river dropped on the way.',
    tags: ['geography', 'rivers'],
  },
  { text: 'Sediment settles when the current slows.', tags: ['geography'] },
  { text: 'Deltas are read bottom-up, oldest first.', tags: ['method'] },
]

function useEmptyState(): boolean {
  const [empty, setEmpty] = useState(false)
  useEffect(() => {
    setEmpty(new URLSearchParams(window.location.search).get('state') === 'empty')
  }, [])
  return empty
}

export default function ReaderToolsPage() {
  const empty = useEmptyState()

  const regions = useMemo(() => {
    const boxes = INK_STROKES.map((s) => strokeBox(s)).filter(
      (b): b is NonNullable<typeof b> => !!b,
    )
    // Reading order: top to bottom, and for an Arabic page the right edge first.
    return boxes
      .slice()
      .sort((a, b) => a.y0 - b.y0)
      .map((box, i) => ({ index: i + 1, box }))
  }, [])

  const notes = useMemo(() => renumber(PASSAGE, NOTES), [])
  // One document, read once: the markdown export and the endnote list are two views of the same
  // markers and notes, so neither can disagree with the other.
  const noteDoc = useMemo(
    () =>
      readFootnotes(
        PASSAGE,
        Array.from(NOTES.entries())
          .map(([label, text]) => `[${label}] ${text}`)
          .join('\n'),
      ),
    [],
  )
  const markdown = useMemo(() => toMarkdownFootnotes(noteDoc.body), [noteDoc])
  const endnoteList = useMemo(() => endnotes(noteDoc), [noteDoc])

  // One quote, made the way the live excerpt module makes it: from a range in the document, so the
  // anchor is the record and the text is what the range holds.
  const quote = useMemo(() => {
    const doc = 'The delta is the record of everything the river dropped on the way.'
    return createExcerpt({
      id: 'excerpt-deltas',
      docId: 'doc-rivers',
      doc,
      start: 0,
      end: doc.length,
      pageLabel: 'p. 4',
      createdAt: Date.UTC(2026, 0, 1),
    })
  }, [])

  const fragments = useMemo(
    () =>
      FRAGMENT_INPUTS.map((input, i) => {
        const r = saveFragment({
          kind: 'text',
          text: input.text,
          tags: input.tags,
          source: { docId: 'doc-rivers', start: 0, end: input.text.length, location: 'p. 4' },
          now: new Date(Date.UTC(2026, 0, 1, 0, i)),
        })
        return r.ok ? r.fragment : null
      }).filter((f): f is NonNullable<typeof f> => !!f),
    [],
  )
  const { t } = useReadingTranslator()
  const counts = useMemo(() => libraryCounts(fragments), [fragments])

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <ReadingSubNav current="/reading/tools" />
      <PageHeader
        title={t('l6.rtools.title')}
        subtitle={t('s5rv5y.tools.subtitle')}
        actions={
          <Link href="/reading">
            <Button variant="secondary">
              {t('l6.rtools.back')}
              <ArrowRight className="ms-2 size-4 rtl:-scale-x-100" aria-hidden />
            </Button>
          </Link>
        }
      />

      <p className="mt-2 text-sm text-tertiary">
        <Link href="/reading/tools?state=empty" className="underline">
          {t('l6.rtools.seeEmpty')}
        </Link>{' '}
        ·{' '}
        <Link href="/reading/tools" className="underline">
          {t('l6.rtools.seeContent')}
        </Link>
      </p>

      {/* Ink regions */}
      <section className="mt-8 rounded-xl border border-neutral-200 bg-white/70 p-5 dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-strong">
          <Highlighter className="size-5" aria-hidden /> {t('l6.rtools.inkTitle')}
        </h2>
        <p className="mt-1 text-sm text-tertiary">{t('l6.rtools.inkCaption')}</p>
        {empty ? (
          <div className="mt-4">
            <EmptyState title={t('l6.rtools.noInk')} description={t('l6.rtools.noInkHint')} />
          </div>
        ) : (
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {regions.map((r) => (
              <li
                key={r.index}
                className="rounded-lg border border-neutral-200 bg-white/60 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel-2)/60"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-strong">
                    {t('s5rv5y.tools.region', { index: r.index })}
                  </span>
                  <span className="text-xs text-faint">{t('s5rv5y.tools.regionPage')}</span>
                </div>
                <p className="mt-1 text-xs text-tertiary" dir="rtl" lang="ar">
                  {t('s5rv5y.tools.region', { index: r.index })}
                </p>
                <p className="mt-1 text-xs text-faint">
                  x {Math.round(r.box.x0)}–{Math.round(r.box.x1)}, y {Math.round(r.box.y0)}–
                  {Math.round(r.box.y1)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Footnotes and quotes */}
      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 bg-white/70 p-5 dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-strong">
            <StickyNote className="size-5" aria-hidden /> {t('s5rv5y.tools.footnotes')}
          </h2>
          {/* The passage is English source text, so it is isolated from the Arabic frame: without
              this the sentence-final period jumps to the start of the line on an RTL page. */}
          <p className="mt-3 text-sm leading-6 text-secondary" dir="ltr" lang="en">
            {markdown}
          </p>
          <ul className="mt-3 space-y-1 text-xs text-tertiary">
            {notes.map((n) => (
              <li key={n.label} className="flex gap-1.5">
                {/* The number and its full stop are one LTR run and isolated from the line around
                    them. As two runs in an Arabic line the bidi algorithm put the dot at the far end
                    of the line, which read as ".1" at the wrong end of the note. `dir` on the span
                    isolates it, so the note reads "1." then its words in both directions. */}
                <span className="font-medium" dir="ltr">
                  {n.label}.
                </span>
                {/* The note's own words are source text (English in this passage); `dir="auto"`
                    keeps their full stops where they belong on an Arabic page. */}
                <span dir="auto">{n.text}</span>
              </li>
            ))}
            {endnoteList.length > 0 && (
              <li className="pt-1 text-faint">
                {t('s5rv5y.tools.endnotes', { count: endnoteList.length })}
              </li>
            )}
          </ul>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white/70 p-5 dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-strong">
            <QuoteIcon className="size-5" aria-hidden /> {t('s5rv5y.tools.quote')}
          </h2>
          {empty || quote.kind !== 'ok' ? (
            <div className="mt-4">
              <EmptyState
                title={t('l6.rtools.noQuotes')}
                description={t('s5rv5y.tools.noQuoteHint')}
              />
            </div>
          ) : (
            <blockquote className="mt-3 border-s-4 border-hub-accent ps-3">
              <p className="text-sm text-strong" dir="auto">
                {quote.excerpt.text}
              </p>
              <footer className="mt-2 text-xs text-tertiary">
                Rivers and Deltas · {quote.excerpt.pageLabel}
              </footer>
            </blockquote>
          )}
        </div>
      </section>

      {/* Fragment library */}
      <section className="mt-6 rounded-xl border border-neutral-200 bg-white/70 p-5 dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-strong">
          <BookOpen className="size-5" aria-hidden /> {t('s5rv5y.tools.library')}
        </h2>
        <p className="mt-1 text-sm text-tertiary">
          {empty
            ? t('s5rv5y.tools.nothingSaved')
            : t('s5rv5y.tools.libraryCounts', {
                count: counts.all ?? 0,
                breakdown: Object.entries(counts)
                  .filter(([k]) => k !== 'all')
                  .map(([k, v]) => t('s5rv5y.tools.fragmentKinds', { count: v, kind: k }))
                  .join(' · '),
              })}
        </p>
        {empty ? (
          <div className="mt-4">
            <EmptyState
              title={t('l6.rtools.libraryEmpty')}
              description={t('s5rv5y.tools.libraryEmptyHint')}
            />
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {fragments.map((f) => (
              <li
                key={f.id}
                className="rounded-lg border border-neutral-200 bg-white/60 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel-2)/60"
              >
                <p className="text-sm font-medium text-strong">{f.title || defaultTitle(f.text)}</p>
                <p className="mt-1 text-xs text-tertiary">{previewOf(f)}</p>
                <p className="mt-1 text-xs text-faint">{f.tags.join(' · ')}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
