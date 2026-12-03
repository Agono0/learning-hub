'use client'

/**
 * The reader surface for one reading source (spec 18/02 PDF-001 to PDF-007, 18/03 ANN-001).
 *
 * It reads the stored text layer of a document, not the file, so it needs no PDF rasterizer: the page is
 * shown as its words in reading order, which is what selection, search and a highlight all need. The page
 * position is a page plus a fraction of it, saved as the reader moves, so a reload and a zoom change land
 * in the same place. Highlights are anchored in the page text and merged by the server when they overlap.
 * Ink for a page sits in a layer of its own, on the same owner the ink API already understands.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bookmark,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Highlighter,
  Layers,
  ListTree,
  PenLine,
  Search,
  Trash2,
} from 'lucide-react'
import { HIGHLIGHT_COLORS, type HighlightColor } from '@learning-hub/core/annotations/layer'
import {
  SEARCH_DEBOUNCE_MS,
  matchCounter,
  nextMatch,
  searchPages,
  type SearchMatch,
} from '@learning-hub/core/pdf/search'
import {
  ZOOM_STEPS,
  progressPercent,
  thumbnailRange,
  type ZoomStep,
} from '@learning-hub/core/pdf/document'
import {
  bookmarkLabel,
  flattenOutline,
  sortBookmarks,
  type Bookmark as Mark,
  type OutlineNode,
} from '@learning-hub/core/pdf/outline'
import { createTranslator } from '@learning-hub/core'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { VectorInkPad } from './VectorInkPad'
import { encodeStroke, type InkStroke } from '@learning-hub/core/ink/index'
import {
  exportDirection,
  pageLayout,
  strokesForDirection,
  toolbarDirection,
  type PageDirection,
} from '@learning-hub/core/reading/ink-rtl'

interface PageRecord {
  page: number
  text: string
  state: 'text' | 'image-only' | 'unreliable'
  confidence: number
}

interface Highlight {
  key: string
  blockPath: string
  quote: string
  color: HighlightColor
  note: string | null
  status: 'ok' | 'moved' | 'ambiguous' | 'detached'
}

interface Position {
  page: number
  fraction: number
  pageCount: number | null
  mode: string
}

export interface PdfReaderProps {
  documentId: number
  title: string
}

const newKey = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`

export function PdfReader({ documentId, title }: PdfReaderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const [pages, setPages] = useState<PageRecord[]>([])
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState<ZoomStep>(100)
  const [marks, setMarks] = useState<Mark[]>([])
  const [highlights, setHighlights] = useState<Highlight[]>([])
  const [loaded, setLoaded] = useState(false)
  const [note, setNote] = useState('')
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState<SearchMatch[]>([])
  const [at, setAt] = useState<SearchMatch | null>(null)
  const [color, setColor] = useState<HighlightColor>('yellow')
  const [inkOpen, setInkOpen] = useState(false)
  // A right-to-left notebook is the same notebook bound on the other side (VRT-006): the binding,
  // the inner margin and the folio move, and the ink does not, because a stroke is a point on the
  // page and mirroring it would move the reader's own handwriting.
  const [pageDirection, setPageDirection] = useState<PageDirection>('ltr')
  const [showAnnotations, setShowAnnotations] = useState(true)
  const [outline, setOutline] = useState<{ nodes: OutlineNode[]; pageCount: number | null } | null>(
    null,
  )
  const [inkStrokes, setInkStrokes] = useState<InkStroke[]>([])
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null)
  const textRef = useRef<HTMLParagraphElement | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const pageCount = pages.length > 0 ? Math.max(...pages.map((p) => p.page)) : 0
  const current = pages.find((p) => p.page === page) ?? null
  const strokesUrl = `/api/ink/pdf-page/${documentId}-${page}/strokes`
  // The file's outline is flattened once per render: it decides its own depth against the page count the
  // file was stored with, so a shorter file version cannot point a heading past the end.
  const outlineFlat = outline ? flattenOutline(outline.nodes, outline.pageCount ?? pageCount) : null

  // The position, the pages, the marks and the highlights all come from the server; none of them is a
  // client-side guess about the file.
  useEffect(() => {
    let live = true
    void (async () => {
      const [position, pageBody, markBody, highlightBody, outlineBody] = await Promise.all([
        apiGet<{ position: Position | null }>(`/api/reader/documents/${documentId}/position`),
        apiGet<{ pages: PageRecord[] }>(`/api/reader/documents/${documentId}/pages`),
        apiGet<{ bookmarks: Mark[] }>(`/api/reader/documents/${documentId}/bookmarks`),
        apiGet<{ highlights: Highlight[] }>('/api/reader/highlights', { sourceId: documentId }),
        apiGet<{ outline: { nodes: OutlineNode[]; pageCount: number | null } | null }>(
          `/api/reader/documents/${documentId}/outline`,
        ),
      ]).catch(() => [null, null, null, null, null] as const)
      if (!live) return
      if (position?.position) setPage(position.position.page)
      if (pageBody?.pages) setPages(pageBody.pages)
      if (markBody?.bookmarks) setMarks(markBody.bookmarks)
      if (highlightBody?.highlights) setHighlights(highlightBody.highlights)
      if (outlineBody?.outline?.nodes?.length) setOutline(outlineBody.outline)
      setLoaded(true)
    })()
    return () => {
      live = false
    }
  }, [documentId])

  // Save where the reader is, a beat after they stop moving.
  useEffect(() => {
    if (!loaded || pageCount === 0) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      void apiSend(`/api/reader/documents/${documentId}/position`, 'PUT', {
        page,
        fraction: 0,
        pageCount,
        mode: 'scroll',
      }).catch(() => undefined)
    }, 700)
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [documentId, loaded, page, pageCount])

  // Search runs over the stored pages, debounced, and cancels itself when the query changes.
  useEffect(() => {
    const q = query.trim()
    if (q === '') {
      setMatches([])
      setAt(null)
      return
    }
    const id = setTimeout(() => {
      const found = searchPages(
        q,
        pages.map((p) => ({ page: p.page, text: p.text })),
      )
      setMatches(found)
      setAt(found[0] ?? null)
      if (found[0]) setPage(found[0].page)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [query, pages])

  const go = useCallback(
    (next: number) => {
      if (pageCount === 0) return
      setPage(Math.min(pageCount, Math.max(1, next)))
    },
    [pageCount],
  )

  const readSelection = useCallback(() => {
    const el = textRef.current
    const sel = typeof window === 'undefined' ? null : window.getSelection()
    if (!el || !sel || sel.rangeCount === 0 || sel.isCollapsed) {
      setSelection(null)
      return
    }
    const range = sel.getRangeAt(0)
    if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) {
      setSelection(null)
      return
    }
    const before = range.cloneRange()
    before.selectNodeContents(el)
    before.setEnd(range.startContainer, range.startOffset)
    const start = before.toString().length
    const end = start + range.toString().length
    setSelection(end > start ? { start, end } : null)
  }, [])

  const addHighlight = async () => {
    if (!current || !selection) return
    const body = {
      key: newKey('h'),
      sourceId: documentId,
      blockPath: `p${current.page}`,
      blockText: current.text,
      start: selection.start,
      end: selection.end,
      color,
      page: current.page,
    }
    try {
      const saved = await apiSend<{ highlight: Highlight }>('/api/reader/highlights', 'POST', body)
      setHighlights((list) => {
        const without = list.filter((h) => h.key !== saved.highlight.key)
        return [...without, saved.highlight]
      })
      setSelection(null)
      setNote('')
    } catch {
      setNote(t('l6.reader.saveFailed'))
    }
  }

  const removeHighlight = async (key: string) => {
    try {
      await apiSend('/api/reader/highlights', 'DELETE', { key })
      setHighlights((list) => list.filter((h) => h.key !== key))
    } catch {
      setNote(t('l6.reader.saveFailed'))
    }
  }

  const addBookmark = async () => {
    const label = note.trim()
    try {
      const saved = await apiSend<{ bookmark: Mark; created: boolean }>(
        `/api/reader/documents/${documentId}/bookmarks`,
        'POST',
        { key: newKey('b'), page, fraction: 0, label: label === '' ? null : label },
      )
      setMarks((list) => [...list.filter((m) => m.id !== saved.bookmark.id), saved.bookmark])
      setNote('')
    } catch {
      setNote(t('l6.reader.saveFailed'))
    }
  }

  const removeBookmark = async (mark: Mark) => {
    const key = (mark as Mark & { key?: string }).key
    if (!key) return
    try {
      await apiSend(`/api/reader/documents/${documentId}/bookmarks`, 'DELETE', { key })
      setMarks((list) => list.filter((m) => m.id !== mark.id))
    } catch {
      setNote(t('l6.reader.saveFailed'))
    }
  }

  // Ink for the current page, on the same owner the ink API already stores strokes for.
  useEffect(() => {
    if (!inkOpen) return
    let live = true
    void (async () => {
      try {
        const body = await apiGet<{ strokes: { id: string; payload: unknown }[] }>(strokesUrl)
        if (!live) return
        setInkStrokes(body.strokes.map((s) => s.payload as InkStroke))
      } catch {
        if (live) setInkStrokes([])
      }
    })()
    return () => {
      live = false
    }
  }, [inkOpen, strokesUrl])

  const pageHighlights = highlights.filter((h) => h.blockPath === `p${page}`)
  const text = current?.text ?? ''

  return (
    <section dir={dir} className="flex min-h-0 flex-col gap-3" data-testid="pdf-reader">
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="me-auto text-lg font-semibold">{title}</h1>
        <span className="text-xs opacity-70" data-testid="reader-progress">
          {t('l6.reader.progress', {
            percent: progressPercent({ page, fraction: 0 }, Math.max(1, pageCount)),
          })}
        </span>
      </header>

      <div
        className="flex flex-wrap items-center gap-2"
        role="toolbar"
        aria-label={t('l6.reader.toolbar')}
      >
        <button
          type="button"
          className="rounded border px-2 py-1"
          onClick={() => go(page - 1)}
          disabled={page <= 1}
          aria-label={t('l6.reader.previousPage')}
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </button>
        <label className="flex items-center gap-1 text-sm">
          <span className="sr-only">{t('l6.reader.page')}</span>
          <input
            type="number"
            min={1}
            max={Math.max(1, pageCount)}
            value={page}
            onChange={(e) => go(Number(e.target.value))}
            className="w-16 rounded border px-2 py-1"
            data-testid="reader-page-field"
          />
          <span className="opacity-70">/ {pageCount}</span>
        </label>
        <button
          type="button"
          className="rounded border px-2 py-1"
          onClick={() => go(page + 1)}
          disabled={pageCount === 0 || page >= pageCount}
          aria-label={t('l6.reader.nextPage')}
        >
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </button>

        <label className="flex items-center gap-1 text-sm">
          <span className="sr-only">{t('l6.reader.zoom')}</span>
          <select
            value={String(zoom)}
            onChange={(e) => {
              const raw = e.target.value
              setZoom(raw === 'fit-width' || raw === 'fit-page' ? raw : (Number(raw) as ZoomStep))
            }}
            className="rounded border px-2 py-1"
            data-testid="reader-zoom"
          >
            {ZOOM_STEPS.map((step) => (
              <option key={String(step)} value={String(step)}>
                {typeof step === 'number' ? `${step}%` : t(`l6.reader.zoom.${step}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-1 text-sm">
          <Search className="h-4 w-4" aria-hidden />
          <span className="sr-only">{t('l6.reader.search')}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('l6.reader.searchPlaceholder')}
            className="w-40 rounded border px-2 py-1"
            data-testid="reader-search"
          />
        </label>
        {query.trim() !== '' ? (
          <span className="flex items-center gap-1 text-xs" data-testid="reader-match-count">
            {matches.length === 0
              ? t('l6.reader.noMatches', { pages: pageCount })
              : matchCounter(matches, at)}
            <button
              type="button"
              className="rounded border px-1"
              onClick={() => {
                const next = nextMatch(matches, at, -1)
                setAt(next)
                if (next) setPage(next.page)
              }}
              disabled={matches.length === 0}
              aria-label={t('l6.reader.previousMatch')}
            >
              <ChevronLeft className="h-3 w-3 rtl:rotate-180" aria-hidden />
            </button>
            <button
              type="button"
              className="rounded border px-1"
              onClick={() => {
                const next = nextMatch(matches, at, 1)
                setAt(next)
                if (next) setPage(next.page)
              }}
              disabled={matches.length === 0}
              aria-label={t('l6.reader.nextMatch')}
            >
              <ChevronRight className="h-3 w-3 rtl:rotate-180" aria-hidden />
            </button>
          </span>
        ) : null}

        <button
          type="button"
          className="flex items-center gap-1 rounded border px-2 py-1 text-sm"
          onClick={() => setPageDirection((d) => (d === 'rtl' ? 'ltr' : 'rtl'))}
          aria-pressed={pageDirection === 'rtl'}
          data-testid="reader-page-direction"
          data-page-direction={pageDirection}
          title={t('l6.reader.pageDirection')}
        >
          {pageDirection === 'rtl' ? t('l6.reader.direction.rtl') : t('l6.reader.direction.ltr')}
        </button>
        <button
          type="button"
          className="flex items-center gap-1 rounded border px-2 py-1 text-sm"
          onClick={() => setInkOpen((v) => !v)}
          aria-pressed={inkOpen}
          data-testid="reader-ink-toggle"
        >
          <PenLine className="h-4 w-4" aria-hidden />
          {inkOpen ? t('l6.reader.hideInk') : t('l6.reader.showInk')}
        </button>
        <button
          type="button"
          className="flex items-center gap-1 rounded border px-2 py-1 text-sm"
          onClick={() => setShowAnnotations((v) => !v)}
          aria-pressed={showAnnotations}
          data-testid="reader-annotations-toggle"
        >
          <Layers className="h-4 w-4" aria-hidden />
          {showAnnotations ? t('l6.reader.hideAnnotations') : t('l6.reader.showAnnotations')}
        </button>
      </div>

      <div
        className="flex gap-1 overflow-x-auto pb-1"
        role="list"
        aria-label={t('l6.reader.pages')}
        data-testid="reader-page-rail"
      >
        {pages.length === 0
          ? null
          : thumbnailRange(page, page, pageCount).map((p) => {
              const record = pages.find((x) => x.page === p)
              return (
                <button
                  key={p}
                  type="button"
                  role="listitem"
                  onClick={() => go(p)}
                  aria-current={p === page ? 'page' : undefined}
                  title={record?.text.slice(0, 80) ?? ''}
                  className={`min-w-10 rounded border px-2 py-1 text-xs ${p === page ? 'font-semibold ring-1' : ''}`}
                >
                  {p}
                </button>
              )
            })}
      </div>

      <div className="grid min-h-0 gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div
          className="min-h-0 overflow-auto rounded border"
          style={(() => {
            const layout = pageLayout(pageDirection, { inner: 24, outer: 12, top: 16, bottom: 16 })
            return {
              paddingTop: layout.margins.top,
              paddingBottom: layout.margins.bottom,
              paddingLeft: layout.margins.left,
              paddingRight: layout.margins.right,
            }
          })()}
          data-binding={
            pageLayout(pageDirection, { inner: 24, outer: 12, top: 16, bottom: 16 }).binding
          }
          data-export-direction={exportDirection(pageDirection).pageDirection}
          data-toolbar-direction={toolbarDirection(locale ?? 'en')}
        >
          {!loaded ? (
            <p className="text-sm opacity-70">{t('l6.reader.loading')}</p>
          ) : current === null ? (
            <p className="text-sm opacity-70" data-testid="reader-empty">
              {t('l6.reader.noText')}
            </p>
          ) : (
            <>
              {current.state === 'image-only' ? (
                <p
                  className="mb-2 rounded border border-dashed p-2 text-sm"
                  data-testid="reader-image-only"
                >
                  {t('l6.reader.imageOnly')}
                </p>
              ) : null}
              {current.state === 'unreliable' ? (
                <p
                  className="mb-2 rounded border border-dashed p-2 text-sm"
                  data-testid="reader-unreliable"
                >
                  {t('l6.reader.unreliable')}
                </p>
              ) : null}
              <p
                ref={textRef}
                onMouseUp={readSelection}
                onTouchEnd={readSelection}
                className="whitespace-pre-wrap text-[0.95rem] leading-7"
                style={{
                  fontSize: typeof zoom === 'number' ? `${(zoom / 100) * 0.95}rem` : undefined,
                }}
                data-testid="reader-page-text"
              >
                {text}
              </p>
              {selection ? (
                <div
                  className="mt-2 flex flex-wrap items-center gap-2 rounded border p-2"
                  data-testid="reader-selection-tools"
                >
                  <span className="text-xs opacity-70">
                    {t('l6.reader.selected', { count: selection.end - selection.start })}
                  </span>
                  {HIGHLIGHT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-pressed={color === c}
                      aria-label={t(`l6.reader.color.${c}`)}
                      className={`h-5 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-5 rounded-full border ${color === c ? 'ring-2 ring-offset-1' : ''}`}
                      data-color={c}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => void addHighlight()}
                    className="flex items-center gap-1 rounded border px-2 py-1 text-sm"
                    data-testid="reader-highlight"
                  >
                    <Highlighter className="h-4 w-4" aria-hidden />
                    {t('l6.reader.highlight')}
                  </button>
                </div>
              ) : null}
              {inkOpen && showAnnotations ? (
                <div className="mt-3 overflow-hidden rounded border" data-testid="reader-ink-layer">
                  <VectorInkPad
                    initialStrokes={strokesForDirection(pageDirection, inkStrokes)}
                    pageWidth={1000}
                    pageHeight={640}
                    onChange={(next) => {
                      setInkStrokes(next)
                      const payload = next.map((s) => ({ id: s.id, payload: encodeStroke(s) }))
                      void apiSend(strokesUrl, 'PUT', {
                        width: 1000,
                        height: 640,
                        append: payload,
                      }).catch(() => setNote(t('l6.reader.saveFailed')))
                    }}
                  />
                </div>
              ) : null}
            </>
          )}
        </div>

        <aside className="flex min-h-0 flex-col gap-3 text-sm">
          {outline ? (
            <div data-testid="reader-outline-panel">
              <h2 className="mb-1 font-medium">{t('l6.reader.outline')}</h2>
              {outlineFlat?.flattened ? (
                <p className="mb-1 text-xs opacity-70" data-testid="reader-outline-flattened">
                  {t('l6.reader.outlineFlattened')}
                </p>
              ) : null}
              <ul className="space-y-1">
                {(outlineFlat?.items ?? []).map((item, i) => (
                  <li key={`${item.title}-${i}`} style={{ marginInlineStart: item.depth * 10 }}>
                    <button
                      type="button"
                      onClick={() =>
                        item.broken === null && item.page ? go(item.page) : undefined
                      }
                      disabled={item.broken !== null}
                      aria-disabled={item.broken !== null}
                      title={item.broken ? t('l6.reader.outlineBroken') : undefined}
                      className="flex w-full items-center gap-1 text-start disabled:opacity-50"
                      data-testid="reader-outline-item"
                    >
                      <ListTree className="h-3 w-3 shrink-0" aria-hidden />
                      <span className="me-auto">{item.title}</span>
                      {item.broken ? (
                        <span className="text-xs opacity-70">{t('l6.reader.outlineBroken')}</span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div>
            <h2 className="mb-1 font-medium">{t('l6.reader.highlights')}</h2>
            <label className="mb-2 flex items-center gap-1">
              <span className="sr-only">{t('l6.reader.noteLabel')}</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('l6.reader.notePlaceholder')}
                className="w-full rounded border px-2 py-1"
                data-testid="reader-note"
              />
            </label>
            {showAnnotations ? null : (
              <p className="mb-1 text-xs opacity-70" data-testid="reader-annotations-hidden">
                {t('l6.reader.annotationsHidden')}
              </p>
            )}
            <ul
              className={`space-y-1 ${showAnnotations ? '' : 'hidden'}`}
              data-testid="reader-highlight-list"
            >
              {pageHighlights.length === 0 ? (
                <li className="text-xs opacity-70">{t('l6.reader.noHighlights')}</li>
              ) : (
                pageHighlights.map((h) => (
                  <li key={h.key} className="flex items-start gap-1 rounded border p-1">
                    <span className="me-auto">
                      <span className="block" data-color={h.color}>
                        “{h.quote}”
                      </span>
                      {h.note ? <span className="block text-xs opacity-70">{h.note}</span> : null}
                      {h.status !== 'ok' ? (
                        <span className="block text-xs opacity-70">
                          {t(`l6.reader.status.${h.status}`)}
                        </span>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      onClick={() => void removeHighlight(h.key)}
                      aria-label={t('l6.reader.removeHighlight')}
                    >
                      <Trash2 className="h-3 w-3" aria-hidden />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div>
            <h2 className="mb-1 font-medium">{t('l6.reader.bookmarks')}</h2>
            <button
              type="button"
              onClick={() => void addBookmark()}
              className="mb-2 flex items-center gap-1 rounded border px-2 py-1"
              data-testid="reader-add-bookmark"
            >
              <BookmarkPlus className="h-4 w-4" aria-hidden />
              {t('l6.reader.addBookmark')}
            </button>
            <ul className="space-y-1" data-testid="reader-bookmark-list">
              {marks.length === 0 ? (
                <li className="text-xs opacity-70">{t('l6.reader.noBookmarks')}</li>
              ) : (
                sortBookmarks(marks).map((m) => {
                  // A bookmark past the last page cannot jump; it stays visible with its reason instead
                  // of being dropped, so a shorter file version never silently loses a mark.
                  const broken = pageCount > 0 && m.page > pageCount
                  return (
                    <li key={m.id} className="flex items-center gap-1 rounded border p-1">
                      <button
                        type="button"
                        onClick={() => (broken ? undefined : go(m.page))}
                        disabled={broken}
                        aria-disabled={broken}
                        title={broken ? t('l6.reader.bookmarkBroken') : undefined}
                        className="me-auto flex items-center gap-1 text-start disabled:opacity-50"
                        data-testid="reader-bookmark-jump"
                      >
                        <Bookmark className="h-3 w-3" aria-hidden />
                        {bookmarkLabel(m)}
                        {broken ? (
                          <span className="text-xs opacity-70">
                            {t('l6.reader.bookmarkBroken')}
                          </span>
                        ) : null}
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeBookmark(m)}
                        aria-label={t('l6.reader.removeBookmark')}
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                      </button>
                    </li>
                  )
                })
              )}
            </ul>
          </div>

          {note !== '' ? (
            <p className="text-xs opacity-70" role="status">
              {note}
            </p>
          ) : null}
        </aside>
      </div>
    </section>
  )
}
