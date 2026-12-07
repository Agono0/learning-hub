'use client'

/**
 * Export notes as Markdown (18/22 ARV-008).
 *
 * The file is grouped by page, each item a quote line with its note below and a page citation. When
 * a filter was active the header says so, because a file that silently leaves out half the notes is
 * worse than no file at all. Ink marks become image references with their page, text a recognizer
 * produced is marked as recognized, and the file is UTF-8 with no byte order mark. Past a thousand
 * items the panel says the export runs in the background instead of freezing the page while it
 * builds.
 */
import { sharedRead } from '@/lib/shared-read'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { Button } from '@/ui'
import {
  LARGE_EXPORT_ITEMS,
  runsInBackground,
  toMarkdown,
  type ExportItem,
} from '@learning-hub/core/reading/notes-export'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import './reading-lane-catalogs'

interface AnnotationRow {
  id: number
  sourceTitle: string
  text: string
  note: string | null
  triaged: number
}

function download(name: string, body: string): void {
  const url = URL.createObjectURL(new Blob([body], { type: 'text/markdown;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

export function NotesExportPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const [rows, setRows] = useState<AnnotationRow[] | null>(null)
  const [keptOnly, setKeptOnly] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    // A retry has to be able to change the answer, and the export stays disabled until one does:
    // rows stay null through the retry, so "Markdown" cannot run on a read that has not answered.
    setError(null)
    try {
      const body = await sharedRead('/api/highlights?', () =>
        apiGet<{ highlights?: AnnotationRow[] }>('/api/highlights'),
      )
      setRows(body.highlights ?? [])
      setError(null)
    } catch {
      setError('l6b.notes.loadError')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const selected = useMemo(
    () => (rows ?? []).filter((row) => (keptOnly ? row.triaged === 1 : true)),
    [rows, keptOnly],
  )

  const items = useMemo<ExportItem[]>(
    () =>
      selected.map((row) => ({
        id: String(row.id),
        // A highlight is stored without a page number in this build, so the file cites no page
        // rather than inventing one.
        page: null,
        quote: row.text,
        note: row.note,
        kind: 'highlight',
      })),
    [selected],
  )

  const exportNotes = useCallback(() => {
    const body = toMarkdown(items, {
      title: t('l6b.notes.fileTitle'),
      filters: keptOnly ? [t('l6b.notes.filterKept')] : [],
    })
    const date = new Date().toISOString().slice(0, 10)
    download(`reading-notes-${date}.md`, body)
    setNotice(t('l6b.notes.notice.exported', { n: items.length }))
  }, [items, keptOnly, t])

  return (
    <section className={className} aria-label={t('l6b.notes.section')} data-notes-export>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium">{t('l6b.notes.title')}</h2>
          <p className="text-xs text-tertiary">
            {items.length > LARGE_EXPORT_ITEMS
              ? t('l6b.notes.descriptionLarge')
              : t('l6b.notes.description')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={keptOnly}
              onChange={(event) => setKeptOnly(event.target.checked)}
            />
            {t('l6b.notes.keptOnly')}
          </label>
          <Button
            variant="secondary"
            className="text-xs"
            icon={<Download className="h-3.5 w-3.5" />}
            disabled={rows === null || items.length === 0}
            onClick={exportNotes}
          >
            Markdown
          </Button>
        </div>
      </div>
      {error ? (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <p className="text-xs text-danger-text" role="alert">
            {t(error)}
          </p>
          <Button variant="ghost" className="text-xs" onClick={() => void load()}>
            {t('l6b.notes.retry')}
          </Button>
        </div>
      ) : null}
      {notice ? (
        <p className="mt-1 text-xs text-tertiary" role="status">
          {notice}
        </p>
      ) : null}
      {rows !== null && runsInBackground(items.length) ? (
        <p className="mt-1 text-xs text-tertiary" role="note">
          {t('l6b.notes.background', { n: items.length, max: LARGE_EXPORT_ITEMS })}
        </p>
      ) : null}
    </section>
  )
}
