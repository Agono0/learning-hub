'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { apiGet, apiSend } from '@/lib/transport'
import {
  groupByDay,
  type RestoreChoice,
  type RestoreCompany,
} from '@learning-hub/core/history/index'
import type { Translate } from './SuggestionPanel'
import { SnapshotScopeNote } from './SnapshotScopeNote'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'history.title': 'Version history',
  'history.day': '{date} ({count})',
  'history.load-more': 'Load more',
  'history.empty': 'No earlier versions of this page yet.',
  'history.version': 'Version {version}',
  'history.current': 'Current',
  'history.pinned': 'Pinned',
  'history.compare': 'Compare with now',
  'history.pin': 'Pin',
  'history.name': 'Name this version',
  'history.name-placeholder': 'For example: before the rewrite',
  'history.name-save': 'Save name',
  'history.name-cancel': 'Cancel',
  'history.unpin': 'Unpin',
  'history.export': 'Export',
  'history.export-json': 'JSON',
  'history.export-md': 'Markdown',
  'history.unpinned-purge-now':
    'Unpinned. This version is already outside the retention rules and goes on the next cleanup.',
  'history.unpinned-purge-at':
    'Unpinned. Under the retention rules this version stays until {date}.',
  'history.unpinned-kept': 'Unpinned. This workspace keeps history forever, so nothing purges it.',
  'history.restore': 'Restore this version',
  'history.restore-confirm': 'Restore version {version}? The page now is saved first.',
  'history.restore-yes': 'Yes, restore',
  'history.restore-no': 'Cancel',
  'history.company.present':
    'People on this page now: {count}. Restoring now replaces the page under them.',
  'history.company.editing': 'Editing right now: {count}.',
  'history.company.wait': 'Wait until they leave',
  'history.company.notify': 'Tell them and restore',
  'history.company.waiting':
    'Waiting for {count} to leave the page. The restore runs once it is empty.',
  'history.company.stop-waiting': 'Stop waiting',
  'history.restored': 'Restored as version {version}.',
  'history.diff': '{added} added, {removed} removed, {changed} changed, {moved} moved',
  'history.diff-none': 'No differences from now.',
  'history.failed': 'The history could not be read.',
  'history.cleanup': 'Clean up old versions',
  'history.cleanup-none': 'Nothing to clean up: every version is still kept.',
  'history.cleanup-plan': '{count} old versions can go, {kept} stay.',
  'history.cleanup-confirm':
    'Delete {count} old versions? Pinned versions and the newest one stay.',
  'history.cleanup-yes': 'Yes, delete them',
  'history.cleanup-done': '{count} old versions deleted.',
  'history.repair-needed': 'Some older versions are damaged and can no longer be read.',
  'history.repair': 'Repair history',
  'history.repair-done': 'History repaired: {count} damaged versions removed.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

/** Versions read at a time: the spec's 30 (PGS-330 rule 4). */
export const HISTORY_PAGE = 30

export interface HistoryRow {
  version: number
  createdAt: number
  reason: string
  kind: string
  pinned: boolean
  name: string | null
  title: string
  bytes: number
}

export interface HistoryDiffCounts {
  added: number
  removed: number
  changed: number
  moved: number
}

/** A short readable date for a version row. */
/** A day header: the date alone, so two versions on one day share one header (PGS-330 rule 2). */
export function versionDay(createdAt: number): string {
  return (
    formatMoment(createdAt, currentAppLocale(), 'date', {
      format: { day: 'numeric', month: 'short', year: 'numeric' },
    }) ?? ''
  )
}

export function versionDate(createdAt: number): string {
  return (
    formatMoment(createdAt, currentAppLocale(), 'date', {
      format: {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        year: undefined,
      },
    }) ?? ''
  )
}

/** Which stored versions the retention rules would delete, as the route returns it. */
export interface HistoryCleanupPlan {
  remove: number[]
  kept: number
  total: number
}

/**
 * Version history (spec 04 PGS-330 to PGS-335): the versions of a page, comparing one with the page
 * now, pinning a version that must survive retention, and restoring a version. A restore asks first
 * because it replaces the page, and it says which new version it wrote.
 */
