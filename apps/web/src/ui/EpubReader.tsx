'use client'

/**
 * The reader for a book we keep as text (spec 18/04 RDG-001, RDG-002, RDG-003).
 *
 * The ingest stored one heading per spine item, so the chapters come back from the stored text and no file
 * is needed. A position is a chapter plus a fraction of it, saved in the same reading position row the PDF
 * reader uses (the row's page holds the chapter number), so the shelf and a reload agree for both kinds.
 * Typography is the reader's own: text size, line height, line length and theme, all clamped by core.
 */
import { formatAppPercent } from '@/lib/format'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Highlighter, List, Minus, Plus, Trash2 } from 'lucide-react'
import {
  DEFAULT_TYPOGRAPHY,
  THEME_COLORS,
  chaptersFromMarkdown,
  clampEbookPosition,
  clampTypography,
  contentsOf,
  ebookProgress,
  nextChapter,
  previousChapter,
  stepFontScale,
  stepLineHeight,
  stepMeasure,
  type EbookPosition,
  type Typography,
} from '@learning-hub/core/epub/reader'
import { HIGHLIGHT_COLORS, type HighlightColor } from '@learning-hub/core/annotations/layer'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import './lane-catalogs/subsets/src-ui--l6-learning-capture'

interface Highlight {
  key: string
  blockPath: string
  quote: string
  color: HighlightColor
  note: string | null
  status: 'ok' | 'moved' | 'ambiguous' | 'detached'
}

export interface EpubReaderProps {
  documentId: number
  title: string
  content: string
}

/**
 * Typography is stored as four scalars on this device. They are the reader's own keys, not rows in
 * the settings registry (which throws on an id it does not declare, and crashed the reader on
 * open), so they are read and written here, tolerating blocked storage and corrupt values.
 */
