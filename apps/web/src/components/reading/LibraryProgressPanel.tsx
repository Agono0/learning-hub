'use client'

/**
 * Library progress (18/30 PRG-001, PRG-008).
 *
 * Every source in the reading library shows how far the reader got: a bar and the number the bar is
 * a picture of, because a bar alone is a guess at a figure the reader is entitled to read. Progress
 * is pages when the document has pages and percent when it does not, and the two are never mixed in
 * one sort. Marking a document finished or unread is one action that sets both the status and the
 * position, so a row can never say done at 40 percent.
 *
 * The same rows are what the progress export writes: the stored percent, the status, and a note in
 * `status_note` for a status this build does not know, instead of quietly repairing the row.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { formatAppNumber } from '@/lib/format'
import Link from 'next/link'
import { Download } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui'
import {
  markRow,
  progressView,
  sortRows,
  statusKey,
  type LibraryRow,
  type ProgressSort,
} from '@learning-hub/core/reading/library-progress'
import { libraryRowFromSource } from '@learning-hub/core/reading/library-view'
import {
  exportRows,
  fileName,
  toCsv,
  toJson,
  type HighlightCounts,
  type SourceRow as ProgressSource,
} from '@learning-hub/core/reading/progress-export'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { type LibrarySourceRow } from '@/lib/reading-library-query'
import './reading-lane-catalogs'

/** One annotation from `/api/highlights`, narrowed to its source and triage state. */
interface AnnotationRow {
  id: number
  sourceId: number
  triaged: number
}

const SORTS: readonly { key: ProgressSort; labelKey: string }[] = [
  { key: 'progress', labelKey: 'l6b.progress.sort.progress' },
  { key: 'title', labelKey: 'l6b.progress.sort.title' },
  { key: 'lastOpened', labelKey: 'l6b.progress.sort.lastOpened' },
]