export function HistoryPanelView({
  versions,
  versionsAnswered = true,
  newest = 0,
  compare = null,
  confirmVersion = null,
  restoredVersion = null,
  onCompare,
  onUnpin,
  onAskRestore,
  onRestore,
  onCancelRestore,
  hasMore = false,
  onLoadMore,
  namingVersion = null,
  nameDraft = '',
  onAskName,
  onNameDraft,
  onSaveName,
  onCancelName,
  cleanup = null,
  cleanupConfirm = false,
  cleanupResult = null,
  onPlanCleanup,
  onApplyCleanup,
  onCancelCleanup,
  repairNeeded = false,
  repairResult = null,
  onRepair,
  unpinNotice = null,
  exportHref = null,
  company = null,
  waitingVersion = null,
  onChooseCompany,
  onStopWaiting,
  t = t0,
}: {
  versions: readonly HistoryRow[]
  /** Whether the version read has answered at least once. A failed read is not an empty history. */
  versionsAnswered?: boolean
  newest?: number
  compare?: { version: number; counts: HistoryDiffCounts } | null
  confirmVersion?: number | null
  restoredVersion?: number | null
  onCompare?: (version: number) => void
  onUnpin?: (version: number) => void
  onAskRestore?: (version: number) => void
  onRestore?: (version: number) => void
  onCancelRestore?: () => void
  hasMore?: boolean
  onLoadMore?: () => void
  namingVersion?: number | null
  nameDraft?: string
  onAskName?: (version: number) => void
  onNameDraft?: (value: string) => void
  onSaveName?: (version: number) => void
  onCancelName?: () => void
  cleanup?: HistoryCleanupPlan | null
  cleanupConfirm?: boolean
  cleanupResult?: number | null
  onPlanCleanup?: () => void
  onApplyCleanup?: () => void
  onCancelCleanup?: () => void
  repairNeeded?: boolean
  repairResult?: number | null
  onRepair?: () => void
  /** Shown after an unpin: when the version will be purged under the retention rules. */
  unpinNotice?: string | null
  /** Builds the download URL for one version, when the export route is available. */
  exportHref?: ((version: number, format: 'json' | 'markdown') => string) | null
  /** HIS-021 rule 7: who else is on the page when a restore is asked. */
  company?: RestoreCompany | null
  /** The version whose restore is waiting for the page to empty. */
  waitingVersion?: number | null
  onChooseCompany?: (version: number, choice: RestoreChoice) => void
  onStopWaiting?: () => void
  t?: Translate
}) {
  // Grouped by the viewer's local day, newest first, with the count in each header (PGS-330 rule 2).
  const versionItems = groupByDay(versions, (at) =>
    new Date(at).toLocaleDateString('en-CA'),
  ).flatMap((group) => [
    {
      kind: 'day' as const,
      day: group.day,
      label: versionDay(group.rows[0]!.createdAt),
      count: group.count,
    },
    ...group.rows.map((row) => ({ kind: 'row' as const, row })),
  ])
  return (
    <section
      data-testid="history-panel"
      aria-label={t('history.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('history.title')}
      </h2>
      <SnapshotScopeNote locale={currentAppLocale()} />
      {repairNeeded ? (
        <p
          role="alert"
          className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-400/60 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300"
        >
          {t('history.repair-needed')}
          <button
            type="button"
            className="min-h-11 rounded-lg border border-amber-500/60 px-3 py-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2"
            onClick={onRepair}
          >
            {t('history.repair')}
          </button>
        </p>
      ) : null}
      {repairResult !== null ? (
        <p role="status" className="mt-3 text-xs text-emerald-700 dark:text-emerald-400">
          {t('history.repair-done', { count: repairResult })}
        </p>
      ) : null}
      {versions.length === 0 && versionsAnswered ? (
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">{t('history.empty')}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {versionItems.map((item) =>
            item.kind === 'day' ? (
              <li
                key={`day-${item.day}`}
                className="pt-2 text-xs font-medium text-neutral-500 dark:text-neutral-400"
              >
                {t('history.day', { date: item.label, count: item.count })}
              </li>
            ) : (
              <li
                key={item.row.version}
                className="rounded-xl bg-neutral-900/[0.03] px-3 py-2 dark:bg-white/5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-neutral-800 dark:text-neutral-200">
                    {t('history.version', { version: item.row.version })}
                  </span>
                  {item.row.version === newest ? (
                    <span className="rounded-full bg-emerald-600/10 px-2 text-xs text-emerald-700 dark:text-emerald-400">
                      {t('history.current')}
                    </span>
                  ) : null}
                  {item.row.pinned ? (
                    <span className="rounded-full bg-amber-500/10 px-2 text-xs text-amber-700 dark:text-amber-400">
                      {item.row.name ?? t('history.pinned')}
                    </span>
                  ) : null}
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    {versionDate(item.row.createdAt)} · {item.row.reason}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onCompare?.(item.row.version)}
                    className="min-h-9 rounded-lg border border-neutral-200/80 px-2 text-xs text-neutral-700 dark:border-neutral-700/70 dark:text-neutral-200"
                  >
                    {t('history.compare')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      item.row.pinned ? onUnpin?.(item.row.version) : onAskName?.(item.row.version)
                    }
                    className="min-h-9 rounded-lg border border-neutral-200/80 px-2 text-xs text-neutral-700 dark:border-neutral-700/70 dark:text-neutral-200"
                  >
                    {item.row.pinned ? t('history.unpin') : t('history.pin')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAskRestore?.(item.row.version)}
                    className="min-h-9 rounded-lg px-2 text-xs text-neutral-700 underline dark:text-neutral-200"
                  >
                    {t('history.restore')}
                  </button>
                  {exportHref === null ? null : (
                    <span className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {t('history.export')}:
                      <a
                        className="min-h-9 rounded-lg px-1 text-xs text-neutral-700 underline dark:text-neutral-200"
                        href={exportHref(item.row.version, 'json')}
                        download
                      >
                        {t('history.export-json')}
                      </a>
                      <a
                        className="min-h-9 rounded-lg px-1 text-xs text-neutral-700 underline dark:text-neutral-200"
                        href={exportHref(item.row.version, 'markdown')}
                        download
                      >
                        {t('history.export-md')}
                      </a>
                    </span>
                  )}
                </div>
                {namingVersion === item.row.version ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label className="text-xs" htmlFor={`history-name-${item.row.version}`}>
                      {t('history.name')}
                    </label>
                    <input
                      id={`history-name-${item.row.version}`}
                      className="min-h-9 min-w-40 rounded-lg border px-2 text-xs"
                      placeholder={t('history.name-placeholder')}
                      maxLength={60}
                      value={nameDraft}
                      onChange={(e) => onNameDraft?.(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => onSaveName?.(item.row.version)}
                      className="min-h-9 rounded-lg bg-neutral-900 px-2 text-xs text-white dark:bg-white dark:text-neutral-900"
                    >
                      {t('history.name-save')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelName?.()}
                      className="min-h-9 rounded-lg px-2 text-xs text-neutral-500 dark:text-neutral-400"
                    >
                      {t('history.name-cancel')}
                    </button>
                  </div>
                ) : null}
                {compare && compare.version === item.row.version ? (
                  <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-300">
                    {compare.counts.added +
                      compare.counts.removed +
                      compare.counts.changed +
                      compare.counts.moved ===
                    0
                      ? t('history.diff-none')
                      : t('history.diff', {
                          added: compare.counts.added,
                          removed: compare.counts.removed,
                          changed: compare.counts.changed,
                          moved: compare.counts.moved,
                        })}
                  </p>
                ) : null}
                {confirmVersion === item.row.version ? (
                  <div role="alert" className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-rose-600 dark:text-rose-400">
                      {t('history.restore-confirm', { version: item.row.version })}
                    </span>
                    {waitingVersion === item.row.version && company !== null ? (
                      <>
                        <span className="text-xs text-neutral-600 dark:text-neutral-300">
                          {t('history.company.waiting', { count: company.others.length })}
                        </span>
                        <button
                          type="button"
                          onClick={onStopWaiting}
                          className="min-h-9 rounded-lg px-2 text-xs text-neutral-500 dark:text-neutral-400"
                        >
                          {t('history.company.stop-waiting')}
                        </button>
                      </>
                    ) : company?.needsPrompt ? (
                      <>
                        <span className="text-xs text-neutral-600 dark:text-neutral-300">
                          {t('history.company.present', { count: company.others.length })}
                          {company.editors.length > 0
                            ? ` ${t('history.company.editing', { count: company.editors.length })}`
                            : ''}
                        </span>
                        {company.choices.includes('wait') ? (
                          <button
                            type="button"
                            onClick={() => onChooseCompany?.(item.row.version, 'wait')}
                            className="min-h-9 rounded-lg border border-neutral-300 px-2 text-xs dark:border-neutral-600"
                          >
                            {t('history.company.wait')}
                          </button>
                        ) : null}
                        {company.choices.includes('notify') ? (
                          <button
                            type="button"
                            onClick={() => onChooseCompany?.(item.row.version, 'notify')}
                            className="min-h-9 rounded-lg bg-neutral-900 px-2 text-xs text-white dark:bg-white dark:text-neutral-900"
                          >
                            {t('history.company.notify')}
                          </button>
                        ) : null}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRestore?.(item.row.version)}
                        className="min-h-9 rounded-lg bg-neutral-900 px-2 text-xs text-white dark:bg-white dark:text-neutral-900"
                      >
                        {t('history.restore-yes')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onCancelRestore}
                      className="min-h-9 rounded-lg px-2 text-xs text-neutral-500 dark:text-neutral-400"
                    >
                      {t('history.restore-no')}
                    </button>
                  </div>
                ) : null}
              </li>
            ),
          )}
        </ul>
      )}
      {hasMore && onLoadMore ? (
        <button
          type="button"
          onClick={onLoadMore}
          className="mt-3 min-h-11 rounded-xl border border-neutral-300/80 px-3 text-sm text-neutral-800 dark:border-neutral-600/80 dark:text-neutral-200"
        >
          {t('history.load-more')}
        </button>
      ) : null}
      {restoredVersion === null ? null : (
        <p role="status" className="mt-3 text-xs text-emerald-700 dark:text-emerald-400">
          {t('history.restored', { version: restoredVersion })}
        </p>
      )}
      {unpinNotice === null ? null : (
        <p role="status" className="mt-3 text-xs text-neutral-600 dark:text-neutral-300">
          {unpinNotice}
        </p>
      )}
      <div className="mt-4 border-t border-neutral-300/60 pt-3 dark:border-neutral-600/60">
        <button type="button" className="min-h-9 text-xs underline" onClick={onPlanCleanup}>
          {t('history.cleanup')}
        </button>
        {cleanup === null ? null : cleanup.remove.length === 0 ? (
          <p className="mt-2 text-xs opacity-70">{t('history.cleanup-none')}</p>
        ) : cleanupConfirm ? (
          <div role="alert" className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs text-rose-600 dark:text-rose-400">
              {t('history.cleanup-confirm', { count: cleanup.remove.length })}
            </span>
            <button
              type="button"
              onClick={onApplyCleanup}
              className="min-h-9 rounded-lg bg-neutral-900 px-2 text-xs text-white dark:bg-white dark:text-neutral-900"
            >
              {t('history.cleanup-yes')}
            </button>
            <button
              type="button"
              onClick={onCancelCleanup}
              className="min-h-9 rounded-lg px-2 text-xs text-neutral-500 dark:text-neutral-400"
            >
              {t('history.restore-no')}
            </button>
          </div>
        ) : (
          <p className="mt-2 text-xs opacity-70">
            {t('history.cleanup-plan', { count: cleanup.remove.length, kept: cleanup.kept })}
          </p>
        )}
        {cleanupResult === null ? null : (
          <p role="status" className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
            {t('history.cleanup-done', { count: cleanupResult })}
          </p>
        )}
      </div>
    </section>
  )
}

