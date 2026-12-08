'use client'

/**
 * Reading statistics and retention (18/09 RDX-002, RDX-005).
 *
 * Two policies a reader is entitled to see and change, on one panel:
 *
 * Statistics are local by default and sync only to the reader's own devices. A social surface is
 * off until it is turned on, and turning it on means naming which numbers it would show, so "share
 * my reading" never turns into "publish my page history". Turning statistics off deletes the per
 * page history and keeps the totals, and the panel says so before the button is pressed.
 *
 * Retention only ever removes derived data: the extracted text of a source the reader has not
 * opened in the chosen window. The source itself and its annotations are never touched, an item
 * with a queued write is skipped rather than raced, and turning retention off stops future runs
 * without restoring what a past run removed. The preview is what a run would do right now, counted
 * with the same rules module the schedule will use, so the line the notification centre shows is
 * the line this panel shows.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { apiGet } from '@/lib/transport'
import { useReadResult } from '@/lib/read-state'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { writeDeviceStorage } from '@/lib/device-storage'
import { type LibrarySourceRow } from '@/lib/reading-library-query'
import {
  SHARED_NUMBERS,
  defaultStats,
  enableSocial,
  previewFor,
  thirdPartyAnalytics,
  turnStatsOff,
  type SharedNumber,
  type StatsSettings,
} from '@learning-hub/core/reading/stats-privacy'
import {
  RETENTION_OPTIONS,
  defaultRetention,
  offNoteKey,
  runRetention,
  turnOff,
  type RetentionDays,
  type RetentionItem,
  type RetentionKind,
  type RetentionPrefs,
} from '@learning-hub/core/reading/retention'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import './reading-lane-catalogs'

const STATS_KEY = 'reading.stats-privacy'
const RETENTION_KEY = 'reading.retention'

const NUMBER_KEYS: Record<SharedNumber, string> = {
  pages: 'l6b.stats.number.pages',
  minutes: 'l6b.stats.number.minutes',
  streak: 'l6b.stats.number.streak',
  finished: 'l6b.stats.number.finished',
}

const KIND_KEYS: Record<RetentionKind, string> = {
  transcripts: 'l6b.retention.kind.transcripts',
  extractedText: 'l6b.retention.kind.extractedText',
}

const DAY_KEYS: Record<string, string> = {
  keep: 'l6b.retention.days.keep',
  '30': 'l6b.retention.days.30',
  '90': 'l6b.retention.days.90',
  '365': 'l6b.retention.days.365',
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return { ...fallback, ...(JSON.parse(raw) as object) } as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  writeDeviceStorage(key, JSON.stringify(value))
}

export function ReadingPrivacyPanel({
  className,
  sources: handed,
}: {
  className?: string
  /**
   * The library rows the page already read, or `null` while that read is in flight. Undefined keeps
   * this panel's own read, for a caller with no library of its own to hand over: `/reading` mounts
   * three surfaces over one list, and each of them asking for it was three reads per page open
   * (#2373).
   */
  sources?: LibrarySourceRow[] | null
}) {
  const { t } = useReadingTranslator()
  const [stats, setStats] = useState<StatsSettings>(() => defaultStats())
  const [retention, setRetention] = useState<RetentionPrefs>(() => defaultRetention())
  // The panel's own read of the library, used only when the page has not handed one over. A failed
  // read is drawn as a failure: it used to fall through to an empty source list, so the retention
  // preview said a run would remove nothing on a request that never answered (#2995).
  const sourcesRead = useReadResult(
    () => apiGet<{ sources?: LibrarySourceRow[] }>('/api/reading'),
    'own',
    { enabled: handed === undefined },
  )
  const sources: LibrarySourceRow[] =
    handed !== undefined
      ? (handed ?? [])
      : sourcesRead.state.status === 'ready'
        ? (sourcesRead.state.data.sources ?? [])
        : []
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    setStats(readJson(STATS_KEY, defaultStats()))
    setRetention(readJson(RETENTION_KEY, defaultRetention()))
  }, [])

  const saveStats = useCallback((next: StatsSettings) => {
    setStats(next)
    writeJson(STATS_KEY, next)
  }, [])

  const saveRetention = useCallback((next: RetentionPrefs) => {
    setRetention(next)
    writeJson(RETENTION_KEY, next)
  }, [])

  /** The extracted text of each source is derived data; the source row and its annotations are not. */
  const items = useMemo<RetentionItem[]>(
    () =>
      sources.map((source) => ({
        id: String(source.id),
        kind: 'extractedText' as RetentionKind,
        lastOpenedAt: source.lastReadAt ?? source.addedAt ?? '',
        queuedMutation: false,
      })),
    [sources],
  )

  const run = useMemo(
    () => runRetention(items, retention, new Date().toISOString()),
    [items, retention],
  )

  const shared = previewFor(stats)

  return (
    <section className={className} aria-label={t('l6b.stats.section')} data-reading-privacy>
      <h2 className="mb-2 text-lg font-semibold">{t('l6b.stats.title')}</h2>

      <div className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
        <h3 className="text-sm font-medium">{t('l6b.stats.reading')}</h3>
        <label className="mt-2 flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={stats.syncOwnDevices}
            onChange={(event) => saveStats({ ...stats, syncOwnDevices: event.target.checked })}
          />
          {t('l6b.stats.syncDevices')}
        </label>
        <label className="mt-2 flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={stats.socialSurfaces}
            onChange={(event) =>
              saveStats(
                event.target.checked
                  ? enableSocial(
                      stats,
                      stats.sharedNumbers.length > 0 ? stats.sharedNumbers : ['pages'],
                    )
                  : { ...stats, socialSurfaces: false, sharedNumbers: [] },
              )
            }
          />
          {t('l6b.stats.socialSurfaces')}
        </label>

        <fieldset className="mt-2" disabled={!stats.socialSurfaces}>
          <legend className="text-xs text-secondary">{t('l6b.stats.legend')}</legend>
          <div className="mt-1 flex flex-wrap gap-3">
            {SHARED_NUMBERS.map((number) => (
              <label
                key={number}
                className="flex items-center gap-1 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11"
              >
                <input
                  type="checkbox"
                  disabled={!stats.socialSurfaces}
                  checked={stats.sharedNumbers.includes(number)}
                  onChange={(event) => {
                    const next = event.target.checked
                      ? [...stats.sharedNumbers, number]
                      : stats.sharedNumbers.filter((value) => value !== number)
                    saveStats(enableSocial(stats, next))
                  }}
                />
                {t(NUMBER_KEYS[number])}
              </label>
            ))}
          </div>
        </fieldset>

        <p className="mt-2 text-xs text-tertiary">
          {shared.length === 0
            ? t('l6b.stats.shared.none')
            : t('l6b.stats.shared.some', {
                list: shared.map((number) => t(NUMBER_KEYS[number])).join(', '),
              })}
        </p>
        <p className="mt-1 text-xs text-tertiary">
          {thirdPartyAnalytics() ? t('l6b.stats.thirdParty.on') : t('l6b.stats.thirdParty.off')}
        </p>

        <button
          type="button"
          className="mt-2 rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
          onClick={() => {
            const off = turnStatsOff(stats)
            saveStats(off.settings)
            setNotice(t('l6b.stats.notice.off'))
          }}
        >
          {t('l6b.stats.turnOff')}
        </button>
      </div>

      <div className="mt-3 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
        <h3 className="text-sm font-medium">{t('l6b.retention.title')}</h3>
        <p className="mt-1 text-xs text-tertiary">{t('l6b.retention.note')}</p>
        {(['transcripts', 'extractedText'] as RetentionKind[]).map((kind) => (
          <label key={kind} className="mt-2 flex items-center justify-between gap-2 text-sm">
            <span>{t(KIND_KEYS[kind])}</span>
            <select
              className="input"
              value={String(retention[kind])}
              onChange={(event) => {
                const raw = event.target.value
                const days: RetentionDays = raw === 'keep' ? 'keep' : (Number(raw) as 30 | 90 | 365)
                saveRetention({ ...retention, [kind]: days })
              }}
            >
              {RETENTION_OPTIONS.map((option) => (
                <option key={String(option)} value={String(option)}>
                  {t(DAY_KEYS[String(option)] ?? 'l6b.retention.days.keep')}
                </option>
              ))}
            </select>
          </label>
        ))}

        {handed === undefined && sourcesRead.state.status === 'failed' ? (
          <LocalizedLoadFailure
            error={sourcesRead.state.error}
            what={t('l6b.retention.title')}
            onRetry={sourcesRead.reload}
          />
        ) : (
          <p className="mt-2 text-sm" role="status">
            {t(run.summaryKey, { value: run.counts.removed })}
          </p>
        )}
        {run.counts.skipped > 0 ? (
          <p className="text-xs text-tertiary">
            {t('l6b.retention.skipped', { n: run.counts.skipped })}
          </p>
        ) : null}
        <p className="mt-1 text-xs text-tertiary">
          {t('l6b.retention.offLine', { note: t(offNoteKey()) })}
        </p>
        <button
          type="button"
          className="mt-2 rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
          onClick={() => saveRetention(turnOff(retention, 'transcripts'))}
        >
          {t('l6b.retention.turnOff')}
        </button>
      </div>

      {notice ? (
        <p className="mt-2 text-xs text-tertiary" role="status">
          {notice}
        </p>
      ) : null}
    </section>
  )
}
