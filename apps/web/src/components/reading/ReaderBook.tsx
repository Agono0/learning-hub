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
import { formatAppNumber } from '@/lib/format'
import { writeDeviceStorage } from '@/lib/device-storage'
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useApiError } from '@/lib/use-api-error'
import {
  BookOpen,
  List,
  Search,
  Settings2,
  Share2,
  SlidersHorizontal,
  Undo2,
  X,
} from 'lucide-react'
import { applyType, pageStyle } from '@learning-hub/core/reading/reader-typography'
import { imageOnlyNotice } from '@learning-hub/core/reading/epub-fixed'
import { renderChapter } from '@learning-hub/core/reading/reader-line'
import { swipeTurn, type TurnAction, type TurnKey } from '@learning-hub/core/reading/reader-paging'
import {
  DEFAULT_READER_SETTINGS,
  type ReaderSettings,
} from '@learning-hub/core/reading/reader-settings'
import { type Book } from '@learning-hub/core/reading/reader-book'
import { type DirectionPreference } from '@learning-hub/core/reading/reader-direction'
import { type FixedPage } from '@learning-hub/core/reading/reader-fixed'
import { turnForKey } from '@learning-hub/core/reading/reader-paging'
import { scriptFor } from '@learning-hub/core/reading/reader-typography'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, PageHeader } from '@/ui'
import { ARABIC_FONTS, PREVIEW_KEY, fontsFor } from '@learning-hub/core/reading/arabic-fonts'
import {
  emptyBackStack,
  externalLinkPrompt,
  popPosition,
  pushPosition,
  resolveLink,
  type BackStack,
} from '@learning-hub/core/reading/epub-links'
import { bannerKey } from '@learning-hub/core/reading/guest'
import { locateInLines, markRun } from '@learning-hub/core/reading/book-search'
import { splitRunByLinks, type ProseLink } from '@learning-hub/core/reading/reader-line'
import { currentSession } from '@/lib/reading-guest'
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
  KEEP_AWAKE_NOTE_KEY,
  flowChoices,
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
  spreadSize,
  turnStep,
  enterReaderFullscreen,
  leaveReaderFullscreen,
  type CockpitState,
  type FocusEnding,
  type KeyResult,
  type Place,
} from '@learning-hub/core/reading/cockpit'
import type { PageFlowMode } from '@learning-hub/core/reading/flow'
import { initialScrollPercent } from '@learning-hub/core/reading/reader-position'
import { ReaderCockpit } from '@/components/reading/ReaderCockpit'
import { useReadingAppearance } from '@/components/reading/use-reading-appearance'
import { ReaderToolsSheet } from '@/components/reading/ReaderToolsSheet'
import { ReaderNavigator } from '@/components/reading/ReaderNavigator'
import { ReaderShareDialog } from '@/components/reading/ReaderShareDialog'
import { ReaderSelectionBar } from '@/components/reading/ReaderSelectionBar'
import { ReaderLostMarks, type LostMark } from '@/components/reading/ReaderLostMarks'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { ReaderNotes } from '@/components/reading/ReaderNotes'
import { ReaderResumeMarker } from '@/components/reading/ReaderResumeMarker'
import { ReaderPaceLine } from '@/components/reading/ReaderPaceLine'
import { DEFAULT_LAYOUT, resolveLayout, type LayoutPrefs } from '@learning-hub/core/reading/margins'
import { initialMode, modeView, type ModeState } from '@learning-hub/core/reading/modes'
import {
  DEFAULT_TAP_ZONES,
  tapTarget,
  type TapZoneSettings,
} from '@learning-hub/core/reading/tap-zones'
import { addSession, type ReadingSession } from '@learning-hub/core/reading/pace'
import { marksForQuotes } from '@learning-hub/core/reading/library-view'
import {
  ReaderContentsSheet,
  ReaderSettingsSheet,
  ReaderTurnControls,
} from '@/components/reading/ReaderChrome'
import { FixedLayoutSpread } from '@/components/reading/FixedLayoutSpread'
import { ReaderSearchSheet } from '@/components/reading/ReaderSearchSheet'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure } from '@/lib/write-failure'
import { GlassPanel } from '@/components/ui/glass-panel'
import './reading-lane-catalogs'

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

/** White space separated words, for the pace estimate and the session record. */
function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length
}