/** The panel as the app mounts it: versions from the route, compare, pin and restore through it. */
export function HistoryPanel({
  workspaceId = '',
  pageId = '',
  t,
}: {
  workspaceId?: string
  pageId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [versions, setVersions] = useState<HistoryRow[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [compare, setCompare] = useState<{ version: number; counts: HistoryDiffCounts } | null>(
    null,
  )
  const [confirmVersion, setConfirmVersion] = useState<number | null>(null)
  const [namingVersion, setNamingVersion] = useState<number | null>(null)
  const [nameDraft, setNameDraft] = useState('')
  const [restoredVersion, setRestoredVersion] = useState<number | null>(null)
  const [unpinNotice, setUnpinNotice] = useState<string | null>(null)
  const [company, setCompany] = useState<RestoreCompany | null>(null)
  const [waitingVersion, setWaitingVersion] = useState<number | null>(null)
  // One flag per read. `readFailed` is the version list, the only one that gets a retry: a retry
  // beside the shared flag was impossible, because a cleanup or a repair that failed set the same
  // flag, and re-reading the versions would then clear a sentence about something the retry never
  // touched. `actionFailed` keeps those sentences exactly as they were.
  const [readFailed, setReadFailed] = useState(false)
  const [actionFailed, setActionFailed] = useState(false)
  // Whether the version list has answered. The empty sentence waits for this: "no earlier versions"
  // is a fact about the page, and a read that failed is not that fact.
  const [versionsAnswered, setVersionsAnswered] = useState(false)
  const [repairNeeded, setRepairNeeded] = useState(false)
  const [repairResult, setRepairResult] = useState<number | null>(null)
  const [cleanup, setCleanup] = useState<HistoryCleanupPlan | null>(null)
  const [cleanupConfirm, setCleanupConfirm] = useState(false)
  const [cleanupResult, setCleanupResult] = useState<number | null>(null)

  const load = useCallback(async () => {
    if (!workspaceId || !pageId) return
    try {
      const body = await apiGet<{ versions: HistoryRow[]; hasMore: boolean }>(
        `/api/pages/${encodeURIComponent(pageId)}/history`,
        { workspaceId, limit: HISTORY_PAGE },
      )
      setVersions(body.versions)
      setHasMore(body.hasMore)
      setReadFailed(false)
      setVersionsAnswered(true)
    } catch {
      setReadFailed(true)
    }
  }, [pageId, workspaceId])

  // Load more reads the page before the oldest version already shown, so the list never jumps.
  const loadMore = useCallback(async () => {
    if (!workspaceId || !pageId || versions.length === 0) return
    const oldest = versions[versions.length - 1]!.version
    try {
      const body = await apiGet<{ versions: HistoryRow[]; hasMore: boolean }>(
        `/api/pages/${encodeURIComponent(pageId)}/history`,
        { workspaceId, limit: HISTORY_PAGE, before: oldest },
      )
      setVersions((shown) => [...shown, ...body.versions])
      setHasMore(body.hasMore)
      setReadFailed(false)
      setVersionsAnswered(true)
    } catch {
      setReadFailed(true)
    }
  }, [pageId, versions, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const act = useCallback(
    async (
      version: number,
      action: 'pin' | 'unpin' | 'restore',
      name: string | null = null,
      choice: RestoreChoice | null = null,
    ) => {
      if (!workspaceId || !pageId) return
      const base = `/api/pages/${encodeURIComponent(pageId)}/history/${version}`
      try {
        setActionFailed(false)
        if (action === 'pin') await apiSend(`${base}/pin`, 'POST', { name })
        else if (action === 'unpin') {
          const body = await apiSend<{ purge?: { eligibleNow: boolean; at: number | null } }>(
            `${base}/pin`,
            'DELETE',
          )
          // Rule 6: after an unpin the panel says when the version will be purged.
          setUnpinNotice(
            body.purge?.eligibleNow
              ? translate('history.unpinned-purge-now')
              : body.purge?.at
                ? translate('history.unpinned-purge-at', { date: versionDate(body.purge.at) })
                : translate('history.unpinned-kept'),
          )
        } else {
          const body = await apiSend<{ version?: number }>(
            `${base}/restore`,
            'POST',
            choice ? { company: choice } : undefined,
          )
          setRestoredVersion(body.version ?? null)
        }
        setConfirmVersion(null)
        setCompany(null)
        setWaitingVersion(null)
        setNamingVersion(null)
        setNameDraft('')
        if (action !== 'unpin') setUnpinNotice(null)
        await load()
      } catch (error) {
        // A 409 from restore means someone joined after the prompt was read: ask again.
        if (action === 'restore' && (error as { status?: number }).status === 409) {
          setWaitingVersion(null)
          await askRestore(version)
          return
        }
        setActionFailed(true)
      }
    },
    [load, pageId, workspaceId],
  )

  const readCompany = useCallback(async (): Promise<RestoreCompany | null> => {
    try {
      setActionFailed(false)
      return await apiGet<RestoreCompany>(
        `/api/pages/${encodeURIComponent(pageId)}/history/company`,
        { workspaceId },
      )
    } catch {
      setActionFailed(true)
      return null
    }
  }, [pageId, workspaceId])

  const askRestore = useCallback(
    async (version: number) => {
      setConfirmVersion(version)
      setWaitingVersion(null)
      setCompany(await readCompany())
    },
    [readCompany],
  )

  // Waiting: look again every five seconds and restore the moment the page is empty.
  useEffect(() => {
    if (waitingVersion === null) return
    const timer = setInterval(() => {
      void readCompany().then((now) => {
        if (now === null) return
        setCompany(now)
        if (!now.needsPrompt) void act(waitingVersion, 'restore', null, 'wait')
      })
    }, 5000)
    return () => clearInterval(timer)
  }, [waitingVersion, readCompany, act])

  const planCleanup = useCallback(async () => {
    if (!workspaceId || !pageId) return
    try {
      setActionFailed(false)
      const body = await apiGet<HistoryCleanupPlan>(
        `/api/pages/${encodeURIComponent(pageId)}/history/retention`,
        { workspaceId },
      )
      setCleanup(body)
      setCleanupResult(null)
      setCleanupConfirm(body.remove.length > 0)
    } catch {
      setActionFailed(true)
    }
  }, [pageId, workspaceId])

  const applyCleanup = useCallback(async () => {
    if (!workspaceId || !pageId) return
    try {
      setActionFailed(false)
      const body = await apiSend<{ removed: number[] }>(
        `/api/pages/${encodeURIComponent(pageId)}/history/retention`,
        'POST',
      )
      setCleanupConfirm(false)
      setCleanupResult(body.removed.length)
      setCleanup(null)
      await load()
    } catch {
      setActionFailed(true)
    }
  }, [load, pageId, workspaceId])

  const repair = useCallback(async () => {
    if (!workspaceId || !pageId) return
    try {
      setActionFailed(false)
      const body = await apiSend<{ repaired: boolean; removedVersions: number[] }>(
        `/api/pages/${encodeURIComponent(pageId)}/history/repair?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
      )
      setRepairNeeded(false)
      setRepairResult(body.removedVersions.length)
      await load()
    } catch {
      setActionFailed(true)
    }
  }, [load, pageId, workspaceId])

  const compareVersion = useCallback(
    async (version: number) => {
      if (!workspaceId || !pageId) return
      try {
        setActionFailed(false)
        const body = await apiGet<{
          diff: { added: unknown[]; removed: unknown[]; changed: unknown[]; moved: unknown[] }
          notice?: string
        }>(`/api/pages/${encodeURIComponent(pageId)}/history/diff`, { workspaceId, from: version })
        // A fallback notice means a read failed: offer the repair pass (HIS-024).
        setRepairNeeded(Boolean(body.notice))
        setRepairResult(null)
        setCompare({
          version,
          counts: {
            added: body.diff.added.length,
            removed: body.diff.removed.length,
            changed: body.diff.changed.length,
            moved: body.diff.moved.length,
          },
        })
      } catch {
        setActionFailed(true)
      }
    },
    [pageId, workspaceId],
  )

  return (
    <>
      {readFailed || actionFailed ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {translate('history.failed')}
          </p>
          {/* The retry belongs to the version read. A failed pin, restore, cleanup or repair keeps
              its own control on screen, so it gets the sentence and no button here. */}
          {readFailed ? (
            <button
              type="button"
              className="min-h-9 rounded-lg border border-current/30 px-2 text-xs"
              onClick={() => void load()}
            >
              {translate('history.retry')}
            </button>
          ) : null}
        </div>
      ) : null}
      <HistoryPanelView
        versions={versions}
        versionsAnswered={versionsAnswered}
        newest={versions[0]?.version ?? 0}
        compare={compare}
        confirmVersion={confirmVersion}
        restoredVersion={restoredVersion}
        onCompare={compareVersion}
        onUnpin={(version) => act(version, 'unpin')}
        onAskRestore={(version) => void askRestore(version)}
        company={company}
        waitingVersion={waitingVersion}
        onChooseCompany={(version, choice) => {
          if (choice === 'wait') setWaitingVersion(version)
          else void act(version, 'restore', null, 'notify')
        }}
        onStopWaiting={() => setWaitingVersion(null)}
        onRestore={(version) => act(version, 'restore')}
        onCancelRestore={() => {
          setConfirmVersion(null)
          setWaitingVersion(null)
          setCompany(null)
        }}
        unpinNotice={unpinNotice}
        exportHref={(version, format) =>
          `/api/pages/${encodeURIComponent(pageId)}/history/${version}/export?workspaceId=${encodeURIComponent(workspaceId)}&format=${format}`
        }
        cleanup={cleanup}
        cleanupConfirm={cleanupConfirm}
        hasMore={hasMore}
        onLoadMore={() => void loadMore()}
        namingVersion={namingVersion}
        nameDraft={nameDraft}
        onAskName={(version) => {
          setNamingVersion(version)
          setNameDraft('')
        }}
        onNameDraft={setNameDraft}
        onSaveName={(version) => void act(version, 'pin', nameDraft.trim() || null)}
        onCancelName={() => {
          setNamingVersion(null)
          setNameDraft('')
        }}
        cleanupResult={cleanupResult}
        repairNeeded={repairNeeded}
        repairResult={repairResult}
        onRepair={() => void repair()}
        onPlanCleanup={() => void planCleanup()}
        onApplyCleanup={() => void applyCleanup()}
        onCancelCleanup={() => setCleanupConfirm(false)}
        t={translate}
      />
    </>
  )
}
