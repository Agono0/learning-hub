'use client'

/**
 * The book reader (18/25 EPB-002, 18/30 RDM-005/006, 18/37 VRT-001..005, 18/42 PTN-001/004/007/008).
 *
 * What a person gets: an imported EPUB opened as a book, with its own spine and table of contents, laid out in the
 * direction the book is written in. An Arabic book opens right to left, the forward control sits on the left, the left
 * arrow goes forward and a rightward drag turns the page, the way the paper moves. Each line is cut into bidi runs so a
 * number or a Latin name inside an Arabic sentence keeps its own direction instead of reversing or jumping to the other
 * end. The reader can set the font, the size, the line height and the direction, and the place they left off is saved
 * per book, not per screen size.
 *
 * How the document moves is the reader's choice and lives in one place (`reading/cockpit`): continuous scroll, one
 * page at a time, or two pages side by side on a wide screen; auto scroll that stops the moment the page is touched;
 * the screen staying on while they read; focus; and full screen with its way out always reachable. Switching between
 * them keeps the place, so changing your mind costs nothing.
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
  createTranslator,
  imageOnlyNotice,
  pageStyle,
  renderChapter,
  swipeTurn,
  turnForKey,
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
import {
  INITIAL_COCKPIT,
  autoScrollLine,
  beginFocus,
  chromeVisible,
  endFocus,
  exitLabelKey,
  focusTick,
  handleCockpitKey,
  interruptAutoScroll,
  keepAwakeLine,
  notifyWhileFocused,
  readCockpit,
  readerPadding,
  setAutoScrollSpeed,
  setFlow,
  setKeepAwake,
  storedCockpit,
  tapInFullscreen,
  tickAutoScroll,
  toggleAutoScroll,
  turnStep,
  enterReaderFullscreen,
  leaveReaderFullscreen,
  type CockpitState,
} from '@learning-hub/core/reading/cockpit'
import { PAGE_FLOW_MODES, type PageFlowMode } from '@learning-hub/core/reading/flow'
import { ReaderCockpit } from '@/components/reading/ReaderCockpit'
import {
  ReaderContentsSheet,
  ReaderSettingsSheet,
  ReaderTurnControls,
} from '@/components/reading/ReaderChrome'
import { FixedLayoutSpread } from '@/components/reading/FixedLayoutSpread'
import { ReaderSearchSheet } from '@/components/reading/ReaderSearchSheet'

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
  /** The page list of a fixed book, in reading order, without the image bytes. */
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

/** The event the app raises when it has something to tell the reader (a failed save, a finished sync).
 *  While a focus session is on, these are held and counted rather than shown. */
const NOTICE_EVENT = 'lh-notification'

/** The locale the app is rendering in, read once on the client so the reader speaks the interface's language. */
function useTranslator() {
  const [locale, setLocale] = useState('en')
  useEffect(() => {
    const lang = document.documentElement.lang
    if (lang) setLocale(lang)
  }, [])
  return useMemo(() => createTranslator(locale).t, [locale])
}

/** The stored cockpit for one book, read once on the client. */
function useCockpit(sourceId: number) {
  const [cockpit, setCockpit] = useState<CockpitState>(INITIAL_COCKPIT)
  const key = `reading.cockpit.${sourceId}`
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key)
      setCockpit(readCockpit(raw === null ? null : JSON.parse(raw)))
    } catch {
      setCockpit(INITIAL_COCKPIT)
    }
  }, [key])
  const update = useCallback(
    (next: CockpitState) => {
      setCockpit(next)
      try {
        window.localStorage.setItem(key, JSON.stringify(storedCockpit(next)))
      } catch {
        // A reader with storage turned off still gets the controls; they just do not persist.
      }
    },
    [key],
  )
  return [cockpit, update] as const
}

/**
 * The platform's safe-area insets, measured once from `env(safe-area-inset-*)` on a throwaway element.
 * A notched phone in full screen needs them; a browser reports zero and nothing changes.
 */
