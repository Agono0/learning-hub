'use client'

/**
 * The task-import sheet's markup (19.08). Pure props, so the markup is checked in a test.
 *
 * The order is the spec's: paste the file, see what every row would do, then commit with the counts
 * that were shown. A commit whose counts no longer match is refused by the route, and the panel says
 * so instead of retrying with the new numbers, because that would be a different preview (rule 3).
 */
import React, { useState } from 'react'

// The lanes this panel paints, in this surface's module graph before it renders.
import './tasks-lane-catalogs'

export interface PreviewRowView {
  row: number
  action: 'create' | 'merge' | 'skip'
  reason?: string
  title?: string
  dueDate?: string
  minutes?: number | null
  minutesIgnored?: boolean
  fills?: string[]
}

export interface PreviewView {
  rows: PreviewRowView[]
  counts: { create: number; merge: number; skip: number }
  skipped: { row: number; reason: string }[]
}

export interface BatchView {
  id: string
  rowCount: number
  createdAt: number
  undoneAt: number | null
  created: number
  filled: number
}

export interface PlanImportPanelProps {
  preview: PreviewView | null
  batches: BatchView[]
  busy: boolean
  lang: 'en' | 'ar'
  onPreview: (csv: string) => void
  onCommit: () => void
  onUndo: (batchId: string) => void
  t: { t: (key: string, vars?: Record<string, string | number>) => string }
}

const date = (ms: number, lang: 'en' | 'ar') =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium' }).format(
    new Date(ms),
  )

export function PlanImportPanel({
  preview,
  batches,
  busy,
  lang,
  onPreview,
  onCommit,
  onUndo,
  t,
}: PlanImportPanelProps) {
  const [csv, setCsv] = useState('')

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold">{t.t('planShare.import.title')}</h1>
        <p className="mt-1 text-sm opacity-70">{t.t('planShare.import.intro')}</p>
      </header>

      <section className="space-y-2">
        <label className="text-sm opacity-70" htmlFor="import-csv">
          {t.t('planShare.import.paste')}
        </label>
        <textarea
          id="import-csv"
          className="min-h-32 w-full rounded-xl border p-3 font-mono text-xs"
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder={'title,due date,minutes\nRead chapter 4,2027-01-20,45'}
        />
        <button
          type="button"
          className="rounded-lg border px-3 py-1.5 font-medium disabled:opacity-50"
          disabled={busy || csv.trim() === ''}
          onClick={() => onPreview(csv)}
        >
          {t.t('planShare.import.preview')}
        </button>
      </section>

      {preview ? (
        <section className="space-y-3">
          <p className="text-sm">
            {t.t('planShare.import.counts', {
              create: String(preview.counts.create),
              merge: String(preview.counts.merge),
              skip: String(preview.counts.skip),
            })}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-start opacity-70">
                  <th className="py-1 pe-2">#</th>
                  <th className="py-1 pe-2">{t.t('planShare.import.col.title')}</th>
                  <th className="py-1 pe-2">{t.t('planShare.import.col.due')}</th>
                  <th className="py-1">{t.t('planShare.import.col.action')}</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.row} className="border-t">
                    <td className="py-1 pe-2 opacity-60">{row.row}</td>
                    <td className="py-1 pe-2">{row.title ?? '—'}</td>
                    <td className="py-1 pe-2">{row.dueDate ?? '—'}</td>
                    <td className="py-1">
                      {t.t(`planShare.import.action.${row.action}`)}
                      {row.reason ? ` · ${t.t(`planShare.import.reason.${row.reason}`)}` : ''}
                      {row.minutesIgnored ? ` · ${t.t('planShare.import.minutesIgnored')}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            className="rounded-lg border px-3 py-1.5 font-medium disabled:opacity-50"
            disabled={busy || preview.counts.create + preview.counts.merge === 0}
            onClick={onCommit}
          >
            {t.t('planShare.import.commit')}
          </button>
        </section>
      ) : null}

      <section className="space-y-2">
        <h2 className="font-medium">{t.t('planShare.import.batches')}</h2>
        {!batches?.length ? (
          <p className="text-sm opacity-70">{t.t('planShare.import.noBatches')}</p>
        ) : null}
        <ul className="space-y-2">
          {(batches ?? []).map((batch) => (
            <li
              key={batch.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm"
            >
              <span className="opacity-60">{date(batch.createdAt, lang)}</span>
              <span>
                {t.t('planShare.import.batchLine', {
                  rows: String(batch.rowCount),
                  created: String(batch.created),
                  filled: String(batch.filled),
                })}
              </span>
              {batch.undoneAt === null ? (
                <button
                  type="button"
                  className="rounded-lg border px-2 py-0.5"
                  disabled={busy}
                  onClick={() => onUndo(batch.id)}
                >
                  {t.t('planShare.import.undo')}
                </button>
              ) : (
                <span className="text-xs opacity-60">{t.t('planShare.import.undone')}</span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
