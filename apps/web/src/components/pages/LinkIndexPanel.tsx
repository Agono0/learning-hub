'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import type { Translate } from './SuggestionPanel'

interface DiagnosticsValue {
  key: string
  value: number | null
  unavailable: boolean
  measuredAt: number
}

const FALLBACK: Record<string, string> = {
  'diagnostics.title': 'Link index',
  'diagnostics.loading': 'Reading the link index',
  'diagnostics.failed': 'The link index numbers could not be read.',
  'diagnostics.prune': 'Remove rows for deleted pages',
  'diagnostics.pruned': 'Removed {count} rows.',
  'diagnostics.unavailable': 'Not measured',
  'diagnostics.rows': 'Link rows',
  'diagnostics.pages': 'Pages indexed',
  'diagnostics.avgRows': 'Links per page',
  'diagnostics.lastBuildAt': 'Last full build',
  'diagnostics.rebuild': 'Rebuild the index',
  'diagnostics.rebuild-progress': '{done} of {total} pages',
  'diagnostics.rebuild-done':
    'Built {done} pages: {changed} changed, {skipped} skipped, {failed} failed, {rows} rows.',
  'diagnostics.rebuild-failed': 'The rebuild did not finish.',
  'diagnostics.resolution': 'How links resolved',
  'diagnostics.resolution-page-id': 'By page id: {count}',
  'diagnostics.resolution-block-id': 'By block id: {count}',
  'diagnostics.resolution-heading-id': 'By heading: {count}',
  'diagnostics.resolution-alias': 'By alias: {count}',
  'diagnostics.resolution-title': 'By title: {count}',
  'diagnostics.resolution-none': 'Unresolved: {count}',
  'diagnostics.repair': 'Repairs this rebuild reported',
  'diagnostics.repair-alias-removed':
    'The alias {alias} no longer exists, so a link to it is unresolved.',
  'diagnostics.stale':
    '{pages} pages changed since the last full build, the oldest {seconds}s ago.',
  'diagnostics.stale-now': 'The index matches the pages.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

/** A timestamp in a short readable form, or the unavailable word when there is none. */
export function diagnosticsStamp(value: number | null, t: Translate = t0): string {
  if (value === null) return t('diagnostics.unavailable')
  return new Date(value).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })
}

/**
 * The link index diagnostics page (spec 05 KNW-249, KNW-250): the numbers the core lists, each with
 * when it was read, and the prune action. A value this build cannot measure says so instead of
 * showing a zero.
 */
