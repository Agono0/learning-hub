'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { pagesRequest } from '@/lib/pages-api'
import {
  actionName,
  announcementText,
  diagnosticsActionButtons,
  diagnosticsAnnouncement,
  diagnosticsTable,
  diagnosticsReflow,
  reflowClass,
  valueText,
} from '@/lib/link-index-diagnostics'
import { useConfirm } from '@/components/ui/use-confirm'
import type { DiagnosticsAction } from '@learning-hub/core/link-index/diagnostics'
import { QUARANTINE_DAYS } from '@learning-hub/core/link-index/recovery'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'
import { formatMessage } from '@learning-hub/core/i18n/plural'

export interface CorruptionView {
  total: number
  quarantined?: number
  kinds: { kind: string; count: number }[]
  repair: { pages: string[]; full: boolean; key: string; params: { pages: number } }
}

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
    'Built {done, plural, one {# page} other {# pages}}: {changed} changed, {skipped} skipped, {failed} failed, {rows, plural, one {# row} other {# rows}}.',
  'diagnostics.rebuild-failed': 'The rebuild did not finish.',
  'diagnostics.resolution': 'How links resolved',
  'diagnostics.resolution-page-id': 'By page id: {count}',
  'diagnostics.resolution-block-id': 'By block id: {count}',
  'diagnostics.resolution-heading-id': 'By heading: {count}',
  'diagnostics.resolution-alias': 'By alias: {count}',
  'diagnostics.resolution-title': 'By title: {count}',
  'diagnostics.resolution-none': 'Unresolved: {count}',
  'diagnostics.resolution-card-id': 'By card id: {count}',
  'diagnostics.repair': 'Repairs this rebuild reported',
  'diagnostics.repair-alias-removed':
    'The alias {alias} no longer exists, so a link to it is unresolved.',
  'diagnostics.stale':
    '{pages, plural, one {# page} other {# pages}} changed since the last full build, the oldest {seconds}s ago.',
  'diagnostics.stale-now': 'The index matches the pages.',
  'diagnostics.corruption': 'Damaged index rows',
  'diagnostics.corruption-none': 'The index rows are consistent.',
  'diagnostics.corruption-count': '{count} problems found',
  'diagnostics.corruption-unknown-page': '{count} rows point at a page that does not exist',
  'diagnostics.corruption-duplicate-row': '{count} rows repeat the same occurrence',
  'diagnostics.corruption-count-mismatch': '{count} counts disagree with the row table',
  'diagnostics.corruption-foreign-key': '{count} rows fail a foreign key',
  'diagnostics.repair-index': 'Repair the affected pages',
  'diagnostics.repair-done':
    'Repaired {pages, plural, one {# page} other {# pages}}, content untouched.',
  'diagnostics.repair-full': 'The damage is not localised, so the whole index was rebuilt.',
  'diagnostics.repair-none': 'Nothing to repair.',
  'diagnostics.repair-failed': 'The repair did not finish.',
  'diagnostics.version-mismatch':
    'This index was built by another app version ({from} against {to}). Rebuild it to match.',
  'diagnostics.version-current': 'The index version matches the app.',
  'diagnostics.quarantine':
    '{count} damaged rows set aside, kept {days} days and never shown as results.',
  'diagnostics.quarantine-none': 'No damaged rows are set aside.',
  'diagnostics.table.caption': 'Index values, {count} measured',
  'diagnostics.column.label': 'Value',
  'diagnostics.column.value': 'Number',
  'diagnostics.column.measured': 'Read at',
  'diagnostics.avg-rows': 'Links per page',
  'diagnostics.last-build': 'Last full build',
  'diagnostics.last-prune': 'Last prune',
  'diagnostics.lag-writes': 'Pages written since the build',
  'diagnostics.lag-seconds': 'Oldest unindexed write (seconds)',
  'diagnostics.failed-pages': 'Pages that failed to index',
  'diagnostics.quarantined-rows': 'Rows set aside',
  'diagnostics.announce.busy': 'Working on the link index.',
  'diagnostics.announce.done': 'Done. {pages} pages were written.',
  'diagnostics.action.rebuild': 'Rebuild the index',
  'diagnostics.action.prune': 'Remove rows for deleted pages',
  'diagnostics.estimate.rebuild': 'Builds {count} pages.',
  'diagnostics.estimate.prune': 'Removes rows for {count} deleted pages.',
  'diagnostics.prune.confirm.title': 'Remove rows for deleted pages?',
  'diagnostics.prune.confirm.body':
    'Only index rows whose page is gone are removed. Page content is not touched.',
  'diagnostics.prune.confirm.yes': 'Remove the rows',
  'diagnostics.prune.confirm.no': 'Cancel',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  // The fallback copy carries the same plural blocks as the catalog, so it renders through the
  // same formatter: a naive placeholder replace would print the block instead of choosing a form.
  return params ? formatMessage(text, params, 'en') : text
}

