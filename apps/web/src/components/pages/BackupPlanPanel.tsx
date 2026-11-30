'use client'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BACKUP_SPLIT_ABOVE_BYTES,
  KEEP_MAX,
  KEEP_MIN,
  planParts,
  validateDestinationPath,
  validateKeep,
  type Frequency,
} from '@learning-hub/core/pages/backup-plan'
import type { Translate } from './SuggestionPanel'

export interface BackupPlan {
  frequency: Frequency
  keep: number
  destination: string
}

export const DEFAULT_PLAN: BackupPlan = { frequency: 'weekly', keep: 7, destination: '' }

const FALLBACK: Record<string, string> = {
  'backup.plan.title': 'Backups',
  'backup.plan.frequency': 'How often',
  'backup.plan.daily': 'Daily',
  'backup.plan.weekly': 'Weekly',
  'backup.plan.monthly': 'Monthly',
  'backup.plan.keep': 'Backups to keep',
  'backup.plan.keep-range': 'Keep between {min} and {max} backups.',
  'backup.plan.destination': 'Where the file goes',
  'backup.plan.destination-problem': 'That destination cannot hold a backup.',
  'backup.plan.next-run': 'Next backup',
  'backup.plan.parts': 'Parts',
  'backup.plan.parts-none': 'One file',
  'backup.plan.saved': 'Saved on this device',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

/** A plan's next run date, one period after today, as a short readable date. */
export function nextRunLabel(frequency: Frequency, now: number): string {
  const step = frequency === 'daily' ? 1 : frequency === 'weekly' ? 7 : 30
  const next = new Date(now + step * 86_400_000)
  return next.toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })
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
  t = t0,
}: {
  plan: BackupPlan
  now: number
  estimateBytes: number
  appDataDir: string
  onChange: (next: BackupPlan) => void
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
    </section>
  )
}

const STORAGE_KEY = 'lh.backup.plan'

/** The panel as the app mounts it: the plan is kept on this device, since backups are local. */
export function BackupPlanPanel({
  estimateBytes = 0,
  appDataDir = '',
  t,
}: {
  estimateBytes?: number
  appDataDir?: string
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

  const now = useMemo(() => Date.now(), [])
  return (
    <BackupPlanPanelView
      plan={plan}
      now={now}
      estimateBytes={estimateBytes}
      appDataDir={appDataDir}
      onChange={change}
      t={translate}
    />
  )
}
