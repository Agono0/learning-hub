'use client'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import {
  BACKUP_SPLIT_ABOVE_BYTES,
  KEEP_MAX,
  KEEP_MIN,
  planParts,
  validateDestinationPath,
  validateKeep,
  type Frequency,
} from '@learning-hub/core/pages/backup-plan'
import { apiSend } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'
import { formatMessage } from '@learning-hub/core/i18n/plural'

export interface BackupPlan {
  frequency: Frequency
  keep: number
  destination: string
}

export const DEFAULT_PLAN: BackupPlan = { frequency: 'weekly', keep: 7, destination: '' }

export interface BackupRunResult {
  dir: string
  files: number
  pages: number
  bytes: number
  parts: number[]
  verdict: 'verified' | 'failed' | 'no-manifest'
  missing: number
  corrupt: number
}

export interface RestorePlanResult {
  pages: number
  renamed: number
  deadLinks: number
  schema: 'same' | 'migrate' | 'refuse-newer'
  steps: number
}

const FALLBACK: Record<string, string> = {
  'backup.plan.title': 'Backups',
  'backup.plan.frequency': 'How often',
  'backup.plan.daily': 'Daily',
  'backup.plan.weekly': 'Weekly',
  'backup.plan.monthly': 'Monthly',
  'backup.plan.keep': 'Backups to keep',
  'backup.plan.keep-range':
    'Keep between {min} and {max, plural, one {# backup} other {# backups}}.',
  'backup.plan.destination': 'Where the file goes',
  'backup.plan.destination-problem': 'That destination cannot hold a backup.',
  'backup.plan.next-run': 'Next backup',
  'backup.plan.parts': 'Parts',
  'backup.plan.parts-none': 'One file',
  'backup.plan.saved': 'Saved on this device',
  'backup.run.title': 'Run a backup',
  'backup.run.action': 'Back up now',
  'backup.run.running': 'Writing the backup',
  'backup.run.needs-destination': 'Set a destination first.',
  'backup.run.verified':
    'Verified: {files, plural, one {# file} other {# files}}, {pages, plural, one {# page} other {# pages}}.',
  'backup.run.failed': 'Verification failed: {missing} missing, {corrupt} corrupt.',
  'backup.run.parts': 'Written in {parts} part(s).',
  'backup.run.error': 'The backup did not run.',
  'backup.restore.title': 'Restore plan',
  'backup.restore.plan': 'Plan a restore',
  'backup.restore.summary':
    '{pages, plural, one {# page} other {# pages}}, {renamed} with a new id, {dead, plural, one {# dead link} other {# dead links}}.',
  'backup.restore.same': 'The backup matches this app version.',
  'backup.restore.migrate': 'The backup is older: {steps} migration steps.',
  'backup.restore.refuse-newer': 'The backup is newer than this app and cannot be restored.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  // The fallback copy carries the same plural blocks as the catalog, so it renders through the
  // same formatter: a naive placeholder replace would print the block instead of choosing a form.
  return params ? formatMessage(text, params, 'en') : text
}

/** A plan's next run date, one period after today, as a short readable date. */
export function nextRunLabel(frequency: Frequency, now: number): string {
  const step = frequency === 'daily' ? 1 : frequency === 'weekly' ? 7 : 30
  const next = new Date(now + step * 86_400_000)
  return (
    formatMoment(next, currentAppLocale(), 'date', {
      format: { day: 'numeric', month: 'short', year: 'numeric' },
    }) ?? ''
  )
}

/** How many parts a backup of this size becomes, or null when it stays one file. */
export function partCountLabel(totalBytes: number): number | null {
  if (totalBytes <= BACKUP_SPLIT_ABOVE_BYTES) return null
  return planParts(totalBytes).length
}

/**
 * The backup plan (spec 04 PGS-340 to PGS-342): how often, how many to keep, where the file goes,
 * when the next run lands, and how many parts a large backup splits into. The keep range and the
 * destination checks come from the core rules, so the panel cannot accept what a run would refuse.
 */
