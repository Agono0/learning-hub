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
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, BookOpen, List, Settings2, X } from 'lucide-react'
import {
  applyType,
  createTranslator,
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
// The font list is only reachable by subpath: the package barrel does not re-export it, and a barrel import of a name
// that is not there fails the Next build of this page rather than falling back to anything.
import { ARABIC_FONTS } from '@learning-hub/core/reading/arabic-fonts'
import { FixedLayoutSpread } from '@/components/reading/FixedLayoutSpread'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, PageHeader, Sheet } from '@/ui'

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
  pages: { ordinal: number; href: string; byteLength: number; mediaType: string; text: string | null }[]
}

const SIZE_STEPS = [0, 1, 2, 3, 4, 5]

/** A fixed book shows two finished pages at once, so a turn is two pages, not one. */
const PAGES_PER_SPREAD = 2

/** The locale the app is rendering in, read once on the client so the reader speaks the interface's language. */
function useTranslator() {
  const [locale, setLocale] = useState('en')
  useEffect(() => {
    const lang = document.documentElement.lang
    if (lang) setLocale(lang)
  }, [])
  return useMemo(() => createTranslator(locale).t, [locale])
}

export function ReaderBook({ sourceId }: { sourceId: number }) {
  const t = useTranslator()
  const bookQuery = useQuery({
    queryKey: ['reading-book', sourceId],
    queryFn: () => apiGet<ReaderBookPayload>(`/api/reading/${sourceId}/book`),
  })

  const [ordinal, setOrdinal] = useState(0)
  const [resumed, setResumed] = useState(false)
  const [tocOpen, setTocOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState<ReaderSettings | null>(null)
  const [directionPreference, setDirectionPreference] = useState<DirectionPreference>('auto')
  const dragStart = useRef<number | null>(null)

  const payload = bookQuery.data
  const book = payload?.book

  // A fixed book has no chapters to reflow: its unit is the page, and the page list is the whole of it.
  const fixed = payload?.layout === 'fixed'
  const fixedPages = useMemo<FixedPage[]>(
    () => (payload?.pages ?? []).map((page) => ({ index: page.ordinal, href: page.href, text: page.text })),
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
      const next = fixed ? turnFrom(count, ordinal, action, PAGES_PER_SPREAD) : action === 'next' ? ordinal + 1 : ordinal - 1
      if (next === null || next < 0 || next >= count) return
      setOrdinal(next)
      savePosition.mutate({ ordinal: next, charOffset: 0 })
    },
    [ordinal, count, fixed, savePosition],
  )

  // Keyboard: the arrow that points at the next page is the one that goes there.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (settingsOpen || tocOpen) return
      const target = event.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      const action = turnForKey(direction, event.key as TurnKey)
      if (!action) return
      event.preventDefault()
      go(action)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [direction, go, settingsOpen, tocOpen])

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

  const prevEdge = turnEdge(direction, 'prev')
  const nextEdge = turnEdge(direction, 'next')
  const percent = count ? Math.round(((ordinal + 1) / count) * 1000) / 10 : 0

  const turnButton = (action: TurnAction) => {
    const disabled = action === 'next' ? ordinal >= count - 1 : ordinal <= 0
    const label = action === 'next' ? t('l6.reader.next') : t('l6.reader.previous')
    const Icon = (action === 'next' ? nextEdge : prevEdge) === 'left' ? ArrowLeft : ArrowRight
    return (
      <button
        type="button"
        className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-sm disabled:opacity-40"
        onClick={() => go(action)}
        disabled={disabled}
        aria-label={label}
      >
        {action === 'prev' ? <Icon className="h-4 w-4" /> : null}
        <span className="hidden sm:inline">{label}</span>
        {action === 'next' ? <Icon className="h-4 w-4" /> : null}
      </button>
    )
  }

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
            <Badge>{direction === 'rtl' ? t('l6.reader.direction.rtl') : t('l6.reader.direction.ltr')}</Badge>
            <Button variant="ghost" className="text-sm" onClick={() => setTocOpen(true)}>
              <List className="h-4 w-4" /> {t('l6.reader.contents')}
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
            direction: direction === 'rtl' ? t('l6.reader.direction.rtl') : t('l6.reader.direction.ltr'),
            spreadSingle: t('l6.reader.spread.single'),
            spreadDouble: t('l6.reader.spread.double'),
            pageFirst: t('l6.reader.page.first'),
            pageSecond: t('l6.reader.page.second'),
            pageAlone: t('l6.reader.page.alone'),
            pageAlt: (number) => t('l6.reader.pageNumber', { number }),
          }}
        />
      ) : (
      <div className="panel" dir={direction} data-reader-direction={direction}>
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-secondary">
          <span>
            {chapter ? chapter.title : ''}
          </span>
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
            if (line.kind === 'blank') return <div key={index} className="h-[0.9em]" aria-hidden />
            if (line.kind === 'heading') {
              const Tag = line.level === 1 ? 'h2' : line.level === 2 ? 'h3' : 'h4'
              return (
                <Tag key={index} className="mt-6 mb-2 font-bold text-strong" style={{ fontSize: '1.25em' }}>
                  {line.runs.map((run, runIndex) => (
                    <span key={runIndex} dir={run.dir}>
                      {run.text}
                    </span>
                  ))}
                </Tag>
              )
            }
            return (
              <p key={index} className="my-2">
                {line.runs.map((run, runIndex) => (
                  <span key={runIndex} dir={run.dir} data-run={run.kind}>
                    {run.text}
                  </span>
                ))}
              </p>
            )
          })}
          {type.noticeKey && (
            <p className="mt-4 text-xs text-secondary" role="note">
              {t(type.noticeKey)}
            </p>
          )}
        </article>

        {/* The forward control sits on the edge the book turns toward: the left in an RTL book, the right in an LTR one.
            The container carries the book's direction, so its first child lands on the START edge; source order is
            previous then next, which puts the forward control at the end edge in both directions. */}
        <div
          className="mt-6 flex items-center justify-between border-t border-black/5 pt-3 dark:border-white/10"
          data-prev-edge={prevEdge}
          data-next-edge={nextEdge}
        >
          {turnButton('prev')}
          {turnButton('next')}
        </div>
      </div>
      )}

      <Sheet open={tocOpen} onClose={() => setTocOpen(false)} title={t('l6.reader.contents')} dir={direction}>
        {fixed ? (
          <ol className="space-y-1">
            {fixedPages.map((page) => (
              <li key={page.index}>
                <button
                  type="button"
                  className={`w-full rounded px-2 py-1.5 text-start text-sm ${
                    page.index === ordinal ? 'bg-black/5 font-semibold dark:bg-white/10' : ''
                  }`}
                  onClick={() => {
                    setOrdinal(page.index)
                    setTocOpen(false)
                    savePosition.mutate({ ordinal: page.index, charOffset: 0 })
                  }}
                >
                  {t('l6.reader.pageNumber', { number: page.index + 1 })}
                </button>
              </li>
            ))}
          </ol>
        ) : (
        <ol className="space-y-1">
          {book.toc.map((entry) => (
            <li key={entry.ordinal} style={{ paddingInlineStart: `${entry.depth * 12}px` }}>
              <button
                type="button"
                className={`w-full rounded px-2 py-1.5 text-start text-sm ${
                  entry.ordinal === ordinal ? 'bg-black/5 font-semibold dark:bg-white/10' : ''
                }`}
                onClick={() => {
                  setOrdinal(entry.ordinal)
                  setTocOpen(false)
                  savePosition.mutate({ ordinal: entry.ordinal, charOffset: 0 })
                }}
              >
                {entry.title}
              </button>
            </li>
          ))}
        </ol>
        )}
      </Sheet>

      <Sheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title={t('l6.reader.settings')}>
        <div className="space-y-4 text-sm">
          {fixed && <p className="text-xs text-secondary">{t('l6.reader.fixedNote')}</p>}
          {!fixed && (
          <>
          <label className="block">
            {t('l6.reader.font')}
            <select
              className="input mt-1 w-full"
              value={settings?.fontId ?? type.font.id}
              onChange={(event) => saveSettings.mutate({ fontId: event.target.value })}
            >
              {ARABIC_FONTS.map((font) => (
                <option key={font.id} value={font.id}>
                  {t(font.labelKey)}
                </option>
              ))}
            </select>
          </label>

          <div>
            <div className="label mb-1">{t('l6.reader.size')}</div>
            <div className="flex flex-wrap gap-1">
              {SIZE_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  className={`btn-ghost px-3 py-1 text-sm ${settings?.sizeLevel === step ? 'font-bold underline' : ''}`}
                  onClick={() => saveSettings.mutate({ sizeLevel: step })}
                  aria-pressed={settings?.sizeLevel === step}
                >
                  {step + 1}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            {t('l6.reader.lineHeight', { value: (settings?.lineHeight ?? 1.7).toFixed(1) })}
            <input
              className="mt-1 w-full"
              type="range"
              min={1.4}
              max={2.2}
              step={0.1}
              value={settings?.lineHeight ?? 1.7}
              onChange={(event) => saveSettings.mutate({ lineHeight: Number(event.target.value) })}
            />
          </label>
          </>
          )}

          <div>
            <div className="label mb-1">{t('l6.reader.direction')}</div>
            <div className="flex flex-wrap gap-1">
              {(['auto', 'rtl', 'ltr'] as const).map((preference) => (
                <button
                  key={preference}
                  type="button"
                  className={`btn-ghost px-3 py-1 text-sm ${
                    directionPreference === preference ? 'font-bold underline' : ''
                  }`}
                  aria-pressed={directionPreference === preference}
                  onClick={() => {
                    setDirectionPreference(preference)
                    saveDirection.mutate(preference)
                  }}
                >
                  {t(`l6.reader.directionChoice.${preference}`)}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-secondary">{t('l6.reader.directionNote')}</p>
          </div>

          <p className="text-xs text-secondary">{t('l6.reader.savedEverywhere')}</p>
        </div>
      </Sheet>

      <Link className="inline-flex items-center gap-1 text-sm underline" href="/reading">
        <X className="h-3.5 w-3.5" /> {t('l6.reader.backToLibrary')}
      </Link>
    </div>
  )
}