/** Findings grouped by kind, so the panel shows one line per kind instead of fifty rows. */
function countKinds(findings: readonly { kind: string }[]): { kind: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const finding of findings) counts.set(finding.kind, (counts.get(finding.kind) ?? 0) + 1)
  return [...counts.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([kind, count]) => ({ kind, count }))
}

/** A timestamp in a short readable form, or the unavailable word when there is none. */
export function diagnosticsStamp(value: number | null, t: Translate = t0): string {
  if (value === null) return t('diagnostics.unavailable')
  return (
    formatMoment(value, currentAppLocale(), 'date', {
      format: { dateStyle: 'medium', timeStyle: 'short' },
    }) ?? ''
  )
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
  corruption = null,
  onRepair,
  version = null,
  actions = null,
  announcePages = null,
  zoom = 100,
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
  /** What the corruption check found (KNW-244). */
  corruption?: CorruptionView | null
  onRepair?: () => void
  /** The stored index version against the app version (KNW-243 rule 4). */
  version?: { stored: number | null; current: number; mismatch: boolean } | null
  /** The actions this build offers, so each button names its estimate (KNW-250). */
  actions?: readonly DiagnosticsAction[] | null
  /** Pages the last build wrote, for the one completion announcement. */
  announcePages?: number | null
  /** Browser zoom, so the table reflows to one value per row at 200 percent. */
  zoom?: number
  t?: Translate
}) {
  const table = diagnosticsTable(values)
  const state = diagnosticsReflow(zoom)
  const announcement = announcementText(
    diagnosticsAnnouncement({ running: busy, pages: announcePages }),
    t,
  )
  const offered = actions === null ? [] : diagnosticsActionButtons(actions)
  const rebuildButton = offered.find((button) => button.action === 'rebuild-workspace') ?? null
  const pruneButton = offered.find((button) => button.action === 'prune-orphans') ?? null
  return (
    <section
      data-testid="link-index-panel"
      aria-label={t('diagnostics.title')}
      aria-busy={busy}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <p role="status" aria-live="polite" data-testid="link-index-announce" className="sr-only">
        {announcement ?? ''}
      </p>
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('diagnostics.title')}
      </h2>
      {error ? (
        <p dir="auto" role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}
      {loading ? (
        <p aria-live="polite" className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
          {t('diagnostics.loading')}
        </p>
      ) : null}
      {notice ? (
        <p aria-live="polite" className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">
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
      {version ? (
        <p
          role={version.mismatch ? 'alert' : 'status'}
          data-testid="link-index-version"
          className="mt-3 text-sm text-neutral-600 dark:text-neutral-300"
        >
          {version.mismatch
            ? t('diagnostics.version-mismatch', { from: version.stored ?? 0, to: version.current })
            : t('diagnostics.version-current')}
        </p>
      ) : null}
      {corruption ? (
        <div className="mt-3" data-testid="link-index-corruption">
          <h3 className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
            {t('diagnostics.corruption')}
          </h3>
          {corruption.total === 0 ? (
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              {t('diagnostics.corruption-none')}
            </p>
          ) : (
            <>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                {t('diagnostics.corruption-count', { count: corruption.total })}
              </p>
              <ul className="mt-1 space-y-1 text-xs text-neutral-600 dark:text-neutral-300">
                {corruption.kinds.map((kind) => (
                  <li key={kind.kind}>
                    {t(`diagnostics.corruption-${kind.kind}`, { count: kind.count })}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="mt-2 min-h-11 rounded-lg border px-3 text-sm"
                disabled={busy}
                onClick={onRepair}
              >
                {t('diagnostics.repair-index')}
              </button>
            </>
          )}
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {(corruption.quarantined ?? 0) === 0
              ? t('diagnostics.quarantine-none')
              : t('diagnostics.quarantine', {
                  count: corruption.quarantined ?? 0,
                  days: QUARANTINE_DAYS,
                })}
          </p>
        </div>
      ) : null}
      <table
        data-testid="link-index-values"
        className={`mt-3 w-full border-collapse text-start ${reflowClass(state)}`}
      >
        <caption className="text-start text-xs text-neutral-500 dark:text-neutral-400">
          {t(table.captionKey, table.params)}
        </caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="text-start text-xs font-medium text-neutral-500 dark:text-neutral-400"
            >
              {t('diagnostics.column.label')}
            </th>
            <th
              scope="col"
              className="text-start text-xs font-medium text-neutral-500 dark:text-neutral-400"
            >
              {t(table.columns[0] ?? 'diagnostics.column.value')}
            </th>
            <th
              scope="col"
              className="text-start text-xs font-medium text-neutral-500 dark:text-neutral-400"
            >
              {t(table.columns[1] ?? 'diagnostics.column.measured')}
            </th>
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr
              key={row.labelKey}
              data-testid={`link-index-value-${row.labelKey}`}
              className="border-t border-neutral-200/60 dark:border-neutral-700/60"
            >
              <th
                scope="row"
                className="py-2 text-start text-xs font-normal text-neutral-500 dark:text-neutral-400"
              >
                {t(row.labelKey)}
              </th>
              <td className="py-2 text-sm text-neutral-800 dark:text-neutral-200">
                {valueText(row, (value) => diagnosticsStamp(value, t), t)}
              </td>
              <td className="py-2 text-xs text-neutral-500 dark:text-neutral-400">
                {diagnosticsStamp(row.measuredAt, t)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onRebuild}
          aria-label={
            rebuildButton === null ? t('diagnostics.rebuild') : actionName(rebuildButton, t)
          }
          className="min-h-11 rounded-xl border border-neutral-300/80 px-3 text-sm text-neutral-800 disabled:opacity-40 dark:border-neutral-600/80 dark:text-neutral-200"
        >
          {t('diagnostics.rebuild')}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onPrune}
          aria-label={pruneButton === null ? t('diagnostics.prune') : actionName(pruneButton, t)}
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
  const [corruption, setCorruption] = useState<CorruptionView | null>(null)
  const [actions, setActions] = useState<DiagnosticsAction[] | null>(null)
  const [announcePages, setAnnouncePages] = useState<number | null>(null)
  const { ask, confirmDialog } = useConfirm()
  const [version, setVersion] = useState<{
    stored: number | null
    current: number
    mismatch: boolean
  } | null>(null)

  const load = useCallback(
    async (options?: { quiet?: boolean }): Promise<boolean> => {
      setLoading(true)
      try {
        const body = await pagesRequest<{
          values: DiagnosticsValue[]
          resolution?: Record<string, number>
          stale?: { changedPages: number; oldestChangeAt: number | null }
          corruption?: {
            total: number
            quarantined?: number
            findings: { kind: string }[]
            repair: CorruptionView['repair']
          }
          version?: { stored: number | null; current: number; action: { action: string } }
          actions?: DiagnosticsAction[]
        }>('link-index/diagnostics', workspaceId)
        setValues(body.values)
        setActions(body.actions ?? null)
        setResolution(body.resolution ?? null)
        setStale(body.stale ?? null)
        setVersion(
          body.version
            ? {
                stored: body.version.stored,
                current: body.version.current,
                mismatch: body.version.action.action === 'rebuild',
              }
            : null,
        )
        setCorruption(
          body.corruption
            ? {
                total: body.corruption.total,
                quarantined: body.corruption.quarantined ?? 0,
                kinds: countKinds(body.corruption.findings),
                repair: body.corruption.repair,
              }
            : null,
        )
        setError(null)
        return true
      } catch {
        if (!options?.quiet) setError(translate('diagnostics.failed'))
        return false
      } finally {
        setLoading(false)
      }
    },
    [workspaceId, translate],
  )

  useEffect(() => {
    void load()
  }, [load])

  const prune = useCallback(async () => {
    const agreed = await ask({
      title: translate('diagnostics.prune.confirm.title'),
      description: translate('diagnostics.prune.confirm.body'),
      confirmLabel: translate('diagnostics.prune.confirm.yes'),
      cancelLabel: translate('diagnostics.prune.confirm.no'),
      destructive: true,
    })
    if (!agreed) return
    setBusy(true)
    setError(null)
    try {
      const body = await pagesRequest<{ removed: number }>(
        'link-index/diagnostics',
        workspaceId,
        'POST',
        { action: 'prune-orphans' },
      )
      const pruned = translate('diagnostics.pruned', { count: body.removed })
      setNotice(
        (await load({ quiet: true })) ? pruned : `${pruned} ${translate('common.refresh-failed')}`,
      )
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
      setAnnouncePages(body.progress.pagesDone)
      const rebuilt = translate('diagnostics.rebuild-done', {
        done: body.progress.pagesDone,
        changed: body.summary.changed,
        skipped: body.summary.skipped,
        failed: body.summary.failed,
        rows: body.summary.rows,
      })
      setRebuildLine(
        (await load({ quiet: true }))
          ? rebuilt
          : `${rebuilt} ${translate('common.refresh-failed')}`,
      )
    } catch {
      setError(translate('diagnostics.rebuild-failed'))
      setRebuildLine(null)
    } finally {
      setBusy(false)
    }
  }, [workspaceId, load, translate])

  const repairCorruption = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const body = await pagesRequest<{ repaired: number; full: boolean; findings: number }>(
        'link-index/diagnostics',
        workspaceId,
        'POST',
        { action: 'repair-corruption' },
      )
      const repaired =
        body.findings === 0
          ? translate('diagnostics.repair-none')
          : translate('diagnostics.repair-done', { pages: body.repaired }) +
            (body.full ? ` ${translate('diagnostics.repair-full')}` : '')
      setNotice(
        (await load({ quiet: true }))
          ? repaired
          : `${repaired} ${translate('common.refresh-failed')}`,
      )
    } catch {
      setError(translate('diagnostics.repair-failed'))
    } finally {
      setBusy(false)
    }
  }, [workspaceId, load, translate])

  return (
    <>
      {confirmDialog}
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
        corruption={corruption}
        onRepair={() => void repairCorruption()}
        version={version}
        actions={actions}
        announcePages={announcePages}
        t={translate}
      />
    </>
  )
}