export function BackupPlanPanelView({
  plan,
  now,
  estimateBytes,
  appDataDir,
  onChange,
  run = null,
  running = false,
  restore = null,
  onRun,
  onPlanRestore,
  t = t0,
}: {
  plan: BackupPlan
  now: number
  estimateBytes: number
  appDataDir: string
  onChange: (next: BackupPlan) => void
  run?: BackupRunResult | null
  running?: boolean
  restore?: RestorePlanResult | null
  onRun?: () => void
  onPlanRestore?: () => void
  t?: Translate
}) {
  const keep = validateKeep(plan.keep)
  const destination = validateDestinationPath(plan.destination, appDataDir)
  const parts = partCountLabel(estimateBytes)
  return (
    <section
      data-testid="backup-plan-panel"
      aria-label={t('backup.plan.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('backup.plan.title')}
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="backup-frequency"
            className="text-xs text-neutral-500 dark:text-neutral-400"
          >
            {t('backup.plan.frequency')}
          </label>
          <select
            id="backup-frequency"
            value={plan.frequency}
            onChange={(event) => onChange({ ...plan, frequency: event.target.value as Frequency })}
            className="mt-1 min-h-11 w-full rounded-xl border border-neutral-200/80 bg-white/80 px-2 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
          >
            <option value="daily">{t('backup.plan.daily')}</option>
            <option value="weekly">{t('backup.plan.weekly')}</option>
            <option value="monthly">{t('backup.plan.monthly')}</option>
          </select>
        </div>
        <div>
          <label htmlFor="backup-keep" className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('backup.plan.keep')}
          </label>
          <input
            id="backup-keep"
            type="number"
            min={KEEP_MIN}
            max={KEEP_MAX}
            value={plan.keep}
            onChange={(event) => onChange({ ...plan, keep: Number(event.target.value) })}
            className="mt-1 min-h-11 w-full rounded-xl border border-neutral-200/80 bg-white/80 px-3 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
          />
          {keep.ok ? null : (
            <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {t('backup.plan.keep-range', { min: keep.range[0], max: keep.range[1] })}
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <label
            htmlFor="backup-destination"
            className="text-xs text-neutral-500 dark:text-neutral-400"
          >
            {t('backup.plan.destination')}
          </label>
          <input
            id="backup-destination"
            value={plan.destination}
            onChange={(event) => onChange({ ...plan, destination: event.target.value })}
            className="mt-1 min-h-11 w-full rounded-xl border border-neutral-200/80 bg-white/80 px-3 text-sm text-start dark:border-neutral-700/70 dark:bg-neutral-900/70"
          />
          {destination.ok ? null : (
            <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {t('backup.plan.destination-problem')}
            </p>
          )}
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-neutral-900/[0.03] px-3 py-2 dark:bg-white/5">
          <dt className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('backup.plan.next-run')}
          </dt>
          <dd className="text-sm text-neutral-800 dark:text-neutral-200">
            {nextRunLabel(plan.frequency, now)}
          </dd>
        </div>
        <div className="rounded-xl bg-neutral-900/[0.03] px-3 py-2 dark:bg-white/5">
          <dt className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('backup.plan.parts')}
          </dt>
          <dd className="text-sm text-neutral-800 dark:text-neutral-200">
            {parts === null ? t('backup.plan.parts-none') : String(parts)}
          </dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onRun}
          disabled={!destination.ok || running}
          className="min-h-11 rounded-xl bg-neutral-900 px-4 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        >
          {running ? t('backup.run.running') : t('backup.run.action')}
        </button>
        <button
          type="button"
          onClick={onPlanRestore}
          disabled={!destination.ok || running}
          className="min-h-11 rounded-xl border border-neutral-200/80 px-4 text-sm text-neutral-700 disabled:opacity-50 dark:border-neutral-700/70 dark:text-neutral-200"
        >
          {t('backup.restore.plan')}
        </button>
        {destination.ok ? null : (
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('backup.run.needs-destination')}
          </span>
        )}
      </div>
      {run ? (
        <div data-testid="backup-run-result" className="mt-3 text-xs">
          <p
            aria-live="polite"
            className={
              run.verdict === 'verified'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }
          >
            {run.verdict === 'verified'
              ? t('backup.run.verified', { files: run.files, pages: run.pages })
              : t('backup.run.failed', { missing: run.missing, corrupt: run.corrupt })}
          </p>
          {run.parts.length > 1 ? (
            <p className="mt-1 text-neutral-500 dark:text-neutral-400">
              {t('backup.run.parts', { parts: run.parts.length })}
            </p>
          ) : null}
          <p className="mt-1 break-all text-neutral-500 dark:text-neutral-400">{run.dir}</p>
        </div>
      ) : null}
      {restore ? (
        <div data-testid="backup-restore-result" className="mt-3 text-xs">
          <p className="text-neutral-700 dark:text-neutral-200">{t('backup.restore.title')}</p>
          <p className="mt-1 text-neutral-500 dark:text-neutral-400">
            {t('backup.restore.summary', {
              pages: restore.pages,
              renamed: restore.renamed,
              dead: restore.deadLinks,
            })}
          </p>
          <p className="mt-1 text-neutral-500 dark:text-neutral-400">
            {restore.schema === 'same'
              ? t('backup.restore.same')
              : restore.schema === 'migrate'
                ? t('backup.restore.migrate', { steps: restore.steps })
                : t('backup.restore.refuse-newer')}
          </p>
        </div>
      ) : null}
    </section>
  )
}