/** The offsets where a chapter's own text wraps, so a selection segment never spans a line. */
function lineBreaksOf(markdown: string): number[] {
  const breaks: number[] = []
  for (let index = 0; index < markdown.length; index += 1) {
    if (markdown[index] === '\n') breaks.push(index)
  }
  return breaks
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
  return useAppTranslator(locale).t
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

interface HitPlace {
  line: ReturnType<typeof renderChapter>[number]
  start: number
  end: number
}

export function ReaderBook({ sourceId }: { sourceId: number }) {
  // WLC-005 applied: the reader's text size, contrast and motion reach the book, not only the
  // welcome sample.
  useReadingAppearance()
  const t = useTranslator()
  const bookQuery = useQuery({
    queryKey: ['reading-book', sourceId],
    queryFn: () => apiGet<ReaderBookPayload>(`/api/reading/${sourceId}/book`),
  })

  const [ordinal, setOrdinal] = useState(0)
  const [resumed, setResumed] = useState(false)
  const [tocOpen, setTocOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  // The hit the reader chose in the search sheet, marked in the text until the reader turns away from it.
  const [foundHit, setFoundHit] = useState<{ ordinal: number; start: number; end: number } | null>(
    null,
  )
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState<ReaderSettings | null>(null)
  const [directionPreference, setDirectionPreference] = useState<DirectionPreference>('auto')
  const [cockpit, setCockpit] = useCockpit(sourceId)
  // Where the reader was before a jump. A chapter link in a book is a place they leave, so the
  // stack keeps the place they left and the Back control returns to it.
  const [backStack, setBackStack] = useState<BackStack>(emptyBackStack)
  // A guest session writes nothing that outlives it (RDX-008): the position, the settings and the
  // direction are refused here, at the one place that saves them.
  const guest = useMemo(() => currentSession().kind === 'guest', [])
  const { present } = useApiError()
  const [heldNotice, setHeldNotice] = useState<string | null>(null)
  const [linkNotice, setLinkNotice] = useState<string | null>(null)
  /** An external link waits here for the reader's yes; nothing opens before it. */
  const [leaving, setLeaving] = useState<{ url: string; host: string; key: string } | null>(null)
  const [scrollPercent, setScrollPercent] = useState(0)
  const [lastTouchAt, setLastTouchAt] = useState(() => Date.now())
  // 18/42 PTN-005, PTN-002, 18/30 PRG-005: the choices that change what the page looks like.
  const [toolsOpen, setToolsOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [layout, setLayout] = useState<LayoutPrefs>(DEFAULT_LAYOUT)
  const [mode, setMode] = useState<ModeState>(() => initialMode('study'))
  const [zones, setZones] = useState<TapZoneSettings>(DEFAULT_TAP_ZONES)
  const [paceEnabled, setPaceEnabled] = useState(true)
  const [markerOn, setMarkerOn] = useState(true)
  const [sessions, setSessions] = useState<ReadingSession[]>([])
  const [panelWidth, setPanelWidth] = useState(0)
  // 18/30 PRG-005: scroll mode used to open at 0% whatever the saved position was, because the percent only ever
  // came from a scroll event. The saved position is the first paint's answer; the scroll handler takes over from
  // there as soon as the reader moves.
  const scrollMeasured = useRef(false)
  const savedPercent = initialScrollPercent(bookQuery.data?.position)
  useEffect(() => {
    if (scrollMeasured.current || savedPercent === null) return
    scrollMeasured.current = true
    setScrollPercent(savedPercent)
  }, [savedPercent])

  const dragStart = useRef<number | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const surfaceRef = useRef<HTMLDivElement | null>(null)
  const wakeLock = useRef<WakeLockSentinelLike | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const sessionsRef = useRef<ReadingSession[]>([])
  const ordinalRef = useRef(0)
  ordinalRef.current = ordinal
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
  /** The headings the chapters hold, which is what the contents sheet counts under its title. */
  const sectionCount = useMemo(
    () => (book?.toc ?? []).filter((entry) => entry.offset > 0).length,
    [book],
  )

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
    onError: (err) => reportWriteFailure(err, 'failure.what.readingProgress'),
    mutationFn: (stop: { ordinal: number; charOffset: number }) =>
      guest
        ? Promise.resolve(null)
        : apiSend(`/api/reading/${sourceId}/position`, 'PUT', {
            ...stop,
            device: typeof navigator === 'undefined' ? undefined : 'web',
          }),
  })

  const saveSettings = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.readingProgress'),
    mutationFn: (change: Partial<ReaderSettings>) =>
      guest
        ? Promise.resolve(null)
        : apiSend<{ settings: ReaderSettings }>('/api/reading/prefs', 'PUT', change),
    onSuccess: (data) => {
      if (data !== null) setSettings(data.settings)
    },
  })

  const saveDirection = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.readingProgress'),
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
  // What is drawn beside the current chapter is the spread rule's answer, not the turn's: the two
  // agree today, and a screen that assumed they always will is how they stop agreeing.
  const spreadSecond =
    !fixed && cockpit.flow === 'paged' && spreadSize(cockpit, width) === 2
      ? (book?.chapters[ordinal + 1] ?? null)
      : null
  const lines = useMemo(
    () => (chapter ? renderChapter(chapter.markdown, direction) : []),
    [chapter, direction],
  )
  const secondLines = useMemo(
    () => (spreadSecond ? renderChapter(spreadSecond.markdown, direction) : []),
    [spreadSecond, direction],
  )

  // Where the chosen search hit sits among one chapter's drawn lines, as the line object and offsets inside it.
  const placeHit = (chapterOrdinal: number, drawn: ReturnType<typeof renderChapter>) => {
    if (!foundHit || foundHit.ordinal !== chapterOrdinal) return null
    const place = locateInLines(drawn, foundHit.start, foundHit.end)
    return place ? { line: drawn[place.line]!, start: place.start, end: place.end } : null
  }

  const go = useCallback(
    (action: TurnAction) => {
      if (!book) return
      const next = action === 'next' ? ordinal + step : ordinal - step
      if (next < 0 || next >= count) return
      setOrdinal(next)
      setFoundHit(null)
      savePosition.mutate({ ordinal: next, charOffset: 0 })
    },
    [book, count, ordinal, step, savePosition],
  )

  // In continuous scroll every chapter is on the page, so landing on one has to bring it into view.
  const [landed, setLanded] = useState<{ ordinal: number; seq: number } | null>(null)

  const landOn = useCallback(
    (page: number) => {
      const next = Math.min(Math.max(0, page), Math.max(0, count - 1))
      setLanded((was) => ({ ordinal: next, seq: (was?.seq ?? 0) + 1 }))
      setOrdinal(next)
      setFoundHit(null)
      savePosition.mutate({ ordinal: next, charOffset: 0 })
    },
    [count, savePosition],
  )

  // A jump is a chapter link in the reader's own sense: the contents, the map, a search hit and a
  // lost mark all take the reader somewhere else, so the place they left goes on the stack. Landing
  // on the page already shown is not a move and does not push, or Back would step through nothing.
  const pushPlace = useCallback(() => {
    if (chapter === null) return
    setBackStack((stack) => pushPosition(stack, { chapterId: chapter.id, offset: 0 }))
  }, [chapter])

  // A contents row can name a heading inside a chapter, not only the chapter: the row carries the offset the importer
  // read for that heading. The chapter is laid out whole in scroll mode, so the heading is scrolled to; in a paged book
  // the section is recorded as the place the reader left, which is what the next open resumes at.
  const [landedSection, setLandedSection] = useState<{
    ordinal: number
    title: string
    seq: number
  } | null>(null)

  const jumpToSection = useCallback(
    (target: { ordinal: number; offset: number; title: string }) => {
      if (target.ordinal !== ordinal) pushPlace()
      landOn(target.ordinal)
      setLandedSection(
        target.offset > 0
          ? { ordinal: target.ordinal, title: target.title, seq: Date.now() }
          : null,
      )
      savePosition.mutate({ ordinal: target.ordinal, charOffset: target.offset })
    },
    [landOn, ordinal, pushPlace, savePosition],
  )

  useEffect(() => {
    if (landedSection === null) return
    const root = scrollRef.current
    if (!root) return
    const container = root.querySelector(`[data-chapter="${landedSection.ordinal}"]`)
    if (!(container instanceof HTMLElement)) return
    const wanted = landedSection.title.trim()
    for (const heading of Array.from(container.querySelectorAll('h2, h3, h4'))) {
      if (heading.textContent?.trim() !== wanted) continue
      if (typeof heading.scrollIntoView === 'function') heading.scrollIntoView({ block: 'start' })
      break
    }
  }, [landedSection])

  const jumpTo = useCallback(
    (page: number) => {
      if (page !== ordinal) pushPlace()
      landOn(page)
    },
    [landOn, ordinal, pushPlace],
  )

  // Back pops one place and lands on it; an empty stack has nowhere to go and the control is not drawn.
  const goBack = useCallback(() => {
    const popped = popPosition(backStack)
    setBackStack(popped.stack)
    const to = popped.to
    if (to === null) return
    const index = (book?.chapters ?? []).findIndex((entry) => entry.id === to.chapterId)
    if (index >= 0) landOn(index)
  }, [backStack, book, landOn])

  useEffect(() => {
    if (landed === null) return
    const section = scrollRef.current?.querySelector(`[data-chapter="${landed.ordinal}"]`)
    if (section instanceof HTMLElement && typeof section.scrollIntoView === 'function') {
      section.scrollIntoView({ block: 'start' })
    }
  }, [landed])

  // An in-prose link: inside the book it moves like the contents do (the place left goes on the stack), outside it asks
  // before leaving, and a target that is nowhere says so instead of doing nothing.
  const followLink = useCallback(
    (target: string) => {
      const found = resolveLink(target, book?.chapters ?? [], ordinal)
      if (found.kind === 'chapter') {
        setLinkNotice(null)
        jumpTo(found.ordinal)
        return
      }
      if (found.kind === 'external') {
        setLinkNotice(null)
        setLeaving({ url: found.url, ...externalLinkPrompt(found.url) })
        return
      }
      setLinkNotice(t('l6.epub.linkMissing'))
    },
    [book, ordinal, jumpTo, t],
  )

  // The layout resolves against the reading surface's real width, so "two columns only when the
  // screen is wide enough for both" is measured rather than assumed.
  useEffect(() => {
    const element = panelRef.current
    if (!element) return
    const update = () => setPanelWidth(element.clientWidth)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [book])

  // The reader's own choices come back with the next book, not only with the next render.
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = window.localStorage.getItem('reading.reader-tools')
      if (!raw) return
      const saved = JSON.parse(raw) as {
        layout?: LayoutPrefs
        mode?: ModeState['mode']
        zones?: TapZoneSettings
        pace?: boolean
        marker?: boolean
      }
      if (saved.layout) setLayout({ ...DEFAULT_LAYOUT, ...saved.layout })
      if (saved.zones) setZones({ ...DEFAULT_TAP_ZONES, ...saved.zones })
      if (saved.mode) setMode(initialMode(saved.mode))
      if (typeof saved.pace === 'boolean') setPaceEnabled(saved.pace)
      if (typeof saved.marker === 'boolean') setMarkerOn(saved.marker)
    } catch {
      // A corrupt entry falls back to the defaults rather than breaking the reader.
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    writeDeviceStorage(
      'reading.reader-tools',
      JSON.stringify({ layout, mode: mode.mode, zones, pace: paceEnabled, marker: markerOn }),
    )
  }, [layout, mode.mode, zones, paceEnabled, markerOn])

  // 18/30 PRG-002: a session is the time between two page turns and the words that crossed it.
  // Under thirty seconds it is a glance, and `addSession` drops it rather than averaging it in.
  useEffect(() => {
    if (!book) return
    const startAt = Date.now()
    const startOrdinal = ordinal
    return () => {
      const seconds = Math.round((Date.now() - startAt) / 1000)
      const from = Math.min(startOrdinal, ordinalRef.current)
      const to = Math.max(startOrdinal, ordinalRef.current)
      const words = book.chapters
        .slice(from, to + 1)
        .reduce((sum, item) => sum + countWords(item.markdown), 0)
      const next = addSession(sessionsRef.current, { words, seconds })
      if (next === sessionsRef.current) return
      sessionsRef.current = next
      setSessions(next)
    }
  }, [book, ordinal])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = window.localStorage.getItem('reading.pace-sessions')
      if (!raw) return
      const saved = JSON.parse(raw) as ReadingSession[]
      if (Array.isArray(saved)) {
        sessionsRef.current = saved
        setSessions(saved)
      }
    } catch {
      // No stored sessions means the estimate is labelled as an average, which is honest.
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    writeDeviceStorage('reading.pace-sessions', JSON.stringify(sessions))
  }, [sessions])

  // 18/30 PRG-007: the annotation map is built from this book's own highlights, placed by where
  // their text sits in the chapter it came from.
  const marksQuery = useQuery({
    queryKey: ['reading-marks', sourceId],
    queryFn: () =>
      apiGet<{ highlights?: { id: number; text: string }[] }>('/api/highlights', { sourceId }),
  })
  // 18/25 EPB-002: the anchored marks, whose stored anchor either lands, moved, or did not survive a re-import.
  const anchoredQuery = useQuery({
    queryKey: ['reading-anchored-marks', sourceId],
    queryFn: () => apiGet<{ highlights?: LostMark[] }>('/api/reader/highlights', { sourceId }),
  })
  const marks = useMemo(
    () =>
      marksForQuotes(
        (marksQuery.data?.highlights ?? []).map((row) => row.text),
        (book?.chapters ?? []).map((entry) => entry.markdown),
      ),
    [marksQuery.data, book],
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
      const result: KeyResult = handleCockpitKey(cockpit, event.key)
      if (result.handled) {
        event.preventDefault()
        setCockpit(result.state)
        if (result.deliver.length > 0) {
          setHeldNotice(t('l6.focus.held', { value: result.deliver.length ?? 0 }))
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
          setHeldNotice(t('l6.focus.held', { value: tick.deliver.length ?? 0 }))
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
      if (typeof document === 'undefined' || document.fullscreenElement !== null) return
      if (cockpit.fullscreen.active) setCockpit(leaveReaderFullscreen(cockpit))
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [cockpit, setCockpit])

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
    if (cockpit.flow === 'scroll') return
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    // 18/42 PTN-002: a tap is not a swipe. The edges turn the page, the middle shows the tools.
    if (Math.abs(dx) < 8) {
      const target = tapTarget(event.clientX - rect.left, rect.width, {
        rtl: direction === 'rtl',
        zones,
        inkPage: fixed,
      })
      if (target === 'next') go('next')
      else if (target === 'previous') go('prev')
      else if (target === 'toolbars') setToolsOpen((open) => !open)
      return
    }
    if (fixed) return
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
    const place: Place = { page: ordinal + 1, pageCount: Math.max(1, count), fraction }
    const next = setFlow(cockpit, mode, place)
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
    const ending: FocusEnding = endFocus(cockpit)
    setCockpit(leaveReaderFullscreen(ending.state))
    if (ending.deliver.length > 0) {
      setHeldNotice(t('l6.focus.held', { value: ending.deliver.length ?? 0 }))
    }
    if (typeof document !== 'undefined' && document.fullscreenElement !== null) {
      void document.exitFullscreen().catch(() => undefined)
    }
  }

  if (bookQuery.isPending) return <p role="status">{t('l6.reader.loading')}</p>
  // A book whose contents tree is missing is not a book: the contents sheet maps that tree, so an
  // answer without it used to throw inside the sheet and take the reader down.
  if (bookQuery.isError || !book || !Array.isArray(book.toc)) {
    return (
      <GlassPanel as="div" radius={18} role="alert" className="p-4">
        <p>{t('l6.reader.notBook')}</p>
        <Link className="underline" href="/reading">
          {t('l6.reader.backToLibrary')}
        </Link>
      </GlassPanel>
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
  // 18/42 PTN-005: the line cap and the column count come from the rules module, not from this file.
  const resolvedLayout = resolveLayout(
    panelWidth > 0 ? panelWidth : width > 0 ? width : 720,
    layout,
  )
  const layoutStyle = {
    maxWidth: `${resolvedLayout.maxTextWidthPx}px`,
    textAlign: resolvedLayout.justify ? ('justify' as const) : undefined,
    hyphens: resolvedLayout.hyphenate ? ('auto' as const) : undefined,
  }
  // 18/30 PRG-005: skim keeps headings and folds the body away; the position is untouched.
  const modeState = modeView(mode)
  const bodyLines = modeState.showBody ? lines : lines.filter((line) => line.kind === 'heading')
  const secondBodyLines = modeState.showBody
    ? secondLines
    : secondLines.filter((line) => line.kind === 'heading')
  const remainingWords = (book?.chapters ?? [])
    .slice(ordinal)
    .reduce((sum, item) => sum + countWords(item.markdown), 0)
  const lineBreaks = lineBreaksOf(chapter?.markdown ?? '')
  // 18/42 PTN-006: the marker only points at the paragraph the reader actually resumed on.
  const resumeMarker =
    resumed && payload?.position
      ? { paragraphId: chapter?.title ?? null, page: payload.position.ordinal }
      : null

  // The search hit is cut out of the run that holds it and wrapped; the text itself is not changed.
  const renderRuns = (line: ReturnType<typeof renderChapter>[number], hit: HitPlace | null) => {
    const place = hit && hit.line === line ? hit : null
    let runStart = 0
    return line.runs.map((run, runIndex) => {
      const start = runStart
      runStart += run.text.length
      const parts = splitRunByLinks(run.text, start, line.links)
      return (
        <span key={runIndex} dir={run.dir} data-run={run.kind}>
          {parts.map((part, partIndex) => {
            const pieces = place ? markRun(part.text, part.start, place.start, place.end) : null
            const body = pieces
              ? pieces.map((piece, pieceIndex) =>
                  piece.marked ? (
                    <mark
                      key={pieceIndex}
                      data-book-search-hit
                      className="rounded bg-yellow-200 text-inherit dark:bg-yellow-700/50"
                    >
                      {piece.text}
                    </mark>
                  ) : (
                    piece.text
                  ),
                )
              : part.text
            if (part.link === null) return <React.Fragment key={partIndex}>{body}</React.Fragment>
            const link = (line.links as ProseLink[])[part.link]!
            return (
              <a
                key={partIndex}
                href={link.target}
                data-prose-link
                className="underline"
                onClick={(event) => {
                  event.preventDefault()
                  followLink(link.target)
                }}
              >
                {body}
              </a>
            )
          })}
        </span>
      )
    })
  }

  const renderLines = (
    chapterLines: ReturnType<typeof renderChapter>,
    keyPrefix: string,
    hit: HitPlace | null = null,
  ) =>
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
            {renderRuns(line, hit)}
          </Tag>
        )
      }
      return (
        <p key={`${keyPrefix}-${index}`} className="my-2">
          {renderRuns(line, hit)}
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
              <Button
                variant="ghost"
                className="text-sm [@media(pointer:coarse)]:min-h-11"
                onClick={() => setSearchOpen(true)}
              >
                <Search className="h-4 w-4" /> {t('l6.reader.search.title')}
              </Button>
              <Button
                variant="ghost"
                className="text-sm [@media(pointer:coarse)]:min-h-11"
                onClick={() => setTocOpen(true)}
              >
                <List className="h-4 w-4" /> {t('l6.reader.contents')}
              </Button>
              <Button
                variant="ghost"
                className="text-sm [@media(pointer:coarse)]:min-h-11"
                onClick={() => setSettingsOpen(true)}
              >
                <Settings2 className="h-4 w-4" /> {t('l6.reader.settings')}
              </Button>
              <Button
                variant="ghost"
                className="text-sm [@media(pointer:coarse)]:min-h-11"
                onClick={() => setToolsOpen(true)}
              >
                <SlidersHorizontal className="h-4 w-4" /> {t('l6.reader.tools')}
              </Button>
              <Button
                variant="ghost"
                className="text-sm [@media(pointer:coarse)]:min-h-11"
                onClick={() => setShareOpen(true)}
              >
                <Share2 className="h-4 w-4" /> {t('l6.reader.share')}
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

      {/* 18/42 PTN-006: the bar and its word, at the page the reader came back to. */}
      <ReaderResumeMarker stored={resumeMarker} currentPage={ordinal} enabled={markerOn} />

      {/* 18/30 PRG-002: time left, labelled as your pace or as an average, never in an exam. */}
      <ReaderPaceLine
        className="text-xs text-secondary"
        remainingWords={remainingWords}
        sessions={sessions}
        enabled={paceEnabled}
      />

      {guest && (
        <p className="panel text-sm" role="note" data-guest-banner>
          {t(bannerKey())}
        </p>
      )}

      {leaving && (
        <GlassPanel
          as="div"
          radius={18}
          className="p-4 flex flex-wrap items-center gap-3 text-sm"
          role="alertdialog"
          aria-label={t(leaving.key, { host: leaving.host })}
          data-leave-prompt
        >
          <span>{t(leaving.key, { host: leaving.host })}</span>
          <Button
            variant="primary"
            onClick={() => {
              window.open(leaving.url, '_blank', 'noopener,noreferrer')
              setLeaving(null)
            }}
          >
            {t('l6.epub.leaveOpen')}
          </Button>
          <Button variant="ghost" onClick={() => setLeaving(null)}>
            {t('l6.reader.dismiss')}
          </Button>
        </GlassPanel>
      )}
      {linkNotice && (
        <p className="panel text-sm" role="status" data-link-notice>
          {linkNotice}{' '}
          <button type="button" className="underline" onClick={() => setLinkNotice(null)}>
            {t('l6.reader.dismiss')}
          </button>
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
          flowChoices: flowChoices().map((choice) => ({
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
          keepAwakeNote: t(KEEP_AWAKE_NOTE_KEY),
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
            zoomIn: t('s5.reading-callers.zoom.in'),
            zoomOut: t('s5.reading-callers.zoom.out'),
          }}
        />
      ) : (
        <div
          className="panel"
          dir={direction}
          data-reader-direction={direction}
          style={padding}
          ref={panelRef}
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

          {backStack.entries.length > 0 && (
            <button
              type="button"
              className="mt-2 inline-flex items-center gap-1 text-xs text-secondary underline"
              onClick={goBack}
              data-reader-back
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden />
              {t('s5.reading-callers.back')}
            </button>
          )}

          {scrolled ? (
            <div
              ref={scrollRef}
              className="mx-auto mt-5 max-h-[70vh] max-w-[68ch] overflow-y-auto"
              style={{ ...pageStyle(type), ...layoutStyle }}
              onScroll={onScroll}
              data-reader-scroll
            >
              {book.chapters.map((each, index) => {
                const drawn = renderChapter(each.markdown, direction)
                return (
                  <section
                    key={`${each.title}-${index}`}
                    data-chapter={index}
                    className={
                      index === 0 ? '' : 'mt-10 border-t border-black/5 pt-6 dark:border-white/10'
                    }
                  >
                    {index > 0 && (
                      <h2 dir="auto" className="mb-2 text-lg font-bold text-strong">
                        {each.title}
                      </h2>
                    )}
                    <article data-font={type.font.id} className="lh-reading-text">
                      {renderLines(
                        modeState.showBody
                          ? drawn
                          : drawn.filter((line) => line.kind === 'heading'),
                        `c${index}`,
                        placeHit(index, drawn),
                      )}
                    </article>
                  </section>
                )
              })}
            </div>
          ) : (
            <div
              className={`mx-auto mt-5 grid max-w-[68ch] gap-6 ${
                step === 2 ? 'md:max-w-none md:grid-cols-2' : ''
              }`}
              style={{
                ...pageStyle(type),
                ...layoutStyle,
                columnCount: step === 2 ? undefined : resolvedLayout.columns,
                columnGap: resolvedLayout.columns === 2 ? '2.5rem' : undefined,
              }}
              data-layout-columns={step === 2 ? 2 : resolvedLayout.columns}
            >
              <article data-font={type.font.id} data-page-slot="first" className="lh-reading-text">
                {renderLines(bodyLines, 'a', placeHit(ordinal, lines))}
              </article>
              {spreadSecond && (
                <article
                  data-font={type.font.id}
                  data-page-slot="second"
                  className="lh-reading-text"
                >
                  {renderLines(secondBodyLines, 'b')}
                </article>
              )}
            </div>
          )}

          {/* The panel below reports the marks whose anchor moved or did not survive a re-import.
              An empty list draws nothing, which is right for a book whose marks all landed, so a
              failed read drew nothing too and a lost mark went unreported. */}
          {anchoredQuery.isError ? (
            <LocalizedLoadFailure
              error={anchoredQuery.error}
              what={t('failure.what.readerMarks')}
              onRetry={() => void anchoredQuery.refetch()}
            />
          ) : (
            <ReaderLostMarks
              marks={anchoredQuery.data?.highlights ?? []}
              chapters={(book?.chapters ?? []).map((entry) => ({
                id: entry.id,
                title: entry.title,
                markdown: entry.markdown,
              }))}
              onJump={jumpTo}
              labels={{
                title: t('l6.reader.lostMarks'),
                find: t('l6.reader.findMark'),
                found: t('l6.reader.markFound'),
                missing: t('l6.reader.markMissing'),
                jump: t('l6.reader.jump'),
              }}
            />
          )}

          <ReaderNotes
            markdown={chapter?.markdown ?? ''}
            direction={direction}
            title={t('l6.reader.notes')}
            openLinkLabel={t('l6.reader.openLink')}
            cancelLabel={t('focus.confirm.cancel')}
          />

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

          {/* 18/37 VRT-002: select a passage and the bar offers the logical text and a highlight. */}
          <ReaderSelectionBar
            className="mt-3"
            text={chapter?.markdown ?? ''}
            breaks={lineBreaks}
            onHighlight={async (text) => {
              // The refetch reads stored marks, so the write has to land first; otherwise the new
              // highlight is missing until some later refetch (audit 5675).
              try {
                await apiSend('/api/reading/highlights', 'POST', { sourceId, manual: { text } })
                await marksQuery.refetch()
              } catch (err) {
                present(err, { toast: true })
              }
            }}
          />

          {/* 18/30 PRG-007 + 18/42 PTN-003: the annotation map and the scrubber. */}
          <ReaderNavigator
            className="mt-4"
            count={count}
            ordinal={ordinal}
            headings={(book.chapters ?? []).map((entry) => entry.title)}
            marks={marks}
            direction={direction}
            onJump={jumpTo}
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
                offset: 0,
                id: `page-${page.index}`,
              }))
            : book.toc
        }
        currentOrdinal={ordinal}
        onJump={(target) => {
          setTocOpen(false)
          jumpToSection(target)
        }}
        labels={{ title: t('l6.reader.contents') }}
        note={
          !fixed && sectionCount > 0
            ? t('s5-rv5x-importer.contents.sectionCount', { count: sectionCount })
            : null
        }
      />

      <ReaderSearchSheet
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        direction={direction}
        sourceId={sourceId}
        fixed={fixed}
        onJump={(target, hit) => {
          setSearchOpen(false)
          if (target !== ordinal) pushPlace()
          setOrdinal(target)
          setFoundHit(hit && !fixed ? { ordinal: target, ...hit } : null)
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
        fonts={ARABIC_FONTS.map((font) => ({
          id: font.id,
          label: t(font.labelKey),
          usable: fontsFor(scriptFor(direction)).some((each) => each.id === font.id),
        }))}
        fontNotice={type.noticeKey === null ? null : t(type.noticeKey)}
        previewText={t(PREVIEW_KEY)}
        previewStyle={pageStyle(type)}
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
          // The number is handed to the formatter as a number: stringifying it first with
          // toFixed is what left it Latin, because a message argument that is already a string is
          // never touched. One decimal is the rule this label has always shown.
          lineHeight: (value) =>
            t('l6.reader.lineHeight', {
              value: formatAppNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
            }),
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

      <ReaderToolsSheet
        open={toolsOpen}
        onClose={() => setToolsOpen(false)}
        widthPx={panelWidth > 0 ? panelWidth : width}
        // A book's own language is not in the reader payload, so the only thing this build can
        // honestly say is that an Arabic book is Arabic. Anything else is unknown, and an unknown
        // language is left unhyphenated rather than broken in the wrong place.
        language={direction === 'rtl' ? 'ar' : null}
        layout={layout}
        onLayout={setLayout}
        mode={mode}
        onMode={setMode}
        zones={zones}
        onZones={setZones}
        paceEnabled={paceEnabled}
        onPaceEnabled={setPaceEnabled}
        markerEnabled={markerOn}
        onMarkerEnabled={setMarkerOn}
      />

      {/* 18/09 RDX-004: the file and the marginalia are separate decisions. */}
      <ReaderShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={book.title}
        storageKey={`reading.share.${sourceId}`}
      />

      <Link className="inline-flex items-center gap-1 text-sm underline" href="/reading">
        <X className="h-3.5 w-3.5" /> {t('l6.reader.backToLibrary')}
      </Link>
    </div>
  )
}