const TYPOGRAPHY_KEYS = {
  fontScale: 'reader.fontScale',
  lineHeight: 'reader.lineHeight',
  measure: 'reader.measure',
  theme: 'reader.theme',
} as const
function readTypographyKey(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}
function writeTypographyKey(key: string, value: number | string): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Blocked storage: the choice still applies for this session.
  }
}
const newKey = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`

export function EpubReader({ documentId, title, content }: EpubReaderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const chapters = useMemo(() => chaptersFromMarkdown(content), [content])
  const contents = useMemo(() => contentsOf(chapters), [chapters])
  const [at, setAt] = useState<EbookPosition>({ chapter: 0, fraction: 0 })
  // The server and the first client paint use the defaults; the stored choice is read after mount, so
  // the markup matches and a stored value cannot cause a hydration mismatch.
  const [typo, setTypo] = useState<Typography>(DEFAULT_TYPOGRAPHY)
  useEffect(() => {
    setTypo(
      clampTypography({
        fontScale: Number(
          readTypographyKey(TYPOGRAPHY_KEYS.fontScale) ?? DEFAULT_TYPOGRAPHY.fontScale,
        ),
        lineHeight: Number(
          readTypographyKey(TYPOGRAPHY_KEYS.lineHeight) ?? DEFAULT_TYPOGRAPHY.lineHeight,
        ),
        measure: Number(readTypographyKey(TYPOGRAPHY_KEYS.measure) ?? DEFAULT_TYPOGRAPHY.measure),
        theme:
          (readTypographyKey(TYPOGRAPHY_KEYS.theme) as Typography['theme']) ??
          DEFAULT_TYPOGRAPHY.theme,
      }),
    )
  }, [])
  const [highlights, setHighlights] = useState<Highlight[]>([])
  const [loaded, setLoaded] = useState(false)
  const [showContents, setShowContents] = useState(false)
  const [note, setNote] = useState('')
  const [color, setColor] = useState<HighlightColor>('yellow')
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null)
  const textRef = useRef<HTMLParagraphElement | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const chapter = chapters[Math.min(at.chapter, Math.max(0, chapters.length - 1))] ?? null
  const progress = ebookProgress(at, chapters)
  const colors = THEME_COLORS[typo.theme]

  useEffect(() => {
    let live = true
    void (async () => {
      const [position, highlightBody] = await Promise.all([
        apiGet<{ position: { page: number; fraction: number } | null }>(
          `/api/reader/documents/${documentId}/position`,
        ).catch(() => null),
        apiGet<{ highlights: Highlight[] }>('/api/reader/highlights', {
          sourceId: documentId,
        }).catch(() => null),
      ])
      if (!live) return
      if (position?.position)
        setAt(
          clampEbookPosition(
            { chapter: position.position.page - 1, fraction: position.position.fraction },
            chapters.length,
          ),
        )
      if (highlightBody?.highlights) setHighlights(highlightBody.highlights)
      setLoaded(true)
    })()
    return () => {
      live = false
    }
  }, [documentId, chapters.length])

  useEffect(() => {
    if (!loaded || chapters.length === 0) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      void apiSend(`/api/reader/documents/${documentId}/position`, 'PUT', {
        page: at.chapter + 1,
        fraction: at.fraction,
        pageCount: chapters.length,
        mode: 'scroll',
      }).catch(() => undefined)
    }, 700)
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [at, chapters.length, documentId, loaded])

  const changeTypography = useCallback((next: Typography) => {
    const clamped = clampTypography(next)
    setTypo(clamped)
    writeTypographyKey(TYPOGRAPHY_KEYS.fontScale, clamped.fontScale)
    writeTypographyKey(TYPOGRAPHY_KEYS.lineHeight, clamped.lineHeight)
    writeTypographyKey(TYPOGRAPHY_KEYS.measure, clamped.measure)
    writeTypographyKey(TYPOGRAPHY_KEYS.theme, clamped.theme)
  }, [])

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
    if (!chapter || !selection) return
    try {
      const saved = await apiSend<{ highlight: Highlight }>('/api/reader/highlights', 'POST', {
        key: newKey('h'),
        sourceId: documentId,
        blockPath: `c${at.chapter}`,
        blockText: chapter.content,
        start: selection.start,
        end: selection.end,
        color,
        page: at.chapter + 1,
      })
      setHighlights((list) => [
        ...list.filter((h) => h.key !== saved.highlight.key),
        saved.highlight,
      ])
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

  const jump = (chapterIndex: number) => {
    setAt(clampEbookPosition({ chapter: chapterIndex, fraction: 0 }, chapters.length))
    setShowContents(false)
  }

  const next = nextChapter(at, chapters)
  const previous = previousChapter(at, chapters)
  const chapterHighlights = highlights.filter((h) => h.blockPath === `c${at.chapter}`)

  return (
    <section dir={dir} className="flex min-h-0 flex-col gap-3" data-testid="epub-reader">
      {/* The chrome is a pane, the page is not: nothing refracting sits under the body copy,
          because a bending layer under text costs legibility and legibility wins. */}
      <GlassPanel
        as="header"
        radius={18}
        className="flex flex-wrap items-center gap-2 p-3"
      >
        <h1 className="me-auto text-lg font-semibold">{title}</h1>
        <span className="text-xs opacity-70" data-testid="epub-progress">
          {t('l6.reader.progress', { percent: progress })}
        </span>
      </GlassPanel>

      <GlassPanel
        as="div"
        radius={18}
        className="flex flex-wrap items-center gap-2 p-2"
        role="toolbar"
        aria-label={t('l6.reader.toolbar')}
      >
        <button
          type="button"
          className="rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
          onClick={() => previous && setAt(previous)}
          disabled={!previous}
          aria-label={t('l6.epub.previousChapter')}
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </button>
        <span className="text-sm" data-testid="epub-chapter-title">
          {chapter ? (contents[at.chapter]?.title ?? '') : t('l6.reader.noText')}
        </span>
        <button
          type="button"
          className="rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
          onClick={() => next && setAt(next)}
          disabled={!next}
          aria-label={t('l6.epub.nextChapter')}
        >
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </button>
        <button
          type="button"
          className="flex items-center gap-1 rounded border px-2 py-1 text-sm [@media(pointer:coarse)]:min-h-11"
          onClick={() => setShowContents((v) => !v)}
          aria-expanded={showContents}
          data-testid="epub-contents-toggle"
        >
          <List className="h-4 w-4" aria-hidden />
          {t('l6.epub.contents')}
        </button>

        <span className="flex items-center gap-1 text-sm">
          <button
            type="button"
            className="rounded border px-1 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
            onClick={() => changeTypography(stepFontScale(typo, -1))}
            aria-label={t('l6.epub.smallerText')}
            data-testid="epub-text-smaller"
          >
            <Minus className="h-3 w-3" aria-hidden />
          </button>
          <span className="w-10 text-center text-xs">{formatAppPercent(typo.fontScale)}</span>
          <button
            type="button"
            className="rounded border px-1 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
            onClick={() => changeTypography(stepFontScale(typo, 1))}
            aria-label={t('l6.epub.biggerText')}
            data-testid="epub-text-bigger"
          >
            <Plus className="h-3 w-3" aria-hidden />
          </button>
        </span>
        <button
          type="button"
          className="rounded border px-2 py-1 text-xs"
          onClick={() => changeTypography(stepLineHeight(typo, 1))}
          data-testid="epub-line-height"
        >
          {t('l6.epub.lineHeight', { value: typo.lineHeight })}
        </button>
        <button
          type="button"
          className="rounded border px-2 py-1 text-xs"
          onClick={() => changeTypography(stepMeasure(typo, 1))}
          data-testid="epub-measure"
        >
          {t('l6.epub.measure', { value: typo.measure })}
        </button>
        <label className="flex items-center gap-1 text-xs">
          <span className="sr-only">{t('l6.epub.theme')}</span>
          <select
            value={typo.theme}
            onChange={(e) =>
              changeTypography({ ...typo, theme: e.target.value as Typography['theme'] })
            }
            className="rounded border px-1 py-1"
            data-testid="epub-theme"
          >
            <option value="paper">{t('l6.epub.theme.paper')}</option>
            <option value="sepia">{t('l6.epub.theme.sepia')}</option>
            <option value="night">{t('l6.epub.theme.night')}</option>
          </select>
        </label>
      </GlassPanel>

      <div className="grid min-h-0 gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div
          className="min-h-0 overflow-auto rounded border p-4"
          style={{ background: colors.background, color: colors.text }}
        >
          {!loaded ? (
            <p className="text-sm opacity-70">{t('l6.reader.loading')}</p>
          ) : chapter === null ? (
            <p className="text-sm opacity-70" data-testid="epub-empty">
              {t('l6.reader.noText')}
            </p>
          ) : (
            <>
              <p
                ref={textRef}
                onMouseUp={readSelection}
                onTouchEnd={readSelection}
                className="whitespace-pre-wrap"
                style={{
                  fontSize: `${typo.fontScale}rem`,
                  lineHeight: typo.lineHeight,
                  maxWidth: `${typo.measure}ch`,
                }}
                data-testid="epub-chapter-text"
              >
                {chapter.content}
              </p>
              {selection ? (
                <div
                  className="mt-2 flex flex-wrap items-center gap-2 rounded border p-2"
                  data-testid="epub-selection-tools"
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
                      className={`h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-6 rounded-full border ${color === c ? 'ring-2 ring-offset-1' : ''}`}
                      data-color={c}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => void addHighlight()}
                    className="flex items-center gap-1 rounded border px-2 py-1 text-sm [@media(pointer:coarse)]:min-h-11"
                    data-testid="epub-highlight"
                  >
                    <Highlighter className="h-4 w-4" aria-hidden />
                    {t('l6.reader.highlight')}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>

        <GlassPanel as="aside" radius={18} className="flex min-h-0 flex-col gap-3 p-3 text-sm">
          {showContents ? (
            <div>
              <h2 className="mb-1 font-medium">{t('l6.epub.contents')}</h2>
              <ol className="space-y-1" data-testid="epub-contents">
                {contents.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => jump(entry.index)}
                      className={`w-full rounded border p-1 text-start ${entry.index === at.chapter ? 'font-semibold' : ''}`}
                      aria-current={entry.index === at.chapter ? 'true' : undefined}
                    >
                      {entry.title}
                      <span className="ms-1 text-xs opacity-60">
                        {formatAppPercent(entry.share)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div>
            <h2 className="mb-1 font-medium">{t('l6.reader.highlights')}</h2>
            <ul className="space-y-1" data-testid="epub-highlight-list">
              {chapterHighlights.length === 0 ? (
                <li className="text-xs opacity-70">{t('l6.reader.noHighlights')}</li>
              ) : (
                chapterHighlights.map((h) => (
                  <li key={h.key} className="flex items-start gap-1 rounded border p-1">
                    <span className="me-auto">
                      <span className="block">“{h.quote}”</span>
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

          {note !== '' ? (
            <p className="text-xs opacity-70" role="status">
              {note}
            </p>
          ) : null}
        </GlassPanel>
      </div>
    </section>
  )
}
