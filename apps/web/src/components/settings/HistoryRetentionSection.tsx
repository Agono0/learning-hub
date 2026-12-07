'use client'

/**
 * Page-history retention (spec 12 HIS-022 rules 2, 5 and 7): how long versions are kept and how
 * much space they take, with a number the person can see.
 *
 * - Every choice (30, 90, 365 days, forever) shows the storage it would keep for this workspace,
 *   and the workspace's history total is stated above them.
 * - A change that would delete versions asks first, with the count and bytes the server reports,
 *   and only then sends it again with `confirm: true`.
 * - The last purge is stated so the numbers do not look unexplained.
 * All layout uses logical properties, so Arabic mirrors without extra code.
 */

import React, { useEffect, useMemo, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { readDeviceStorage } from '@/lib/device-storage'
import { apiGet } from '@/lib/transport'
import {
  confirmationRequired,
  readHistorySettings,
  writeHistorySettings,
  type HistorySettingsView,
} from '@/lib/history-settings-api'
import { formatAppNumber } from '@/lib/format'
import './settings-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

const chip =
  'min-h-11 rounded-lg border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50'
const chipOn =
  'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
const chipOff = 'border-neutral-300 dark:border-neutral-600'

/** Bytes in the reader's units, so a big number stays legible in both locales. */
export function formatBytes(bytes: number): string {
  const n = Math.max(0, bytes)
  if (n < 1024) return `${n} B`
  const units = ['KB', 'MB', 'GB']
  let value = n / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  const rounded = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10
  return `${formatAppNumber(rounded)} ${units[unit]}`
}

/** The size limits offered for one page's history (VRS-007 rule 1): 1 MB to 100 MB. */
export const CAP_CHOICES_MB = [1, 5, 10, 25, 100] as const
const MB = 1024 * 1024

const choiceLabel = (days: number | null, t: T) =>
  days === null ? t('history.retention.forever') : t('history.retention.days', { count: days })

/** The workspace the page area is showing, so settings act on the same one the panel reports on. */
function useActiveWorkspace(): string {
  const [id, setId] = useState('')
  useEffect(() => {
    let live = true
    apiGet<{ workspaces: { id: string }[] }>('/api/workspaces')
      .then((r) => {
        if (!live) return
        const stored = readDeviceStorage('pages-active-workspace')
        setId(
          (prev) =>
            prev || (r.workspaces.find((w) => w.id === stored)?.id ?? r.workspaces[0]?.id ?? ''),
        )
      })
      .catch(() => {
        /* the section states the failure when the settings read fails too */
      })
    return () => {
      live = false
    }
  }, [])
  return id
}

export function HistoryRetentionSection({ t }: { t: T }) {
  const workspaceId = useActiveWorkspace()
  const [view, setView] = useState<HistorySettingsView | null>(null)
  const [choice, setChoice] = useState<number | null | undefined>(undefined)
  const [maxVersions, setMaxVersions] = useState<string>('')
  const [capBytes, setCapBytes] = useState<number | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirming, setConfirming] = useState<{ versions: number; bytes: number } | null>(null)

  useEffect(() => {
    if (!workspaceId) return
    let live = true
    readHistorySettings(workspaceId)
      .then((r) => {
        if (!live) return
        setView(r)
        setChoice(r.policy.maxAgeDays)
        setMaxVersions(String(r.policy.maxVersions))
        setCapBytes(r.capBytes)
      })
      .catch((e: unknown) => {
        if (live) setError(t('history.retention.failed'))
      })
    return () => {
      live = false
    }
  }, [workspaceId, t])

  const costs = useMemo(() => {
    const byDays = new Map<string, { bytes: number; versions: number }>()
    for (const c of view?.costs ?? []) byDays.set(String(c.maxAgeDays), c)
    return byDays
  }, [view])

  async function save(confirm = false) {
    if (!workspaceId || choice === undefined) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const patch: Parameters<typeof writeHistorySettings>[1] = { maxAgeDays: choice }
      const versions = Number(maxVersions)
      if (Number.isInteger(versions) && versions >= 10 && versions <= 1000)
        patch.maxVersions = versions
      if (capBytes !== undefined) patch.capBytes = capBytes
      if (confirm) patch.confirm = true
      const result = await writeHistorySettings(workspaceId, patch)
      setConfirming(null)
      setNotice(
        result.freed.versions > 0
          ? t('history.retention.saved-freed', {
              count: result.freed.versions,
              bytes: formatBytes(result.freed.bytes),
            })
          : t('history.retention.saved'),
      )
      setView(await readHistorySettings(workspaceId))
    } catch (e: unknown) {
      const needs = confirmationRequired(e)
      if (needs) setConfirming(needs)
      else setError(t('history.retention.failed'))
    } finally {
      setBusy(false)
    }
  }

  const policy = view?.policy
  const dirty =
    view !== null &&
    (choice !== policy?.maxAgeDays ||
      Number(maxVersions) !== policy?.maxVersions ||
      (capBytes !== undefined && capBytes !== view.capBytes))

  return (
    <HistoryRetentionView
      t={t}
      view={view}
      choice={choice}
      maxVersions={maxVersions}
      capBytes={capBytes}
      onCap={setCapBytes}
      busy={busy}
      error={error}
      notice={notice}
      confirming={confirming}
      dirty={dirty}
      costs={costs}
      onChoose={setChoice}
      onMaxVersions={setMaxVersions}
      onSave={() => void save(false)}
      onConfirm={() => void save(true)}
      onCancel={() => setConfirming(null)}
    />
  )
}