const STORAGE_KEY = 'lh.backup.plan'

/** The panel as the app mounts it: the plan is kept on this device, since backups are local. */
export function BackupPlanPanel({
  estimateBytes = 0,
  appDataDir = '',
  workspaceId = '',
  t,
}: {
  estimateBytes?: number
  appDataDir?: string
  workspaceId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [plan, setPlan] = useState<BackupPlan>(DEFAULT_PLAN)

  useEffect(() => {
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
      if (raw) setPlan({ ...DEFAULT_PLAN, ...(JSON.parse(raw) as Partial<BackupPlan>) })
    } catch {
      // A stored plan that cannot be read falls back to the default rather than failing the page.
    }
  }, [])

  const change = useCallback((next: BackupPlan) => {
    setPlan(next)
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage can be full or blocked; the panel still reflects the choice for this session.
    }
  }, [])

  const [run, setRun] = useState<BackupRunResult | null>(null)
  const [restore, setRestore] = useState<RestorePlanResult | null>(null)
  const [running, setRunning] = useState(false)

  const runBackup = useCallback(async () => {
    if (!workspaceId) return
    setRunning(true)
    try {
      const body = await apiSend<{
        dir: string
        manifest: { files: number; pages: number; bytes: number; parts: number[] }
        verify: { verdict: 'verified' | 'failed' | 'no-manifest'; missing: number; corrupt: number }
      }>(`/api/backup/run?workspaceId=${encodeURIComponent(workspaceId)}`, 'POST', {
        destination: plan.destination,
      })
      setRun({
        dir: body.dir,
        files: body.manifest.files,
        pages: body.manifest.pages,
        bytes: body.manifest.bytes,
        parts: body.manifest.parts,
        verdict: body.verify.verdict,
        missing: body.verify.missing,
        corrupt: body.verify.corrupt,
      })
    } catch {
      // A refused or failed run clears the result rather than showing the last one.
      setRun(null)
    } finally {
      setRunning(false)
    }
  }, [plan.destination, workspaceId])

  const planRestore = useCallback(async () => {
    if (!workspaceId) return
    setRunning(true)
    try {
      const body = await apiSend<{
        pages: number
        renamed: number
        deadLinks: number
        schema: { kind: 'same' | 'migrate' | 'refuse-newer'; steps?: number[] }
      }>(`/api/backup/restore-plan?workspaceId=${encodeURIComponent(workspaceId)}`, 'POST', {
        source: plan.destination,
      })
      setRestore({
        pages: body.pages,
        renamed: body.renamed,
        deadLinks: body.deadLinks,
        schema: body.schema.kind,
        steps: body.schema.kind === 'migrate' ? (body.schema.steps?.length ?? 0) : 0,
      })
    } catch {
      // A folder with no usable backup clears the plan instead of keeping a stale one.
      setRestore(null)
    } finally {
      setRunning(false)
    }
  }, [plan.destination, workspaceId])

  const now = useMemo(() => Date.now(), [])
  return (
    <BackupPlanPanelView
      plan={plan}
      now={now}
      estimateBytes={estimateBytes}
      appDataDir={appDataDir}
      onChange={change}
      run={run}
      running={running}
      restore={restore}
      onRun={runBackup}
      onPlanRestore={planRestore}
      t={translate}
    />
  )
}
