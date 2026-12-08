'use client'
import { sharedRead } from '@/lib/shared-read'
import { readDeviceStorage } from '@/lib/device-storage'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  MAX_BULK_CARD_DRAFTS,
  invertSelection,
  selectAllIds,
  type AnnotationCardDraft,
  type AnnotationCounts,
} from '@learning-hub/core/annotations/filter'
import {
  annotationState,
  type AnnotationRecord,
  type AnnotationState,
} from '@learning-hub/core/annotations/types'
import { type AnnotationHit } from '@learning-hub/core/annotations/search'
import { apiGet, apiSend } from '@/lib/transport'
import { formatNoteDate, isMonthEnd, type CalendarChoice } from '@learning-hub/core/reading/hijri'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { readingErrorMessage } from '@/components/reading/reading-errors'
import { ReadingEmptyState } from '@/components/reading/ReadingEmptyState'
import { GlassPanel } from '@/components/ui/glass-panel'
import { TemporalInput } from '@/components/ui/temporal-input'

/** Rows above this count are windowed: only the visible slice is in the DOM (ANN-005 rule 5). */
export const VIRTUALIZE_ABOVE = 200
const ROW_HEIGHT = 72
const VIEWPORT_HEIGHT = 480
const OVERSCAN = 6

const chip =
  'min-h-11 rounded-full border border-neutral-300 px-3 text-sm dark:border-neutral-600 aria-pressed:bg-neutral-200 dark:aria-pressed:bg-neutral-700'
const field =
  'min-h-11 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'

interface ListResponse {
  highlights: AnnotationRecord[]
  counts: AnnotationCounts
  total: number
}
interface BulkResult {
  changed: Array<{ id: number; previous: number }>
  missing: number[]
}

/** Query string for the shared filters, used for both the list and the export links. */
export function filterQuery(f: {
  states: AnnotationState[]
  card: '' | 'linked' | 'unlinked'
  from: string
  to: string
}): string {
  const p = new URLSearchParams()
  if (f.states.length) p.set('states', f.states.join(','))
  if (f.card) p.set('card', f.card)
  if (f.from) p.set('from', f.from)
  if (f.to) p.set('to', f.to)
  return p.toString()
}

/** The catalog key for one triage state, so a chip reads its word from the lane and not from the value. */
const STATE_KEY = {
  new: 's5rv5y.hl.stateNew',
  kept: 's5rv5y.hl.stateKept',
  discarded: 's5rv5y.hl.stateDiscarded',
} as const
const CARD_KEY = { linked: 's5rv5y.hl.cardLinked', unlinked: 's5rv5y.hl.cardUnlinked' } as const
const CALENDAR_KEY_NAME = {
  gregorian: 's5rv5y.hl.calendarGregorian',
  hijri: 's5rv5y.hl.calendarHijri',
  both: 's5rv5y.hl.calendarBoth',
} as const

/** The calendar a note's date is written in, remembered on this device (VRT-007). */
const CALENDAR_KEY = 'reading.calendar'

function readCalendar(): CalendarChoice {
  if (typeof window === 'undefined') return 'gregorian'
  const stored = readDeviceStorage(CALENDAR_KEY)
  return stored === 'hijri' || stored === 'both' ? stored : 'gregorian'
}

