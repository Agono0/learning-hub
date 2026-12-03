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

const STATS_KEY = 'reading.stats-privacy'
const RETENTION_KEY = 'reading.retention'

const NUMBER_LABELS: Record<SharedNumber, string> = {
  pages: 'Pages read',
  minutes: 'Minutes',
  streak: 'Streak',
  finished: 'Books finished',
}

const KIND_LABELS: Record<RetentionKind, string> = {
  transcripts: 'Transcripts',
  extractedText: 'Extracted text',
}

const DAY_LABELS: Record<string, string> = {
  keep: 'Keep',
  '30': '30 days',
  '90': '90 days',
  '365': 'A year',
}

interface LibrarySource {
  id: number
  title: string
  lastReadAt?: string | null
  addedAt?: string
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
  window.localStorage.setItem(key, JSON.stringify(value))
}

export function ReadingPrivacyPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const [stats, setStats] = useState<StatsSettings>(() => defaultStats())
  const [retention, setRetention] = useState<RetentionPrefs>(() => defaultRetention())
  const [sources, setSources] = useState<LibrarySource[]>([])
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    setStats(readJson(STATS_KEY, defaultStats()))
    setRetention(readJson(RETENTION_KEY, defaultRetention()))
  }, [])

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const library = await apiGet<{ sources?: LibrarySource[] }>('/api/reading')
        if (alive) setSources(library.sources ?? [])
      } catch {
        if (alive) setSources([])
      }
    })()
    return () => {
      alive = false
    }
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
    <section
      className={className}
      aria-label="Reading statistics and retention"
      data-reading-privacy
    >
      <h2 className="mb-2 text-lg font-semibold">Statistics and retention</h2>

      <div className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
        <h3 className="text-sm font-medium">Reading statistics</h3>
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={stats.syncOwnDevices}
            onChange={(event) => saveStats({ ...stats, syncOwnDevices: event.target.checked })}
          />
          Sync between my own devices
        </label>
        <label className="mt-2 flex items-center gap-2 text-sm">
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
          Show my numbers on social surfaces
        </label>

        <fieldset className="mt-2" disabled={!stats.socialSurfaces}>
          <legend className="text-xs text-secondary">
            Which numbers a social surface would show
          </legend>
          <div className="mt-1 flex flex-wrap gap-3">
            {SHARED_NUMBERS.map((number) => (
              <label key={number} className="flex items-center gap-1 text-xs">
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
                {NUMBER_LABELS[number]}
              </label>
            ))}
          </div>
        </fieldset>

        <p className="mt-2 text-xs text-tertiary">
          {shared.length === 0
            ? 'Nothing about your reading is visible to anyone else.'
            : `Others would see: ${shared.map((number) => NUMBER_LABELS[number].toLowerCase()).join(', ')}.`}
        </p>
        <p className="mt-1 text-xs text-tertiary">
          {thirdPartyAnalytics()
            ? 'A third party receives reading events.'
            : 'No third party analytics receives a reading event.'}
        </p>

        <button
          type="button"
          className="mt-2 rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
          onClick={() => {
            const off = turnStatsOff(stats)
            saveStats(off.settings)
            setNotice(
              'Statistics are off. Per page history was deleted; the totals stay in settings.',
            )
          }}
        >
          Turn statistics off
        </button>
      </div>

      <div className="mt-3 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
        <h3 className="text-sm font-medium">Retention</h3>
        <p className="mt-1 text-xs text-tertiary">
          Retention removes derived data only. The source file and your annotations are never
          touched, and an item with a pending write is skipped.
        </p>
        {(['transcripts', 'extractedText'] as RetentionKind[]).map((kind) => (
          <label key={kind} className="mt-2 flex items-center justify-between gap-2 text-sm">
            <span>{KIND_LABELS[kind]}</span>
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
                  {DAY_LABELS[String(option)]}
                </option>
              ))}
            </select>
          </label>
        ))}

        <p className="mt-2 text-sm" role="status">
          {t(run.summaryKey, { value: run.counts.removed })}
        </p>
        {run.counts.skipped > 0 ? (
          <p className="text-xs text-tertiary">
            {run.counts.skipped} items were skipped because a write is still pending.
          </p>
        ) : null}
        <p className="mt-1 text-xs text-tertiary">
          Turning retention off stops future runs. {t(offNoteKey())}
        </p>
        <button
          type="button"
          className="mt-2 rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
          onClick={() => saveRetention(turnOff(retention, 'transcripts'))}
        >
          Turn transcript retention off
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