function download(name: string, body: string, type: string): void {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

export function LibraryProgressPanel({
  className,
  variant = 'full',
  sources: handed,
  sourcesFailed = false,
}: {
  className?: string
  /**
   * `export` keeps the sort, the export and the counts and drops the row list, for a page that
   * already lists the same sources: `/reading` does, in its shelf (issue #2373).
   */
  variant?: 'full' | 'export'
  /**
   * The library rows the page already read, or `null` while that read is in flight. Undefined keeps
   * this panel's own read, for a caller with no library of its own to hand over. `/reading` mounts
   * three surfaces over one list, and each of them asking for it was three reads of one thing per
   * page open (#2373).
   */
  sources?: LibrarySourceRow[] | null
  /** The page's read failed, so the panel says so instead of showing an empty library. */
  sourcesFailed?: boolean
}) {
  const { t, dir } = useReadingTranslator()
  const [sources, setSources] = useState<LibrarySourceRow[] | null>(handed ?? null)
  const [annotations, setAnnotations] = useState<AnnotationRow[]>([])
  const [sort, setSort] = useState<ProgressSort>('progress')
  const [error, setError] = useState<string | null>(sourcesFailed ? 'l6b.progress.loadError' : null)
  const [notice, setNotice] = useState<string | null>(null)
  // One read owner: the page when it hands the rows over, this panel otherwise.
  const ownsLibrary = handed === undefined

  const load = useCallback(async () => {
    try {
      const highlights = await apiGet<{ highlights?: AnnotationRow[] }>('/api/highlights')
      setAnnotations(highlights.highlights ?? [])
      if (ownsLibrary) {
        const library = await apiGet<{ sources?: LibrarySourceRow[] }>('/api/reading')
        setSources(library.sources ?? [])
      }
      if (!sourcesFailed) setError(null)
    } catch {
      setError('l6b.progress.loadError')
    }
  }, [ownsLibrary, sourcesFailed])

  useEffect(() => {
    void load()
  }, [load])

  // The page's rows land after this panel mounts, and a saved position replaces them in place.
  useEffect(() => {
    if (handed !== undefined) setSources(handed)
  }, [handed])

  const rows = useMemo(() => (sources ?? []).map(libraryRowFromSource), [sources])
  const ordered = useMemo(() => sortRows(rows, sort), [rows, sort])

  /** One action, both fields: the status and the position move together. */
  const mark = useCallback(
    async (row: LibraryRow, action: 'finished' | 'unread') => {
      const next = markRow(row, action)
      try {
        await apiSend(`/api/reading/${next.id}`, 'PATCH', {
          status: next.status,
          position: next.percent,
        })
      } catch {
        setError('l6b.progress.saveError')
        return
      }
      setSources((prev) =>
        (prev ?? []).map((source) =>
          String(source.id) === next.id
            ? { ...source, status: next.status, position: next.percent ?? source.position }
            : source,
        ),
      )
      setNotice(
        action === 'finished'
          ? t('l6b.progress.notice.finished', { title: row.title })
          : t('l6b.progress.notice.unread', { title: row.title }),
      )
    },
    [t],
  )

  const countsFor = useCallback(
    (sourceId: string): HighlightCounts => {
      const mine = annotations.filter((row) => String(row.sourceId) === sourceId)
      return { total: mine.length, kept: mine.filter((row) => row.triaged === 1).length }
    },
    [annotations],
  )

  const exportProgress = useCallback(
    (format: 'csv' | 'json') => {
      const exportable: ProgressSource[] = (sources ?? []).map((source) => ({
        id: String(source.id),
        title: source.title,
        kind: source.kind,
        url: source.url ?? null,
        status: source.status,
        position: source.position,
        priority: source.priority,
        addedAt: source.addedAt ?? '',
        lastReadAt: source.lastReadAt ?? null,
        content: source.content ?? '',
      }))
      const rowsOut = exportRows(exportable, countsFor)
      const now = new Date().toISOString()
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      const name = fileName(now, format, zone)
      if (format === 'csv') download(name, toCsv(rowsOut), 'text/csv;charset=utf-8')
      else download(name, toJson(rowsOut, now), 'application/json')
      setNotice(t('l6b.progress.notice.exported', { n: rowsOut.length, name }))
    },
    [sources, countsFor, t],
  )

  if (error) {
    return (
      <section className={className} role="alert">
        <p className="text-sm text-danger-text">{t(error)}</p>
        <Button variant="secondary" className="mt-2" onClick={() => void load()}>
          {t('l6b.progress.retry')}
        </Button>
      </section>
    )
  }

  if (sources === null) {
    return (
      <section className={className} role="status">
        <p className="text-sm text-secondary">{t('l6b.progress.loading')}</p>
      </section>
    )
  }

  return (
    <section
      className={className}
      aria-label={t('l6b.progress.section')}
      dir={dir}
      data-library-progress
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t('l6b.progress.title')}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label={t('l6b.progress.sortLabel')} className="flex gap-1">
            {SORTS.map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={sort === option.key}
                onClick={() => setSort(option.key)}
                className={
                  sort === option.key
                    ? 'rounded-lg bg-ac-text/10 px-2 py-1 text-xs font-medium'
                    : 'rounded-lg px-2 py-1 text-xs text-secondary'
                }
              >
                {t(option.labelKey)}
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            className="text-xs"
            icon={<Download className="h-3.5 w-3.5" />}
            onClick={() => exportProgress('csv')}
          >
            {t('s5rv5y.export.csv')}
          </Button>
          <Button
            variant="ghost"
            className="text-xs"
            icon={<Download className="h-3.5 w-3.5" />}
            onClick={() => exportProgress('json')}
          >
            {t('s5rv5y.export.json')}
          </Button>
        </div>
      </div>

      {notice ? (
        <p className="mb-2 text-xs text-tertiary" role="status">
          {notice}
        </p>
      ) : null}

      {variant === 'export' ? null : ordered.length === 0 ? (
        <p className="text-sm text-tertiary">{t('l6b.progress.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {ordered.map((row) => {
            const view = progressView(row, dir === 'rtl' ? 'rtl' : 'ltr', formatAppNumber)
            return (
              <li
                key={row.id}
                className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    className="text-sm font-medium underline-offset-2 hover:underline"
                    href={`/reading/book/${row.id}`}
                  >
                    {row.title}
                  </Link>
                  <span className="text-xs text-secondary">
                    {view.label} · {t(statusKey(view))}
                  </span>
                </div>
                <div
                  className="mt-2 h-1.5 w-full overflow-hidden rounded bg-black/10 dark:bg-white/10"
                  role="progressbar"
                  aria-valuenow={view.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={t('l6b.progress.barLabel', { title: row.title, label: view.label })}
                >
                  <div
                    className="h-full rounded bg-ac-text/70"
                    style={{
                      width: `${view.percent}%`,
                      marginInlineStart: view.fill === 'end' ? 'auto' : undefined,
                    }}
                  />
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
                    onClick={() => void mark(row, 'finished')}
                  >
                    {t('l6b.progress.markFinished')}
                  </button>
                  <button
                    type="button"
                    className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
                    onClick={() => void mark(row, 'unread')}
                  >
                    {t('l6b.progress.markUnread')}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <p className="mt-2 text-xs text-tertiary">{t('l6b.progress.exportNote')}</p>
    </section>
  )
}
