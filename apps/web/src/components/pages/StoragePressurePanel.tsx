'use client'
import React, { useCallback, useEffect, useState } from 'react'
import {
  OFFLINE_SPACE_MAX_BYTES,
  cleanupPlan,
  storageByCategory,
  storagePressure,
  type StorageCategory,
  type StorageEntry,
  type StoragePressure,
} from '@learning-hub/core/pages/storage-pressure'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'storage.title': 'Storage',
  'storage.usage': 'Using {used} of {quota}',
  'storage.unknown': 'The browser does not report its storage.',
  'storage.ok': 'There is room to keep working.',
  'storage.warning': 'Storage is nearly full. Clear what you can.',
  'storage.error': 'Storage is full. New saves may fail.',
  'storage.categories': 'What takes the space',
  'storage.category-row': '{category}: {size}',
  'storage.cleanup': 'Clear cached files',
  'storage.clear-total': 'The cached files to clear total {size}.',
  'storage.nothing-to-clear': 'There is nothing cached to clear.',
  'storage.offline-limit': 'A space can be kept offline up to {size}.',
  'storage.failed': 'The storage figures could not be read.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

/** Bytes as a short readable size. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${Math.round(value * 10) / 10} ${units[unit]}`
}

export interface StoragePressureViewProps {
  usage: number | undefined
  quota: number | undefined
  entries: readonly StorageEntry[]
  t?: Translate
}

/** Storage use, the pressure level and what clearing would free (spec PGS-355). */
export function StoragePressureView({ usage, quota, entries, t = t0 }: StoragePressureViewProps) {
  const pressure: StoragePressure = storagePressure(usage, quota)
  const byCategory = storageByCategory(entries)
  const plan = cleanupPlan(entries)
  const word =
    pressure === 'unknown'
      ? t('storage.unknown')
      : pressure === 'error'
        ? t('storage.error')
        : pressure === 'warning'
          ? t('storage.warning')
          : t('storage.ok')
  return (
    <section
      data-testid="storage-pressure-panel"
      aria-label={t('storage.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('storage.title')}
      </h2>
      <p className="mt-2 text-xs opacity-70">
        {usage === undefined || quota === undefined
          ? t('storage.unknown')
          : t('storage.usage', { used: formatBytes(usage), quota: formatBytes(quota) })}
      </p>
      <p className="mt-1 text-xs" role="status">
        {word}
      </p>
      {entries.length > 0 && (
        <>
          <h3 className="mt-3 text-xs font-medium">{t('storage.categories')}</h3>
          <ul className="mt-1 space-y-1 text-xs">
            {(Object.keys(byCategory) as StorageCategory[]).map((category) => (
              <li key={category}>
                {t('storage.category-row', {
                  category,
                  size: formatBytes(byCategory[category]),
                })}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-xs opacity-70">
        {plan.clear.length === 0
          ? t('storage.nothing-to-clear')
          : t('storage.clear-total', { size: formatBytes(plan.freedBytes) })}
      </p>
      <p className="mt-1 text-xs opacity-70">
        {t('storage.offline-limit', { size: formatBytes(OFFLINE_SPACE_MAX_BYTES) })}
      </p>
    </section>
  )
}

/** Reads the browser's storage figures once when it opens. */
export function StoragePressurePanel({ t }: { t?: Translate }) {
  const translate = t ?? t0
  const [usage, setUsage] = useState<number | undefined>(undefined)
  const [quota, setQuota] = useState<number | undefined>(undefined)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      const estimate = await navigator.storage?.estimate?.()
      setUsage(estimate?.usage)
      setQuota(estimate?.quota)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (failed)
    return (
      <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
        {translate('storage.failed')}
      </p>
    )
  return <StoragePressureView usage={usage} quota={quota} entries={[]} t={translate} />
}