/** The section's markup, kept pure so the layout can be checked without a server. */
export function HistoryRetentionView({
  t,
  view,
  choice,
  maxVersions,
  capBytes,
  onCap,
  busy,
  error,
  notice,
  confirming,
  dirty,
  costs,
  onChoose,
  onMaxVersions,
  onSave,
  onConfirm,
  onCancel,
}: {
  t: T
  view: HistorySettingsView | null
  choice: number | null | undefined
  maxVersions: string
  /** The size limit on one page's history in bytes; undefined hides the choice. */
  capBytes?: number
  onCap?: (bytes: number) => void
  busy: boolean
  error: string
  notice: string
  confirming: { versions: number; bytes: number } | null
  dirty: boolean
  costs: Map<string, { bytes: number; versions: number }>
  onChoose: (days: number | null) => void
  onMaxVersions: (value: string) => void
  onSave: () => void
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <section id="history-retention" aria-labelledby="history-retention-title" className="space-y-3">
      <div>
        <h2 id="history-retention-title" className="text-base font-medium">
          {t('history.retention.title')}
        </h2>
        <p className="text-sm opacity-70">{t('history.retention.hint')}</p>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-rose-400 p-2 text-sm">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg border p-2 text-sm">
          {notice}
        </p>
      )}
      {!view ? (
        <p className="text-sm opacity-70">{t('history.retention.loading')}</p>
      ) : (
        <>
          <p className="text-sm">
            {t('history.retention.usage', {
              bytes: formatBytes(view.usage.totalBytes),
              count: view.usage.totalVersions,
            })}
          </p>
          <div
            role="radiogroup"
            aria-label={t('history.retention.title')}
            className="flex flex-wrap gap-2"
          >
            {view.costs.map((c) => {
              const on = choice === c.maxAgeDays
              return (
                <button
                  key={String(c.maxAgeDays)}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={`${chip} ${on ? chipOn : chipOff}`}
                  disabled={busy}
                  onClick={() => onChoose(c.maxAgeDays)}
                >
                  <span className="block">{choiceLabel(c.maxAgeDays, t)}</span>
                  <span className="block text-xs opacity-70">
                    {t('history.retention.cost', {
                      bytes: formatBytes(costs.get(String(c.maxAgeDays))?.bytes ?? c.bytes),
                      count: costs.get(String(c.maxAgeDays))?.versions ?? c.versions,
                    })}
                  </span>
                </button>
              )
            })}
          </div>
          <label className="block text-sm">
            {t('history.retention.max-versions')}
            <input
              className="ms-2 min-h-11 w-24 rounded-lg border border-neutral-300 px-2 dark:border-neutral-600"
              inputMode="numeric"
              value={maxVersions}
              onChange={(e) => onMaxVersions(e.target.value.replace(/[^0-9]/g, ''))}
              disabled={busy}
            />
          </label>
          {capBytes === undefined ? null : (
            <div className="space-y-1">
              <p className="text-sm">{t('history.cap.label')}</p>
              <div
                role="radiogroup"
                aria-label={t('history.cap.label')}
                className="flex flex-wrap gap-2"
              >
                {CAP_CHOICES_MB.map((mb) => {
                  const on = capBytes === mb * MB
                  return (
                    <button
                      key={mb}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={`${chip} ${on ? chipOn : chipOff}`}
                      disabled={busy}
                      onClick={() => onCap?.(mb * MB)}
                    >
                      {formatBytes(mb * MB)}
                    </button>
                  )
                })}
              </div>
              <p className="text-xs opacity-70">{t('history.cap.hint')}</p>
            </div>
          )}
          {view.lastPurge && (
            <p className="text-sm opacity-70">
              {t('history.retention.last-purge', {
                count: view.lastPurge.removedCount,
                bytes: formatBytes(view.lastPurge.bytesFreed),
                date:
                  formatMoment(
                    new Date(view.lastPurge.createdAt),
                    currentAppLocale(),
                    'date-time',
                  ) ?? '',
              })}
            </p>
          )}
          {confirming ? (
            <div
              role="alertdialog"
              aria-label={t('history.retention.confirm-title')}
              className="rounded-lg border border-amber-500 p-3"
            >
              <p className="text-sm">
                {t('history.retention.confirm-body', {
                  count: confirming.versions,
                  bytes: formatBytes(confirming.bytes),
                })}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={chip} disabled={busy} onClick={onConfirm}>
                  {t('history.retention.confirm-yes')}
                </button>
                <button type="button" className={chip} disabled={busy} onClick={onCancel}>
                  {t('history.retention.confirm-no')}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className={chip} disabled={busy || !dirty} onClick={onSave}>
              {t('history.retention.save')}
            </button>
          )}
        </>
      )}
    </section>
  )
}
