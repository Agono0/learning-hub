'use client'

/**
 * The book reader (18/25 EPB-002, 18/30 RDM-005/006, 18/37 VRT-001..005).
 *
 * What a person gets: an imported EPUB opened as a book, with its own spine and table of contents, laid out in the
 * direction the book is written in. An Arabic book opens right to left, the forward control sits on the left, the left
 * arrow goes forward and a rightward drag turns the page, the way the paper moves. Each line is cut into bidi runs so a
 * number or a Latin name inside an Arabic sentence keeps its own direction instead of reversing or jumping to the other
 * end. The reader can set the font, the size, the line height and the direction, and the place they left off is saved
 * per book, not per screen size.
 *
 * The page is not a scroll of one long string: chapters come from the server one at a time, so a long book opens at the
 * page the reader left off rather than loading everything first.
 */
import Link from 'next/link'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { BookOpen, List, Search, Settings2, X } from 'lucide-react'
import {
  applyType,
  locateInLines,
  markRun,
  pageStyle,
  renderChapter,
  swipeTurn,
  turnEdge,
  turnForKey,
  turnFrom,
  DEFAULT_READER_SETTINGS,
  type Book,
  type DirectionPreference,
  type FixedPage,
  type ReaderSettings,
  type TurnAction,
  type TurnKey,
} from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, PageHeader } from '@/ui'
import { ARABIC_FONTS } from '@learning-hub/core/reading/arabic-fonts'
import { imageOnlyNotice } from '@learning-hub/core/reading/epub-fixed'
import { ReaderSearchSheet } from '@/components/reading/ReaderSearchSheet'
import { useTranslator } from '@/lib/use-translator'
import { FixedLayoutSpread } from '@/components/reading/FixedLayoutSpread'
import {
  ReaderContentsSheet,
  ReaderSettingsSheet,
  ReaderTurnControls,
} from '@/components/reading/ReaderChrome'

interface ReaderBookPayload {
  sourceId: number
  book: Book & {
    direction: 'rtl' | 'ltr'
    detectedDirection: 'rtl' | 'ltr'
    directionPreference: DirectionPreference
  }
  position: {
    ordinal: number
    charOffset: number
    percent: number
    device: string | null
    updatedAt: string
  } | null
  settings: ReaderSettings
  /** `fixed` is a book of finished pages: it is drawn as a spread, never reflowed. */
  layout: 'reflow' | 'fixed'
  pages: {
    ordinal: number
    href: string
    byteLength: number
    mediaType: string
    text: string | null
  }[]
}

/** A fixed book shows two finished pages at once, so a turn is two pages, not one. */
const PAGES_PER_SPREAD = 2

