'use client'

/**
 * The annotation list a screen reader can use, and the accessibility report for a reading list
 * (spec 18/22 ARV-002, 18/07 RAX-004, RAX-010).
 *
 * A highlight is a coloured box on the page, which is nothing to a screen reader. So the list is the
 * accessible way in: every entry carries its quote, its note and its author as one label, the margin
 * markers are deliberately not tab stops, and the count line says how many there are before the list
 * starts. The four filters that have data today are offered (state, card, note, a date range on the
 * reader's own calendar day); an empty result names the chip that caused it instead of showing
 * nothing.
 *
 * The report below is the other half: a reading list checked item by item for a tagged PDF, captions,
 * alt text and a declared language, as findings rather than a score, with a markdown file that can be
 * shared. What the app cannot know (whether a PDF is tagged) is asked of the reader and stored on
 * this device, because a claim nobody checked is the one thing the report must not make.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { Badge, Button, EmptyState, Panel, SelectField, TextField } from '@/ui'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { apiGet } from '@/lib/transport'
import {
  ANNOTATION_LIST_QUOTE_CHARS,
  MARGIN_MARKERS_ARE_FOCUSABLE,
  annotationCountKey,
  annotationEntry,
  annotationFocusStops,
  type AccessibleAnnotation,
} from '@learning-hub/core/reading/annotation-a11y'
import {
  EMPTY_ANNOTATION_FILTER,
  applyAnnotationFilter,
  availableFilters,
  explainEmpty,
  filterChips,
  parseFilterQuery,
  withoutFilter,
  type AnnotationFilter,
  type AnnotationRow,
  type StateFilter,
} from '@learning-hub/core/reading/annotation-filters'
import {
  ACCESSIBILITY_ISSUE_KEYS,
  accessibilityReport,
  accessibilityReportMarkdown,
  itemIssues,
  type ReadingListItem,
  type ReadingListKind,
} from '@learning-hub/core/reading/accessibility-report'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { useStudioSources, type StudioSource } from '@/components/reading/studio/use-studio-sources'
import '../reading-lane-catalogs'

interface HighlightRow {
  id: number
  sourceId: number
  text: string
  note: string | null
  triaged: number
  cardId: number | null
  createdAt: string
}

const A11Y_KEY = 'reading.studio.a11y'
const FILTER_STATES: readonly StateFilter[] = ['new', 'kept', 'discarded']

interface A11yFact {
  taggedPdf?: boolean
  captions?: boolean
  altText?: boolean
  language?: string
}

function readFacts(): Record<string, A11yFact> {
  const raw = readDeviceStorage(A11Y_KEY)
  if (raw === null) return {}
  try {
    const parsed = JSON.parse(raw) as Record<string, A11yFact>
    return parsed !== null && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function kindOf(source: StudioSource): ReadingListKind {
  if (source.kind === 'pdf') return 'pdf'
  if (source.kind === 'epub') return 'epub'
  if (source.kind === 'youtube') return 'video'
  return 'article'
}

function download(name: string, body: string, type: string): void {
  if (typeof window === 'undefined') return
  const blob = new Blob([body], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

export function AnnotationsPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const { sources } = useStudioSources()
  const [sourceId, setSourceId] = useState<string>('')
  const [rows, setRows] = useState<AnnotationRow[]>([])
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [filter, setFilter] = useState<AnnotationFilter>(EMPTY_ANNOTATION_FILTER)
  const [unknownParams, setUnknownParams] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [facts, setFacts] = useState<Record<string, A11yFact>>({})
  const [reportLanguage, setReportLanguage] = useState('')

  useEffect(() => {
    setFacts(readFacts())
    // A link may carry the filters; a name the route does not know is refused and named (ARV-002).
    if (typeof window !== 'undefined' && window.location.search !== '') {
      const parsed = parseFilterQuery(window.location.search)
      if (parsed.ok) setFilter(parsed.filter)
      else setUnknownParams(parsed.unknown)
    }
  }, [])

  useEffect(() => {
    if (sourceId === '') return
    let live = true
    setLoading(true)
    setFailed(false)
    apiGet<{ highlights: HighlightRow[] }>('/api/reading/highlights', {
      sourceId: Number(sourceId),
    })
      .then((result) => {
        if (!live) return
        setRows(
          (result.highlights ?? []).map((row) => ({
            id: String(row.id),
            text: row.text,
            note: row.note,
            triaged: (row.triaged === 1 ? 1 : row.triaged === 2 ? 2 : 0) as 0 | 1 | 2,
            cardId: row.cardId === null ? null : String(row.cardId),
            createdAt: row.createdAt,
          })),
        )
        setLoading(false)
      })
      .catch(() => {
        if (!live) return
        setFailed(true)
        setLoading(false)
      })
    return () => {
      live = false
    }
  }, [sourceId])

  const timeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    } catch {
      return 'UTC'
    }
  }, [])

  const filtered = applyAnnotationFilter(rows, filter, { timeZone })
  const chips = filterChips(filter)
  const explanation =
    filtered.matched === 0 && rows.length > 0 ? explainEmpty(rows, filter, { timeZone }) : null
  const offered = availableFilters(rows)
  const count = annotationCountKey(filtered.matched)
  const stops = annotationFocusStops(
    filtered.rows.map<AccessibleAnnotation>((row) => ({
      id: row.id,
      quote: row.text,
      note: row.note,
      author: null,
      page: null,
    })),
  )

  const setQueryText = (value: string) => {
    setQuery(value)
    const params = new URLSearchParams()
    if (value.trim() !== '') params.set('q', value.trim())
    if (filter.states.length > 0) params.set('state', filter.states.join(','))
    if (filter.hasNote !== null) params.set('hasNote', String(filter.hasNote))
    if (filter.hasCard !== null) params.set('hasCard', String(filter.hasCard))
    const parsed = parseFilterQuery(params.toString())
    if (parsed.ok) setFilter(parsed.filter)
  }

  const saveFact = (source: StudioSource, change: A11yFact) => {
    const next = { ...facts, [source.id]: { ...(facts[source.id] ?? {}), ...change } }
    setFacts(next)
    writeDeviceStorage(A11Y_KEY, JSON.stringify(next))
  }

  const items: ReadingListItem[] = sources.map((source) => {
    const fact = facts[source.id] ?? {}
    return {
      title: source.title,
      kind: kindOf(source),
      taggedPdf: fact.taggedPdf === true,
      captions: fact.captions === true,
      altText: fact.altText === true,
      language: (fact.language ?? '').trim() === '' ? null : (fact.language ?? ''),
    }
  })
  const report = accessibilityReport(items)

  const exportReport = () => {
    const labels = {
      title: t('l6.report.title'),
      ok: t('l6.report.ok'),
      needsWork: t('l6.report.needsWork'),
      issues: {
        [ACCESSIBILITY_ISSUE_KEYS.taggedPdf]: t(ACCESSIBILITY_ISSUE_KEYS.taggedPdf),
        [ACCESSIBILITY_ISSUE_KEYS.captions]: t(ACCESSIBILITY_ISSUE_KEYS.captions),
        [ACCESSIBILITY_ISSUE_KEYS.language]: t(ACCESSIBILITY_ISSUE_KEYS.language),
        [ACCESSIBILITY_ISSUE_KEYS.altText]: t(ACCESSIBILITY_ISSUE_KEYS.altText),
      },
    }
    download(
      'reading-list-accessibility.md',
      accessibilityReportMarkdown(report, labels),
      'text/markdown;charset=utf-8',
    )
  }

  return (
    <Panel className={className} title={t('l6d.ann.title')} data-testid="annotations-panel">
      <p className="text-xs text-tertiary">{t('l6d.ann.intro')}</p>

      <SelectField
        label={t('l6d.ann.document')}
        value={sourceId}
        onChange={(event) => setSourceId(event.target.value)}
        className="w-64"
      >
        <option value="">{t('l6d.ann.pick')}</option>
        {sources.map((source) => (
          <option key={source.id} value={source.id}>
            {source.title}
          </option>
        ))}
      </SelectField>

      {unknownParams.length > 0 ? (
        <p className="text-xs text-status-danger-text" role="alert">
          {t('l6d.ann.unknownFilter', { names: unknownParams.join(', ') })}
        </p>
      ) : null}

      {sourceId === '' ? (
        <EmptyState title={t('l6d.ann.pickTitle')} description={t('l6d.ann.pickNote')} />
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label={t('l6.reader.search')}
              value={query}
              onChange={(event) => setQueryText(event.target.value)}
              className="w-56"
            />
            {FILTER_STATES.map((state) => {
              const on = filter.states.includes(state)
              return (
                <Button
                  key={state}
                  variant={on ? 'primary' : 'ghost'}
                  aria-pressed={on}
                  onClick={() =>
                    setFilter({
                      ...filter,
                      states: on
                        ? filter.states.filter((value) => value !== state)
                        : [...filter.states, state],
                    })
                  }
                >
                  {t(`l6.annotations.state.${state}`)}
                </Button>
              )
            })}
            <Button
              variant={filter.hasNote === true ? 'primary' : 'ghost'}
              aria-pressed={filter.hasNote === true}
              onClick={() =>
                setFilter({ ...filter, hasNote: filter.hasNote === true ? null : true })
              }
            >
              {t('l6.annotations.hasNote.yes')}
            </Button>
            <Button
              variant={filter.hasCard === true ? 'primary' : 'ghost'}
              aria-pressed={filter.hasCard === true}
              onClick={() =>
                setFilter({ ...filter, hasCard: filter.hasCard === true ? null : true })
              }
            >
              {t('l6.annotations.hasCard.yes')}
            </Button>
          </div>

          {!offered.kind && !offered.color ? (
            <p className="text-xs text-tertiary">{t('l6d.ann.filtersAvailable')}</p>
          ) : null}

          {chips.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <span
                  key={chip.name}
                  className="rounded-full border border-neutral-200 px-2 py-1 text-xs dark:border-(--hub-border)"
                >
                  {chip.labelKey === null ? chip.label : t(chip.labelKey)}
                  <button
                    type="button"
                    className="ms-2 text-tertiary"
                    aria-label={`${t('l6d.ann.removeFilter')}: ${chip.label}`}
                    onClick={() => setFilter(withoutFilter(filter, chip.name))}
                  >
                    ×
                  </button>
                </span>
              ))}
              <Button variant="ghost" onClick={() => setFilter(EMPTY_ANNOTATION_FILTER)}>
                {t('l6.annotations.filter.clear')}
              </Button>
            </div>
          ) : null}

          {loading ? <p className="text-xs text-tertiary">{t('l6.reader.loading')}</p> : null}
          {failed ? (
            <p className="text-sm text-status-danger-text" role="alert">
              {t('l6d.ann.loadError')}
            </p>
          ) : null}

          {!loading && !failed && rows.length === 0 ? (
            <p className="text-xs text-tertiary">{t('l6.reader.noHighlights')}</p>
          ) : null}

          {rows.length > 0 ? (
            <p className="text-xs text-tertiary" role="status">
              {t(count.key, { n: count.n })}
            </p>
          ) : null}

          {filtered.matched > 0 ? (
            <ul className="space-y-1" data-testid="annotation-rows">
              {filtered.rows.map((row, index) => {
                const entry = annotationEntry({
                  id: row.id,
                  quote: row.text,
                  note: row.note,
                  author: null,
                })
                return (
                  <li
                    key={row.id}
                    // Roving tabindex: one stop for the list, never one per highlight.
                    tabIndex={index === 0 ? 0 : -1}
                    aria-label={entry.label}
                    className="rounded-lg border border-neutral-200 px-2 py-1 text-sm dark:border-(--hub-border)"
                  >
                    <span dir="auto" className="line-clamp-2">
                      {entry.quote}
                    </span>
                    {entry.note !== '' ? (
                      <span dir="auto" className="block text-xs text-tertiary">
                        {entry.note}
                      </span>
                    ) : null}
                    <span className="text-xs text-tertiary">
                      {t(
                        `l6.annotations.state.${row.triaged === 1 ? 'kept' : row.triaged === 2 ? 'discarded' : 'new'}`,
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {explanation !== null ? (
            <div className="space-y-1" data-testid="annotation-empty-explanation">
              <p className="text-xs text-tertiary">{t('l6d.ann.nothingMatched')}</p>
              <ul className="text-xs text-tertiary">
                {explanation.without.map((entry) => (
                  <li key={entry.chip.name}>
                    {t('l6d.ann.withoutChip', {
                      chip:
                        entry.chip.labelKey === null ? entry.chip.label : t(entry.chip.labelKey),
                      count: entry.count,
                    })}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="text-xs text-tertiary">
            {MARGIN_MARKERS_ARE_FOCUSABLE
              ? t('l6d.ann.markersFocusable')
              : t('l6d.ann.markersNotFocusable', { count: stops.length })}
          </p>
          <p className="text-xs text-tertiary">
            {t('l6d.ann.quoteLimit', { chars: String(ANNOTATION_LIST_QUOTE_CHARS) })}
          </p>
        </div>
      )}

      <section aria-label={t('l6.report.title')} className="space-y-2" data-testid="a11y-report">
        <h3 className="text-sm font-medium">{t('l6.report.title')}</h3>
        <p className="text-xs text-tertiary">{t('l6d.ann.reportNote')}</p>
        <SelectField
          label={t('l6d.ann.reportLanguage')}
          value={reportLanguage}
          onChange={(event) => setReportLanguage(event.target.value)}
          className="w-40"
          hint={t('l6d.ann.reportLanguageHint')}
        >
          <option value="">{t('l6d.ann.reportLanguageAny')}</option>
          <option value="en">English</option>
          <option value="ar">العربية</option>
        </SelectField>
        <ul className="space-y-1">
          {sources.map((source) => {
            const fact = facts[source.id] ?? {}
            const issues = itemIssues({
              title: source.title,
              kind: kindOf(source),
              taggedPdf: fact.taggedPdf === true,
              captions: fact.captions === true,
              altText: fact.altText === true,
              language: (fact.language ?? '').trim() === '' ? null : (fact.language ?? ''),
            })
            return (
              <li
                key={source.id}
                className="grid justify-items-start gap-1 rounded-lg border border-neutral-200 px-2 py-1 text-xs dark:border-(--hub-border) sm:flex sm:flex-wrap sm:items-center sm:gap-2"
              >
                <span dir="auto" className="min-w-0 flex-1 truncate">
                  {source.title}
                </span>
                <Badge tone={issues.length === 0 ? 'success' : 'warning'}>
                  {issues.length === 0 ? t('l6.report.ok') : t('l6.report.needsWork')}
                </Badge>
                {kindOf(source) === 'pdf' ? (
                  <label className="flex min-w-0 items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11">
                    <input
                      type="checkbox"
                      checked={fact.taggedPdf === true}
                      onChange={(event) => saveFact(source, { taggedPdf: event.target.checked })}
                    />
                    {t(ACCESSIBILITY_ISSUE_KEYS.taggedPdf)}
                  </label>
                ) : null}
                {kindOf(source) === 'video' ? (
                  <label className="flex min-w-0 items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11">
                    <input
                      type="checkbox"
                      checked={fact.captions === true}
                      onChange={(event) => saveFact(source, { captions: event.target.checked })}
                    />
                    {t(ACCESSIBILITY_ISSUE_KEYS.captions)}
                  </label>
                ) : null}
                {kindOf(source) === 'article' || kindOf(source) === 'epub' ? (
                  <label className="flex min-w-0 items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11">
                    <input
                      type="checkbox"
                      checked={fact.altText === true}
                      onChange={(event) => saveFact(source, { altText: event.target.checked })}
                    />
                    {t(ACCESSIBILITY_ISSUE_KEYS.altText)}
                  </label>
                ) : null}
                <label className="flex min-w-0 flex-wrap items-center gap-1">
                  {t(ACCESSIBILITY_ISSUE_KEYS.language)}
                  <input
                    className="input w-full sm:w-20"
                    value={fact.language ?? reportLanguage}
                    onChange={(event) => saveFact(source, { language: event.target.value })}
                    dir="ltr"
                    aria-label={`${t(ACCESSIBILITY_ISSUE_KEYS.language)}: ${source.title}`}
                  />
                </label>
              </li>
            )
          })}
        </ul>
        <p className="text-xs text-tertiary" role="status">
          {t('l6d.ann.reportCounts', {
            ok: String(report.okCount),
            needsWork: String(report.needsWorkCount),
          })}
        </p>
        <Button variant="ghost" onClick={exportReport}>
          {t('l6d.ann.exportReport')}
        </Button>
      </section>
    </Panel>
  )
}