function useSafeAreaInsets() {
  const [insets, setInsets] = useState({ top: 0, right: 0, bottom: 0, left: 0 })
  useEffect(() => {
    const probe = document.createElement('div')
    probe.style.cssText =
      'position:fixed;top:0;inset-inline-start:0;width:0;height:0;pointer-events:none;' +
      'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
    document.body.appendChild(probe)
    const style = window.getComputedStyle(probe)
    setInsets({
      top: Number.parseFloat(style.paddingTop) || 0,
      right: Number.parseFloat(style.paddingRight) || 0,
      bottom: Number.parseFloat(style.paddingBottom) || 0,
      left: Number.parseFloat(style.paddingLeft) || 0,
    })
    probe.remove()
  }, [])
  return insets
}

/** True while the viewport is wide enough for a spread; pagesPerView decides what that means. */
function useViewportWidth() {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const read = () => setWidth(window.innerWidth)
    read()
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  return width
}

interface WakeLockSentinelLike {
  release: () => Promise<void>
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
  const [searchOpen, setSearchOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState<ReaderSettings | null>(null)
  const [directionPreference, setDirectionPreference] = useState<DirectionPreference>('auto')
  const [cockpit, setCockpit] = useCockpit(sourceId)
  const [heldNotice, setHeldNotice] = useState<string | null>(null)
  const [scrollPercent, setScrollPercent] = useState(0)
  const [lastTouchAt, setLastTouchAt] = useState(() => Date.now())
  const dragStart = useRef<number | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const surfaceRef = useRef<HTMLDivElement | null>(null)
  const wakeLock = useRef<WakeLockSentinelLike | null>(null)
  const width = useViewportWidth()
  const insets = useSafeAreaInsets()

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
  const type = useMemo(
    () => applyType(settings ?? payload?.settings ?? DEFAULT_READER_SETTINGS, direction),
    [settings, payload?.settings, direction],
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

  // What the cockpit says about the screen staying on: the reader asked for it, they are in front of
  // the page, and the last touch was recent. The reason is shown, not implied.
  const keepAwake = keepAwakeLine({
    enabled: cockpit.keepAwakeEnabled,
    foreground: typeof document === 'undefined' ? true : !document.hidden,
    idleMs: Date.now() - lastTouchAt,
  })

  // The screen staying on: a wake lock held only while it should be, released on leave and on idle.
  useEffect(() => {
    let cancelled = false
    const api = (
      navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> }
      }
    ).wakeLock
    const release = () => {
      const held = wakeLock.current
      wakeLock.current = null
      if (held) void held.release().catch(() => undefined)
    }
    if (!keepAwake.active || !api) {
      release()
      return
    }
    void api
      .request('screen')
      .then((sentinel) => {
        if (cancelled) {
          void sentinel.release().catch(() => undefined)
          return
        }
        wakeLock.current = sentinel
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      release()
    }
  }, [keepAwake.active])

  // Idle tracking for the wake lock: every touch or key restarts the thirty minutes.
  useEffect(() => {
    const touch = () => setLastTouchAt(Date.now())
    window.addEventListener('pointerdown', touch)
    window.addEventListener('keydown', touch)
    return () => {
      window.removeEventListener('pointerdown', touch)
      window.removeEventListener('keydown', touch)
    }
  }, [])

  const chapter = book?.chapters[ordinal] ?? null
  const step = fixed ? PAGES_PER_SPREAD : turnStep(cockpit, width)
  const spreadSecond =
    !fixed && cockpit.flow === 'paged' && step === 2 ? (book?.chapters[ordinal + 1] ?? null) : null
  const lines = useMemo(
    () => (chapter ? renderChapter(chapter.markdown, direction) : []),
    [chapter, direction],
  )
  const secondLines = useMemo(
    () => (spreadSecond ? renderChapter(spreadSecond.markdown, direction) : []),
    [spreadSecond, direction],
  )

  const go = useCallback(
    (action: TurnAction) => {
      if (!book) return
      const next = action === 'next' ? ordinal + step : ordinal - step
      if (next < 0 || next >= count) return
      setOrdinal(next)
      savePosition.mutate({ ordinal: next, charOffset: 0 })
    },
    [book, count, ordinal, step, savePosition],
  )

  const landOn = useCallback(
    (page: number) => {
      const next = Math.min(Math.max(0, page), Math.max(0, count - 1))
      setOrdinal(next)
      savePosition.mutate({ ordinal: next, charOffset: 0 })
    },
    [count, savePosition],
  )

  // A turn in a right-to-left document runs the other way, and reduced motion turns instantly.
  const onKeyTurn = useCallback(
    (event: KeyboardEvent) => {
      if (cockpit.flow === 'scroll' || fixed) return
      const action = turnForKey(direction, event.key as TurnKey)
      if (!action) return
      event.preventDefault()
      go(action)
    },
    [cockpit.flow, direction, fixed, go],
  )

  // Focus and full screen answer to the same key, in the order that never traps the reader.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      setCockpit(interruptAutoScroll(cockpit, 'key'))
      if (settingsOpen || tocOpen || searchOpen) return
      const result = handleCockpitKey(cockpit, event.key)
      if (result.handled) {
        event.preventDefault()
        setCockpit(result.state)
        if (result.deliver.length > 0) {
          setHeldNotice(t('l6.focus.held', { value: result.deliver.length }))
        }
        return
      }
      onKeyTurn(event)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cockpit, direction, onKeyTurn, searchOpen, settingsOpen, setCockpit, t, tocOpen])

  // A focus session with a timer ends on its own, and says what it held.
  useEffect(() => {
    if (!cockpit.focus.active || cockpit.focus.timerMinutes === null) return
    const timer = window.setInterval(() => {
      const tick = focusTick(cockpit, new Date().toISOString())
      if (tick.ended) {
        setCockpit(tick.state)
        if (tick.deliver.length > 0) {
          setHeldNotice(t('l6.focus.held', { value: tick.deliver.length }))
        }
      }
    }, 15_000)
    return () => window.clearInterval(timer)
  }, [cockpit, setCockpit, t])

  // While focus is on, a notification that arrives waits instead of vanishing, and is counted on exit.
  useEffect(() => {
    if (!cockpit.focus.active) return
    const onNotice = (event: Event) => {
      const id = (event as CustomEvent<{ id?: string }>).detail?.id
      if (typeof id === 'string' && id !== '') setCockpit(notifyWhileFocused(cockpit, id))
    }
    window.addEventListener(NOTICE_EVENT, onNotice)
    return () => window.removeEventListener(NOTICE_EVENT, onNotice)
  }, [cockpit, setCockpit])

  // The browser's own full-screen exit (a swipe, F11) must not leave the reader thinking it is on.
  useEffect(() => {
    const onChange = () => {
      if (typeof document !== 'undefined' && document.fullscreenElement === null) {
        setCockpit((current) =>
          current.fullscreen.active ? leaveReaderFullscreen(current) : current,
        )
      }
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [setCockpit])

  // Auto scroll: one frame at a time, stopping at the end and turning itself off there.
  useEffect(() => {
    if (!cockpit.autoScroll.running) return
    const element = scrollRef.current
    if (!element) return
    let frame = 0
    let last = performance.now()
    const loop = (now: number) => {
      const elapsed = now - last
      last = now
      const max = Math.max(0, element.scrollHeight - element.clientHeight)
      const tick = tickAutoScroll(cockpit, element.scrollTop, elapsed, max)
      element.scrollTop = tick.offset
      if (tick.state !== cockpit) setCockpit(tick.state)
      if (!tick.atEnd) frame = window.requestAnimationFrame(loop)
    }
    frame = window.requestAnimationFrame(loop)
    return () => window.cancelAnimationFrame(frame)
  }, [cockpit, setCockpit])

  const onPointerDown = (event: ReactPointerEvent) => {
    dragStart.current = event.clientX
    if (cockpit.autoScroll.running) setCockpit(interruptAutoScroll(cockpit, 'touch'))
    if (cockpit.fullscreen.active) setCockpit(tapInFullscreen(cockpit))
  }
  const onPointerUp = (event: ReactPointerEvent) => {
    if (dragStart.current === null) return
    const dx = event.clientX - dragStart.current
    dragStart.current = null
    if (cockpit.flow === 'scroll' || fixed) return
    const action = swipeTurn(direction, dx)
    if (action) go(action)
  }

  const onScroll = () => {
    const element = scrollRef.current
    if (!element) return
    const max = Math.max(1, element.scrollHeight - element.clientHeight)
    setScrollPercent(Math.min(100, Math.round((element.scrollTop / max) * 1000) / 10))
  }

  const chooseFlow = (mode: PageFlowMode) => {
    const max = scrollRef.current
      ? Math.max(1, scrollRef.current.scrollHeight - scrollRef.current.clientHeight)
      : 1
    const fraction = scrollRef.current
      ? scrollRef.current.scrollTop / max
      : ordinal / Math.max(1, count)
    const next = setFlow(cockpit, mode, {
      page: ordinal + 1,
      pageCount: Math.max(1, count),
      fraction,
    })
    setCockpit(next.state)
    landOn(next.land.page - 1)
  }

  const enterFullscreen = () => {
    setCockpit(enterReaderFullscreen(cockpit))
    const element = surfaceRef.current
    if (element && typeof element.requestFullscreen === 'function') {
      void element.requestFullscreen().catch(() => undefined)
    }
  }

  const exitEverything = () => {
    const ending = endFocus(cockpit)
    setCockpit(leaveReaderFullscreen(ending.state))
    if (ending.deliver.length > 0) {
      setHeldNotice(t('l6.focus.held', { value: ending.deliver.length }))
    }
    if (typeof document !== 'undefined' && document.fullscreenElement !== null) {
      void document.exitFullscreen().catch(() => undefined)
    }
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

  const scrolled = cockpit.flow === 'scroll' && !fixed
  const percent = scrolled
    ? scrollPercent
    : count
      ? Math.round(((ordinal + 1) / count) * 1000) / 10
      : 0
  const chrome = chromeVisible(cockpit)
  const padding = readerPadding(cockpit, insets)

  const renderLines = (chapterLines: ReturnType<typeof renderChapter>, keyPrefix: string) =>
    chapterLines.map((line, index) => {
      if (line.kind === 'blank')
        return <div key={`${keyPrefix}-${index}`} className="h-[0.9em]" aria-hidden />
      if (line.kind === 'heading') {
        const Tag = line.level === 1 ? 'h2' : line.level === 2 ? 'h3' : 'h4'
        return (
          <Tag
            key={`${keyPrefix}-${index}`}
            className="mt-6 mb-2 font-bold text-strong"
            style={{ fontSize: '1.25em' }}
          >
            {line.runs.map((run, runIndex) => (
              <span key={runIndex} dir={run.dir}>
                {run.text}
              </span>
            ))}
          </Tag>
        )
      }
      return (
        <p key={`${keyPrefix}-${index}`} className="my-2">
          {line.runs.map((run, runIndex) => (
            <span key={runIndex} dir={run.dir} data-run={run.kind}>
              {run.text}
            </span>
          ))}
        </p>
      )
    })

  return (
    <div className="space-y-4" ref={surfaceRef} data-reader-surface>
      {chrome && (
        <PageHeader
          icon={<BookOpen className="h-6 w-6" />}
          title={book.title}
          subtitle={
            book.author
              ? `${book.author} · ${fixed ? t('l6.reader.pageCount', { count }) : t('l6.reader.chapterCount', { count })}`
              : fixed
                ? t('l6.reader.pageCount', { count })
                : t('l6.reader.chapterCount', { count })
          }
          actions={
            <>
              <Badge>
                {direction === 'rtl' ? t('l6.reader.direction.rtl') : t('l6.reader.direction.ltr')}
              </Badge>
              <Button variant="ghost" className="text-sm" onClick={() => setSearchOpen(true)}>
                <Search className="h-4 w-4" /> {t('l6.reader.search.title')}
              </Button>
              <Button variant="ghost" className="text-sm" onClick={() => setTocOpen(true)}>
                <List className="h-4 w-4" /> {t('l6.reader.contents')}
              </Button>
              <Button variant="ghost" className="text-sm" onClick={() => setSettingsOpen(true)}>
                <Settings2 className="h-4 w-4" /> {t('l6.reader.settings')}
              </Button>
            </>
          }
        />
      )}

      {resumed && chrome && (
        <p className="text-xs text-secondary" role="note">
          {t('l6.reader.resumed')}
        </p>
      )}

      {heldNotice && (
        <p className="panel text-sm" role="status" data-held-notice>
          {heldNotice}{' '}
          <button type="button" className="underline" onClick={() => setHeldNotice(null)}>
            {t('l6.reader.dismiss')}
          </button>
        </p>
      )}

      <ReaderCockpit
        state={cockpit}
        flowAvailable={!fixed}
        autoScrollRefused={cockpit.flow === 'scroll' && !fixed ? false : true}
        labels={{
          toolbar: t('l6.reader.cockpit.toolbar'),
          flow: t('l6.reader.flow.title'),
          flowChoices: PAGE_FLOW_MODES.map((choice) => ({
            id: choice.id,
            name: t(choice.nameKey),
            hint: t(choice.hintKey),
          })),
          flowNote: t('l6.reader.flow.fixedNote'),
          autoScroll: t('l6.reader.autoScroll.title'),
          autoScrollLine: t(autoScrollLine(cockpit)),
          speedLabels: t('l6.reader.autoScroll.speeds').split('|'),
          autoScrollRefused: t('l6.reader.autoScroll.scrollOnly'),
          keepAwake: t('l6.reader.keepAwake.title'),
          keepAwakeLine: t(keepAwake.key, keepAwake.params),
          keepAwakeNote: t('l6.reader.keepAwake.battery'),
          focus: t('l6.reader.focus.start'),
          focusNote: t('l6.reader.focus.note'),
          fullscreen: t('l6.reader.fullscreen.enter'),
          exit: t(exitLabelKey(cockpit)),
        }}
        onFlow={chooseFlow}
        onAutoScrollToggle={() => {
          const next = toggleAutoScroll(cockpit, {})
          setCockpit(next.state)
        }}
        onAutoScrollSpeed={(speed) => setCockpit(setAutoScrollSpeed(cockpit, speed).state)}
        onKeepAwake={(enabled) => setCockpit(setKeepAwake(cockpit, enabled))}
        onFocus={() => setCockpit(beginFocus(cockpit, new Date().toISOString()))}
        onFullscreen={enterFullscreen}
        onExit={exitEverything}
      />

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
        <div
          className="panel"
          dir={direction}
          data-reader-direction={direction}
          style={padding}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
        >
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

          {scrolled ? (
            <div
              ref={scrollRef}
              className="mx-auto mt-5 max-h-[70vh] max-w-[68ch] overflow-y-auto"
              style={pageStyle(type)}
              onScroll={onScroll}
              data-reader-scroll
            >
              {book.chapters.map((each, index) => (
                <section
                  key={`${each.title}-${index}`}
                  data-chapter={index}
                  className={
                    index === 0 ? '' : 'mt-10 border-t border-black/5 pt-6 dark:border-white/10'
                  }
                >
                  {index > 0 && (
                    <h2 className="mb-2 text-lg font-bold text-strong">{each.title}</h2>
                  )}
                  <article data-font={type.font.id}>
                    {renderLines(renderChapter(each.markdown, direction), `c${index}`)}
                  </article>
                </section>
              ))}
            </div>
          ) : (
            <div
              className={`mx-auto mt-5 grid max-w-[68ch] gap-6 ${
                step === 2 ? 'md:max-w-none md:grid-cols-2' : ''
              }`}
              style={pageStyle(type)}
            >
              <article data-font={type.font.id} data-page-slot="first">
                {renderLines(lines, 'a')}
              </article>
              {spreadSecond && (
                <article data-font={type.font.id} data-page-slot="second">
                  {renderLines(secondLines, 'b')}
                </article>
              )}
            </div>
          )}

          {type.noticeKey && (
            <p className="mt-4 text-xs text-secondary" role="note">
              {t(type.noticeKey)}
            </p>
          )}

          {cockpit.flow !== 'scroll' && (
            <ReaderTurnControls
              direction={direction}
              canPrevious={ordinal > 0}
              canNext={ordinal + step - 1 < count - 1}
              labels={{ next: t('l6.reader.next'), previous: t('l6.reader.previous') }}
              onTurn={go}
            />
          )}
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
          setTocOpen(false)
          landOn(target)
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
          setSearchOpen(false)
          setOrdinal(target)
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
          count: (found) => t('l6.reader.search.count', { count: found }),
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
        savedNote={fixed ? t('l6.reader.savedEverywhereFixed') : undefined}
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
          savedEverywhere: t('l6.reader.savedEverywhere'),
        }}
      />

      <Link className="inline-flex items-center gap-1 text-sm underline" href="/reading">
        <X className="h-3.5 w-3.5" /> {t('l6.reader.backToLibrary')}
      </Link>
    </div>
  )
}