export function ReaderBook({ sourceId }: { sourceId: number }) {
  const t = useTranslator()
  const bookQuery = useQuery({
    queryKey: ['reading-book', sourceId],
    queryFn: () => apiGet<ReaderBookPayload>(`/api/reading/${sourceId}/book`),
  })

  const [ordinal, setOrdinal] = useState(0)
  const [resumed, setResumed] = useState(false)
  const [tocOpen, setTocOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  /** A search hit the reader was sent to: the chapter it is in, and where in that chapter's drawn text. */
  const [searchTarget, setSearchTarget] = useState<{ ordinal: number; start: number; end: number } | null>(null)
  const hitRef = useRef<HTMLElement | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState<ReaderSettings | null>(null)
  const [directionPreference, setDirectionPreference] = useState<DirectionPreference>('auto')
  const dragStart = useRef<number | null>(null)

  const payload = bookQuery.data
  const book = payload?.book

  // A fixed book has no chapters to reflow: its unit is the page, and the page list is the whole of it.
  const fixed = payload?.layout === 'fixed'
  const fixedPages = useMemo<FixedPage[]>(
    () =>
      (payload?.pages ?? []).map((page) => ({
        index: page.ordinal,
        href: page.href,
        text: page.text,
      })),
    [payload?.pages],
  )
  /** How many turns the book has: chapters in a reflowed book, pages in a fixed one. */
  const count = fixed ? fixedPages.length : (book?.chapters.length ?? 0)

  // Open where the reader left off, once. A resumed book says so instead of silently jumping.
  useEffect(() => {
    if (!payload || resumed) return
    const stored = payload.position
    if (stored && !(stored.ordinal === 0 && stored.charOffset === 0)) {
      setOrdinal(stored.ordinal)
      setResumed(true)
    }
    if (!settings) setSettings(payload.settings)
    setDirectionPreference(payload.book.directionPreference)
  }, [payload, resumed, settings])

  const direction = book?.direction ?? 'ltr'
  const chapter = book?.chapters[ordinal] ?? null
  const type = useMemo(
    () => applyType(settings ?? payload?.settings ?? DEFAULT_READER_SETTINGS, direction),
    [settings, payload?.settings, direction],
  )
  const lines = useMemo(
    () => (chapter ? renderChapter(chapter.markdown, direction) : []),
    [chapter, direction],
  )
  // Where the search hit sits among the drawn lines, so the match can be marked in the text and scrolled to.
  const hitPlace = useMemo(
    () =>
      searchTarget && searchTarget.ordinal === ordinal
        ? locateInLines(lines, searchTarget.start, searchTarget.end)
        : null,
    [searchTarget, ordinal, lines],
  )
  useEffect(() => {
    if (hitPlace) hitRef.current?.scrollIntoView?.({ block: 'center' })
  }, [hitPlace])

  /** A line's runs as spans, with the search hit wrapped in a mark and the rest of the text untouched. */
  const drawRuns = (line: (typeof lines)[number], index: number) => {
    let offset = 0
    return line.runs.map((run, runIndex) => {
      const runStart = offset
      offset += run.text.length
      const pieces =
        hitPlace && hitPlace.line === index
          ? markRun(run.text, runStart, hitPlace.start, hitPlace.end)
          : [{ text: run.text, marked: false }]
      return (
        <span key={runIndex} dir={run.dir} data-run={run.kind}>
          {pieces.map((piece, pieceIndex) =>
            piece.marked ? (
              <mark
                key={pieceIndex}
                ref={(node) => {
                  // The first mark of the hit is what the page scrolls to; a hit that spans runs has more than one.
                  if (node && !hitRef.current?.isConnected) hitRef.current = node
                }}
                className="rounded bg-yellow-200 px-0.5 text-inherit dark:bg-yellow-700/50"
                data-search-hit
              >
                {piece.text}
              </mark>
            ) : (
              piece.text
            ),
          )}
        </span>
      )
    })
  }

  const savePosition = useMutation({
    mutationFn: (stop: { ordinal: number; charOffset: number }) =>
      apiSend(`/api/reading/${sourceId}/position`, 'PUT', {
        ...stop,
        device: typeof navigator === 'undefined' ? undefined : 'web',
      }),
  })

  const saveSettings = useMutation({
    mutationFn: (change: Partial<ReaderSettings>) =>
      apiSend<{ settings: ReaderSettings }>('/api/reading/prefs', 'PUT', change),
    onSuccess: (data) => setSettings(data.settings),
  })

  const saveDirection = useMutation({
    mutationFn: (preference: DirectionPreference) =>
      apiSend(`/api/reading/${sourceId}/book`, 'PATCH', { direction: preference }),
    onSuccess: () => void bookQuery.refetch(),
  })

  const go = useCallback(
    (action: TurnAction) => {
      // A fixed book turns a spread at a time: two finished pages are what is on screen, so one turn is both of them.
      // A reflowed book turns one chapter at a time.
      const next = fixed
        ? turnFrom(count, ordinal, action, PAGES_PER_SPREAD)
        : action === 'next'
          ? ordinal + 1
          : ordinal - 1
      if (next === null || next < 0 || next >= count) return
      setOrdinal(next)
      setSearchTarget(null)
      savePosition.mutate({ ordinal: next, charOffset: 0 })
    },
    [ordinal, count, fixed, savePosition],
  )

  // Keyboard: the arrow that points at the next page is the one that goes there.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (settingsOpen || tocOpen || searchOpen) return
      const target = event.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      const action = turnForKey(direction, event.key as TurnKey)
      if (!action) return
      event.preventDefault()
      go(action)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [direction, go, settingsOpen, tocOpen, searchOpen])

  const onPointerDown = (event: ReactPointerEvent) => {
    dragStart.current = event.clientX
  }
  const onPointerUp = (event: ReactPointerEvent) => {
    if (dragStart.current === null) return
    const dx = event.clientX - dragStart.current
    dragStart.current = null
    const action = swipeTurn(direction, dx)
    if (action) go(action)
  }

  if (bookQuery.isPending) return <p role="status">{t('l6.reader.loading')}</p>
  if (bookQuery.isError || !book) {
    return (
      <div role="alert" className="panel">
        <p>{t('l6.reader.notBook')}</p>
        <Link className="underline" href="/reading">
          {t('l6.reader.backToLibrary')}
        </Link>
      </div>
    )
  }

  const percent = count ? Math.round(((ordinal + 1) / count) * 1000) / 10 : 0

  return (
    <div className="space-y-4">
      <PageHeader
        icon={<BookOpen className="h-6 w-6" />}
        title={book.title}
        subtitle={
          book.author
            ? `${book.author} · ${t(fixed ? 'l6.reader.pageCount' : 'l6.reader.chapterCount', { count })}`
            : t(fixed ? 'l6.reader.pageCount' : 'l6.reader.chapterCount', { count })
        }
        actions={
          <>
            <Badge>
              {direction === 'rtl' ? t('l6.reader.direction.rtl') : t('l6.reader.direction.ltr')}
            </Badge>
            <Button variant="ghost" className="text-sm" onClick={() => setTocOpen(true)}>
              <List className="h-4 w-4" /> {t('l6.reader.contents')}
            </Button>
            <Button variant="ghost" className="text-sm" onClick={() => setSearchOpen(true)}>
              <Search className="h-4 w-4" /> {t('l6.reader.search.title')}
            </Button>
            <Button variant="ghost" className="text-sm" onClick={() => setSettingsOpen(true)}>
              <Settings2 className="h-4 w-4" /> {t('l6.reader.settings')}
            </Button>
          </>
        }
      />

      {resumed && (
        <p className="text-xs text-secondary" role="note">
          {t('l6.reader.resumed')}
        </p>
      )}

      {fixed && imageOnlyNotice(fixedPages.some((page) => Boolean(page.text))) && (
        <p role="note" className="panel text-sm text-secondary" data-image-only-notice>
          {t('l6.epub.noText')}
        </p>
      )}

      {fixed ? (
        <FixedLayoutSpread
          title={book.title}
          pages={fixedPages}
          index={ordinal}
          direction={direction}
          srcFor={(page) => `/api/reading/${sourceId}/page/${page.index}`}
          onTurn={go}
          pagesPerSpread={PAGES_PER_SPREAD}
          showHeader={false}
          labels={{
            next: t('l6.reader.next'),
            previous: t('l6.reader.previous'),
            contents: t('l6.reader.contents'),
            settings: t('l6.reader.settings'),
            direction:
              direction === 'rtl' ? t('l6.reader.direction.rtl') : t('l6.reader.direction.ltr'),
            spreadSingle: t('l6.reader.spread.single'),
            spreadDouble: t('l6.reader.spread.double'),
            pageFirst: t('l6.reader.page.first'),
            pageSecond: t('l6.reader.page.second'),
            pageAlone: t('l6.reader.page.alone'),
            pageAlt: (number) => t('l6.reader.pageNumber', { number }),
            zoomReset: t('l6.reader.zoom.reset'),
            zoomLevel: (percent) => t('l6.reader.zoom.level', { percent }),
          }}
        />
      ) : (
        <div className="panel" dir={direction} data-reader-direction={direction}>
          <div className="mb-3 flex items-center justify-between gap-2 text-xs text-secondary">
            <span>{chapter ? chapter.title : ''}</span>
            <span>{t('l6.reader.percent', { percent })}</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded bg-black/10 dark:bg-white/10">
            <div
              className="h-full rounded bg-ac-text/70 transition-[width]"
              style={{ width: `${percent}%` }}
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>

          <article
            className="mx-auto mt-5 max-w-[68ch]"
            style={pageStyle(type)}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            data-font={type.font.id}
          >
            {lines.map((line, index) => {
              if (line.kind === 'blank')
                return <div key={index} className="h-[0.9em]" aria-hidden />
              if (line.kind === 'heading') {
                const Tag = line.level === 1 ? 'h2' : line.level === 2 ? 'h3' : 'h4'
                return (
                  <Tag
                    key={index}
                    className="mt-6 mb-2 font-bold text-strong"
                    style={{ fontSize: '1.25em' }}
                  >
                    {drawRuns(line, index)}
                  </Tag>
                )
              }
              return (
                <p key={index} className="my-2">
                  {drawRuns(line, index)}
                </p>
              )
            })}
            {type.noticeKey && (
              <p className="mt-4 text-xs text-secondary" role="note">
                {t(type.noticeKey)}
              </p>
            )}
          </article>

          <ReaderTurnControls
            direction={direction}
            canPrevious={ordinal > 0}
            canNext={ordinal < count - 1}
            labels={{ next: t('l6.reader.next'), previous: t('l6.reader.previous') }}
            onTurn={go}
          />
        </div>
      )}

      <ReaderContentsSheet
        open={tocOpen}
        onClose={() => setTocOpen(false)}
        direction={direction}
        entries={
          fixed
            ? fixedPages.map((page) => ({
                ordinal: page.index,
                title: t('l6.reader.pageNumber', { number: page.index + 1 }),
                depth: 0,
              }))
            : book.toc
        }
        currentOrdinal={ordinal}
        onJump={(target) => {
          setOrdinal(target)
          setTocOpen(false)
          savePosition.mutate({ ordinal: target, charOffset: 0 })
        }}
        labels={{ title: t('l6.reader.contents') }}
      />

      <ReaderSearchSheet
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        direction={direction}
        sourceId={sourceId}
        fixed={fixed}
        onJump={(target, hit) => {
          setOrdinal(target)
          // A page image has no text to mark; only a reflowed chapter carries the hit forward.
          setSearchTarget(!fixed && hit ? { ordinal: target, ...hit } : null)
          setSearchOpen(false)
          savePosition.mutate({ ordinal: target, charOffset: hit && !fixed ? hit.start : 0 })
        }}
        labels={{
          title: t('l6.reader.search.title'),
          placeholder: t('l6.reader.search.placeholder'),
          hint: t('l6.reader.search.hint'),
          loading: t('l6.reader.search.loading'),
          error: t('l6.reader.search.error'),
          retry: t('l6.reader.search.retry'),
          empty: t('l6.reader.search.empty'),
          count: (count) => t('l6.reader.search.count', { count }),
          truncated: t('l6.reader.search.truncated'),
          page: (number) => t('l6.reader.pageNumber', { number }),
        }}
      />

      <ReaderSettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        direction={direction}
        settings={settings ?? payload.settings}
        directionPreference={directionPreference}
        typeControls={!fixed}
        note={fixed ? t('l6.reader.fixedNote') : undefined}
        fonts={ARABIC_FONTS.map((font) => ({ id: font.id, label: t(font.labelKey) }))}
        onFont={(fontId) => saveSettings.mutate({ fontId })}
        onSize={(sizeLevel) => saveSettings.mutate({ sizeLevel })}
        onLineHeight={(lineHeight) => saveSettings.mutate({ lineHeight })}
        onDirection={(preference) => {
          setDirectionPreference(preference)
          saveDirection.mutate(preference)
        }}
        labels={{
          title: t('l6.reader.settings'),
          font: t('l6.reader.font'),
          size: t('l6.reader.size'),
          lineHeight: (value) => t('l6.reader.lineHeight', { value }),
          direction: t('l6.reader.direction'),
          directionChoices: {
            auto: t('l6.reader.directionChoice.auto'),
            rtl: t('l6.reader.directionChoice.rtl'),
            ltr: t('l6.reader.directionChoice.ltr'),
          },
          directionNote: t('l6.reader.directionNote'),
          // A fixed book has no font, size or spacing of its own to save, so it does not promise them.
          savedEverywhere: t(
            fixed ? 'l6.reader.savedEverywhereFixed' : 'l6.reader.savedEverywhere',
          ),
        }}
      />

      <Link className="inline-flex items-center gap-1 text-sm underline" href="/reading">
        <X className="h-3.5 w-3.5" /> {t('l6.reader.backToLibrary')}
      </Link>
    </div>
  )
}