export function LinkIndexPanelView({
  values,
  loading,
  error,
  notice,
  busy,
  onPrune,
  onRebuild,
  rebuildLine = null,
  resolution = null,
  repair = [],
  stale = null,
  t = t0,
}: {
  values: readonly DiagnosticsValue[]
  loading: boolean
  error: string | null
  notice: string | null
  busy: boolean
  onPrune: () => void
  onRebuild: () => void
  rebuildLine?: string | null
  /** Rows counted by the step that resolved them (KNW-247). */
  resolution?: Record<string, number> | null
  /** Lines a rebuild reported, such as an alias that was removed. */
  repair?: readonly { key: string; params: Record<string, string> }[]
  /** Pages written after the last full build (KNW-243). */
  stale?: { changedPages: number; oldestChangeAt: number | null } | null
  t?: Translate
}) {
  return (
    <section
      data-testid="link-index-panel"
      aria-label={t('diagnostics.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('diagnostics.title')}
      </h2>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}
      {loading ? (
        <p role="status" className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
          {t('diagnostics.loading')}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">
          {notice}
        </p>
      ) : null}
      {stale ? (
        <p
          role="status"
          data-testid="link-index-stale"
          className="mt-3 text-sm text-neutral-600 dark:text-neutral-300"
        >
          {stale.changedPages === 0
            ? t('diagnostics.stale-now')
            : t('diagnostics.stale', {
                pages: stale.changedPages,
                seconds:
                  stale.oldestChangeAt === null
                    ? 0
                    : Math.max(0, Math.floor((Date.now() - stale.oldestChangeAt) / 1000)),
              })}
        </p>
      ) : null}
      <dl className="mt-3 grid grid-cols-2 gap-2">
        {values.map((value) => (
          <div
            key={value.key}
            className="rounded-xl bg-neutral-900/[0.03] px-3 py-2 dark:bg-white/5"
          >
            <dt className="text-xs text-neutral-500 dark:text-neutral-400">{t(value.key)}</dt>
            <dd className="text-sm text-neutral-800 dark:text-neutral-200">
              {value.unavailable || value.value === null
                ? t('diagnostics.unavailable')
                : value.key === 'diagnostics.lastBuildAt'
                  ? diagnosticsStamp(value.value, t)
                  : String(value.value)}
            </dd>
          </div>
        ))}
      </dl>
      {resolution ? (
        <div className="mt-3" data-testid="link-index-resolution">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('diagnostics.resolution')}
          </p>
          <ul className="text-sm text-neutral-800 dark:text-neutral-200">
            {Object.entries(resolution).map(([kind, count]) => (
              <li key={kind}>{t(`diagnostics.resolution-${kind}`, { count })}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {repair.length > 0 ? (
        <div className="mt-3" data-testid="link-index-repair">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('diagnostics.repair')}
          </p>
          <ul className="text-sm text-neutral-800 dark:text-neutral-200">
            {repair.map((line, i) => (
              <li key={`${line.key}-${i}`}>
                {line.key === 'index.resolve.alias-removed'
                  ? t('diagnostics.repair-alias-removed', line.params)
                  : line.key}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {rebuildLine ? (
        <p role="status" className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">
          {rebuildLine}
        </p>
      ) : null}
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onRebuild}
          className="min-h-11 rounded-xl border border-neutral-300/80 px-3 text-sm text-neutral-800 disabled:opacity-40 dark:border-neutral-600/80 dark:text-neutral-200"
        >
          {t('diagnostics.rebuild')}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onPrune}
          className="min-h-11 rounded-xl border border-neutral-300/80 px-3 text-sm text-neutral-800 disabled:opacity-40 dark:border-neutral-600/80 dark:text-neutral-200"
        >
          {t('diagnostics.prune')}
        </button>
      </div>
    </section>
  )
}

/** The panel wired to the diagnostics route. */
export function LinkIndexPanel({ workspaceId, t }: { workspaceId: string; t?: Translate }) {
  const translate = t ?? t0
  const [values, setValues] = useState<DiagnosticsValue[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [rebuildLine, setRebuildLine] = useState<string | null>(null)
  const [resolution, setResolution] = useState<Record<string, number> | null>(null)
  const [repair, setRepair] = useState<{ key: string; params: Record<string, string> }[]>([])
  const [stale, setStale] = useState<{
    changedPages: number
    oldestChangeAt: number | null
  } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const body = await pagesRequest<{
        values: DiagnosticsValue[]
        resolution?: Record<string, number>
        stale?: { changedPages: number; oldestChangeAt: number | null }
      }>('link-index/diagnostics', workspaceId)
      setValues(body.values)
      setResolution(body.resolution ?? null)
      setStale(body.stale ?? null)
      setError(null)
    } catch {
      setError(translate('diagnostics.failed'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const prune = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const body = await pagesRequest<{ removed: number }>(
        'link-index/diagnostics',
        workspaceId,
        'POST',
        { action: 'prune-orphans' },
      )
      setNotice(translate('diagnostics.pruned', { count: body.removed }))
      await load()
    } catch {
      setError(translate('diagnostics.failed'))
    } finally {
      setBusy(false)
    }
  }, [workspaceId, load, translate])

  const rebuild = useCallback(async () => {
    setBusy(true)
    setError(null)
    setRebuildLine(translate('diagnostics.rebuild-progress', { done: 0, total: 0 }))
    try {
      const body = await pagesRequest<{
        progress: { pagesDone: number; pagesTotal: number }
        summary: { changed: number; skipped: number; failed: number; rows: number }
        repair?: { key: string; params: Record<string, string> }[]
      }>('link-index/diagnostics', workspaceId, 'POST', { action: 'rebuild-workspace' })
      setRepair(body.repair ?? [])
      setRebuildLine(
        translate('diagnostics.rebuild-done', {
          done: body.progress.pagesDone,
          changed: body.summary.changed,
          skipped: body.summary.skipped,
          failed: body.summary.failed,
          rows: body.summary.rows,
        }),
      )
      await load()
    } catch {
      setError(translate('diagnostics.rebuild-failed'))
      setRebuildLine(null)
    } finally {
      setBusy(false)
    }
  }, [workspaceId, load, translate])

  return (
    <LinkIndexPanelView
      values={values}
      loading={loading}
      error={error}
      notice={notice}
      busy={busy}
      onPrune={() => void prune()}
      onRebuild={() => void rebuild()}
      rebuildLine={rebuildLine}
      resolution={resolution}
      repair={repair}
      stale={stale}
      t={translate}
    />
  )
}