/** Highlight list with filters, selection, bulk actions, export and search (bundle 8c). */
export function HighlightList() {
  const { t } = useReadingTranslator()
  // `load` and the search effect are keyed on the query alone, so they read the current translator
  // through a ref rather than refetching whenever it changes.
  const tRef = useRef(t)
  tRef.current = t
  const [states, setStates] = useState<AnnotationState[]>([])
  const [card, setCard] = useState<'' | 'linked' | 'unlinked'>('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [data, setData] = useState<ListResponse | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [calendar, setCalendar] = useState<CalendarChoice>(readCalendar)
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', [])

  /** A note's day in the reader's calendar: the instant is stored, the calendar is a display choice,
   *  and toggling it re-labels the date without rewriting the note. */
  const noteDate = (iso: string): string => {
    const at = new Date(iso)
    if (Number.isNaN(at.getTime())) return ''
    const label = formatNoteDate(at, { calendar, timeZone })
    return isMonthEnd(at, timeZone) ? t('l6.rcopy.hlMonthEnd', { date: label }) : label
  }
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [undo, setUndo] = useState<{
    action: 'keep' | 'discard'
    changed: BulkResult['changed']
  } | null>(null)
  const [drafts, setDrafts] = useState<{
    drafts: AnnotationCardDraft[]
    skippedLinked: number
    skippedOverCap: number
  } | null>(null)
  const [decks, setDecks] = useState<Array<{ id: number; name: string }>>([])
  const [deckId, setDeckId] = useState('')
  const [fronts, setFronts] = useState<Record<number, string>>({})
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<AnnotationHit[] | null>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const query = useMemo(() => filterQuery({ states, card, from, to }), [states, card, from, to])
  const seq = useRef(0)

  const load = useCallback(async () => {
    const mine = ++seq.current
    try {
      const search = new URLSearchParams(query).toString()
      const r = await sharedRead<ListResponse>(`/api/highlights?${search}`, () =>
        apiGet<ListResponse>('/api/highlights', Object.fromEntries(new URLSearchParams(query))),
      )
      if (mine !== seq.current) return
      setData(r)
      // Selection never keeps ids that fell out of the filtered list.
      const visible = new Set(r.highlights.map((h) => h.id))
      setSelected((prev) => new Set([...prev].filter((id) => visible.has(id))))
      setError('')
    } catch (e) {
      if (mine === seq.current)
        setError(readingErrorMessage(e, tRef.current, 'l6.rcopy.hlLoadFail'))
    }
  }, [query])
  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!q.trim()) return setHits(null)
    const timer = setTimeout(() => {
      apiGet<{ hits: AnnotationHit[] }>('/api/highlights/search', { q })
        .then((r) => setHits(r.hits))
        .catch((e) => setError(readingErrorMessage(e, tRef.current, 'l6.rcopy.hlSearchFail')))
    }, 250)
    return () => clearTimeout(timer)
  }, [q])

  const rows = data?.highlights ?? []
  const toggleState = (s: AnnotationState) =>
    setStates((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))
  const toggleId = (id: number) =>
    setSelected((cur) => {
      const next = new Set(cur)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  async function run(action: 'keep' | 'discard') {
    if (!selected.size) return
    try {
      const r = await apiSend<BulkResult>('/api/highlights/bulk', 'POST', {
        action,
        ids: [...selected],
      })
      setUndo(r.changed.length ? { action, changed: r.changed } : null)
      setNotice(
        t(action === 'keep' ? 'l6.rcopy.hlKept' : 'l6.rcopy.hlDiscarded', {
          count: r.changed.length,
        }),
      )
      await load()
    } catch (e) {
      setError(readingErrorMessage(e, t, 'l6.rcopy.hlBulkFail'))
    }
  }
  async function undoLast() {
    if (!undo) return
    try {
      const r = await apiSend<{ restored: number }>('/api/highlights/bulk', 'POST', {
        action: 'undo',
        undoOf: undo.action,
        changed: undo.changed,
      })
      setNotice(t('l6.rcopy.hlRestored', { count: r.restored }))
      setUndo(null)
      await load()
    } catch (e) {
      setError(readingErrorMessage(e, t, 'l6.rcopy.hlUndoFail'))
    }
  }
  async function makeDrafts() {
    if (!selected.size) return
    try {
      setDrafts(
        await apiSend('/api/highlights/bulk', 'POST', { action: 'cards', ids: [...selected] }),
      )
    } catch (e) {
      setError(readingErrorMessage(e, t, 'l6.rcopy.hlDraftFail'))
    }
  }
  async function openDrafts() {
    await makeDrafts()
    if (!decks.length) {
      try {
        setDecks((await apiGet<{ decks: Array<{ id: number; name: string }> }>('/api/decks')).decks)
      } catch {
        setError(t('l6.rcopy.hlDecksFail'))
      }
    }
  }
  async function createCards() {
    if (!drafts || !deckId) return
    const items = drafts.drafts
      .filter((d) => (fronts[d.highlightId] ?? '').trim())
      .map((d) => ({ highlightId: d.highlightId, front: fronts[d.highlightId]!.trim() }))
    if (!items.length) return setError(t('l6.rcopy.hlNeedFront'))
    try {
      const r = await apiSend<{ created: unknown[]; skippedLinked: number[] }>(
        '/api/highlights/cards',
        'POST',
        { deckId: Number(deckId), items },
      )
      setNotice(t('l6.rcopy.hlCreated', { count: r.created.length }))
      setDrafts(null)
      setFronts({})
      setSelected(new Set())
      await load()
    } catch (e) {
      setError(readingErrorMessage(e, t, 'l6.rcopy.hlCardsFail'))
    }
  }
  async function copySelected() {
    const text = rows
      .filter((r) => selected.has(r.id))
      .map((r) => r.text)
      .join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      setNotice(t('l6.rcopy.hlCopied', { count: selected.size }))
    } catch {
      setError(t('l6.rcopy.hlCopyBlocked'))
    }
  }

  const windowed = rows.length > VIRTUALIZE_ABOVE
  const start = windowed ? Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN) : 0
  const end = windowed
    ? Math.min(rows.length, start + Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2)
    : rows.length
  const shown = rows.slice(start, end)
  const exportHref = (format: string) =>
    `/api/highlights/export?format=${format}${query ? `&${query}` : ''}${selected.size ? `&ids=${[...selected].join(',')}` : ''}`
  const counts = data?.counts

  return (
    <GlassPanel as="section" radius={18} aria-label={t('l6.hlist.title')} className="p-4">
      <div className="label mb-2">{t('s5rv5y.hl.all')}</div>
      {error && (
        <p dir="auto" role="alert" className="mb-2 text-sm text-danger-text">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-2 flex items-center gap-2 text-sm">
          {notice}
          {undo && (
            <button className={field} onClick={() => void undoLast()}>
              {t('s5rv5y.hl.undo')}
            </button>
          )}
        </p>
      )}
      <input
        type="search"
        dir="auto"
        aria-label={t('l6.hlist.search')}
        className={`${field} mb-3 w-full`}
        placeholder={t('l6.hlist.searchPlaceholder')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {hits ? (
        <ul className="mb-3 space-y-2" aria-label={t('l6.hlist.searchResults')}>
          {hits.length === 0 && (
            <li className="text-sm text-tertiary">{t('s5rv5y.hl.noMatches')}</li>
          )}
          {hits.map((h) => (
            <li key={h.annotation.id} className="text-sm">
              <span className="text-xs text-tertiary">
                {h.annotation.sourceTitle} · {h.field}
              </span>
              <p dir="auto">
                <Marked text={h.snippet.text} ranges={h.snippet.ranges} />
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div
            className="mb-2 flex flex-wrap gap-2"
            role="group"
            aria-label={t('l6.hlist.stateFilter')}
          >
            {(['new', 'kept', 'discarded'] as const).map((s) => (
              <button
                key={s}
                className={chip}
                aria-pressed={states.includes(s)}
                onClick={() => toggleState(s)}
              >
                {counts
                  ? t('s5rv5y.hl.chipCount', { label: t(STATE_KEY[s]), count: counts.state[s] })
                  : t(STATE_KEY[s])}
              </button>
            ))}
            {(['linked', 'unlinked'] as const).map((c) => (
              <button
                key={c}
                className={chip}
                aria-pressed={card === c}
                onClick={() => setCard(card === c ? '' : c)}
              >
                {counts
                  ? t('s5rv5y.hl.chipCount', { label: t(CARD_KEY[c]), count: counts.card[c] })
                  : t(CARD_KEY[c])}
              </button>
            ))}
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <label>
              {t('s5rv5y.hl.from')}{' '}
              <TemporalInput
                type="date"
                className={field}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label>
              {t('s5rv5y.hl.to')}{' '}
              <TemporalInput
                type="date"
                className={field}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
            <span className="text-tertiary">
              {t('s5rv5y.hl.countOf', { shown: counts?.total ?? 0, total: data?.total ?? 0 })}
            </span>
          </div>
          <div className="mb-2 flex flex-wrap gap-2 text-sm">
            <button className={field} onClick={() => setSelected(selectAllIds(rows))}>
              {t('s5rv5y.hl.selectAll')}
            </button>
            <button className={field} onClick={() => setSelected(invertSelection(rows, selected))}>
              {t('s5rv5y.hl.invert')}
            </button>
            <button className={field} disabled={!selected.size} onClick={() => void run('keep')}>
              {t('s5rv5y.hl.keep')}
            </button>
            <button className={field} disabled={!selected.size} onClick={() => void run('discard')}>
              {t('s5rv5y.hl.discard')}
            </button>
            <button className={field} disabled={!selected.size} onClick={() => void openDrafts()}>
              {t('s5rv5y.hl.toDrafts')}
            </button>
            <button className={field} disabled={!selected.size} onClick={() => void copySelected()}>
              {t('s5rv5y.hl.copy')}
            </button>
            <span className="self-center text-tertiary">
              {t('s5rv5y.hl.selected', { count: selected.size })}
            </span>
          </div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-tertiary">{t('s5rv5y.hl.dates')}</span>
            {(['gregorian', 'hijri', 'both'] as const).map((choice) => (
              <button
                key={choice}
                className={field}
                aria-pressed={calendar === choice}
                onClick={() => {
                  setCalendar(choice)
                  try {
                    window.localStorage.setItem(CALENDAR_KEY, choice)
                  } catch {
                    // A reader with storage off still gets the choice for this page.
                  }
                }}
              >
                {t(CALENDAR_KEY_NAME[choice])}
              </button>
            ))}
          </div>
          <div className="mb-2 flex flex-wrap gap-3 text-sm">
            {selected.size ? t('s5rv5y.hl.exportSelected') : t('s5rv5y.hl.exportFiltered')}
            <a className="underline" href={exportHref('markdown')} download>
              {t('s5rv5y.hl.formatMarkdown')}
            </a>
            <a className="underline" href={exportHref('csv')} download>
              {t('s5rv5y.hl.formatCsv')}
            </a>
            <a className="underline" href={exportHref('citations')} download>
              {t('s5rv5y.hl.formatCitations')}
            </a>
          </div>
          <div
            data-testid="highlight-scroll"
            className="overflow-y-auto"
            style={windowed ? { height: VIEWPORT_HEIGHT } : undefined}
            onScroll={(e) => windowed && setScrollTop(e.currentTarget.scrollTop)}
          >
            <ul
              style={
                windowed ? { height: rows.length * ROW_HEIGHT, position: 'relative' } : undefined
              }
            >
              {shown.map((h, i) => (
                <li
                  key={h.id}
                  className="flex items-start gap-2 border-b border-neutral-200 py-2 text-sm dark:border-neutral-700"
                  style={
                    windowed
                      ? {
                          position: 'absolute',
                          top: (start + i) * ROW_HEIGHT,
                          height: ROW_HEIGHT,
                          left: 0,
                          right: 0,
                          overflow: 'hidden',
                        }
                      : undefined
                  }
                >
                  <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                    <input
                      type="checkbox"
                      aria-label={t('s5rv5y.hl.selectRow', { id: h.id })}
                      checked={selected.has(h.id)}
                      onChange={() => toggleId(h.id)}
                      className="mt-1 h-5 w-5"
                    />
                  </label>
                  <div className="min-w-0 flex-1">
                    <p dir="auto" className="line-clamp-2">
                      {h.text}
                    </p>
                    <p className="text-xs text-tertiary">
                      {t('s5rv5y.hl.rowMeta', {
                        source: h.sourceTitle,
                        state: t(STATE_KEY[annotationState(h.triaged)]),
                      })}
                      {h.createdAt ? ` · ${noteDate(h.createdAt)}` : ''}
                      {h.cardId !== null ? ` · ${t('s5rv5y.hl.rowCard', { id: h.cardId })}` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            {rows.length === 0 &&
              (data?.total === 0 ? (
                // WLC-006: an empty notes list is a first-use state, not a filter that matched
                // nothing, so it says what to do next instead of "no matches".
                <ReadingEmptyState kind="notes" />
              ) : (
                <p className="text-xs text-tertiary">{t('s5rv5y.hl.empty')}</p>
              ))}
          </div>
          {drafts && (
            <div className="mt-3 border-t pt-3 text-sm">
              <div className="label mb-1">
                {t('s5rv5y.hl.cardDrafts', { count: drafts.drafts.length })}
              </div>
              <ul className="space-y-1">
                {drafts.drafts.map((d) => (
                  <li key={d.highlightId} className="space-y-1">
                    <p dir="auto" className="text-xs text-tertiary">
                      {d.quote}
                    </p>
                    <input
                      dir="auto"
                      aria-label={t('s5rv5y.hl.frontFor', { id: d.highlightId })}
                      className={`${field} w-full`}
                      placeholder={t('l6.hlist.front')}
                      value={fronts[d.highlightId] ?? ''}
                      onChange={(e) =>
                        setFronts((f) => ({ ...f, [d.highlightId]: e.target.value }))
                      }
                    />
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-tertiary">
                {drafts.skippedLinked
                  ? `${t('l6.rcopy.hlSkippedLinked', { count: drafts.skippedLinked })} `
                  : ''}
                {drafts.skippedOverCap
                  ? `${t('l6.rcopy.hlSkippedCap', { count: drafts.skippedOverCap, cap: MAX_BULK_CARD_DRAFTS })} `
                  : ''}
                {t('l6.rcopy.hlDraftNote')}
              </p>
              <label className="mt-2 block">
                {t('s5rv5y.hl.deck')}{' '}
                <select
                  className={field}
                  aria-label={t('l6.hlist.deck')}
                  value={deckId}
                  onChange={(e) => setDeckId(e.target.value)}
                >
                  <option value="">{t('s5rv5y.hl.chooseDeck')}</option>
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className={`${field} mt-2 me-2`}
                disabled={!deckId}
                onClick={() => void createCards()}
              >
                {t('s5rv5y.hl.createCards')}
              </button>
              <button className={`${field} mt-2`} onClick={() => setDrafts(null)}>
                {t('s5rv5y.hl.closeDrafts')}
              </button>
            </div>
          )}
        </>
      )}
    </GlassPanel>
  )
}

/** Renders text with <mark> over the given ranges. Ranges are in `text` and already sorted. */
function Marked({ text, ranges }: { text: string; ranges: Array<{ start: number; end: number }> }) {
  const out: React.ReactNode[] = []
  let at = 0
  ranges.forEach((r, i) => {
    if (r.start > at) out.push(text.slice(at, r.start))
    out.push(<mark key={i}>{text.slice(r.start, r.end)}</mark>)
    at = r.end
  })
  if (at < text.length) out.push(text.slice(at))
  return <>{out}</>
}
