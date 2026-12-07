'use client'

/**
 * Settings > This device (spec 25, platform edges).
 *
 * The page answers one question a person actually asks on a new phone, tablet or desktop: what
 * will this app do here, and why? Every row is computed by the platform rule module that owns the
 * behaviour (`@learning-hub/core/platform-report` calls them; nothing is restated here). The page
 * only reads the device, renders the report, and offers the three things a person can usefully do
 * with it: search the rules, hide the private ones, and test where a link will open.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  INITIAL_CONNECTION,
  connectionSignalsOf,
  observeConnection,
  shellSignals,
} from '../platform/connectivity'
import {
  buildDeviceReport,
  defaultDeviceSnapshot,
  deviceReportRowCount,
  findInReport,
  nextReportMatch,
  shellKindOf,
  visibleReport,
  type DeviceSection,
  type DeviceSnapshot,
} from '@learning-hub/core/platform-report'
import { navigationDecision } from '@learning-hub/core/platform-webview'
import { MotionSurface } from '@/motion'
import { Badge, PageHeader, Panel, TextField, Toggle } from '@/ui'
import { DeviceReportView } from '@/components/DeviceReportView'
import { readStoredSetting } from '@/lib/settings-store'
import { readDirection } from '@/lib/use-direction'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'

const VISITS_KEY = 'platform.device.visits'
const DISMISSED_KEY = 'platform.device.install-dismissed-at'

/** Counts this visit and returns the running total, so the install rule sees a real number. */
function bumpVisits(): number {
  try {
    const previous = Number(window.localStorage.getItem(VISITS_KEY) ?? '0')
    const next = Number.isFinite(previous) ? previous + 1 : 1
    window.localStorage.setItem(VISITS_KEY, String(next))
    return next
  } catch {
    return 1
  }
}

/** The running total, without counting this read as a visit. */
function readVisits(): number {
  try {
    const previous = Number(window.localStorage.getItem(VISITS_KEY) ?? '0')
    return Number.isFinite(previous) ? previous : 0
  } catch {
    return 0
  }
}

/** Days since the install prompt was dismissed, or null when it never was. */
function dismissedDaysAgo(): number | null {
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY)
    if (raw === null) return null
    const at = Number(raw)
    if (!Number.isFinite(at)) return null
    return Math.max(0, Math.floor((Date.now() - at) / 86_400_000))
  } catch {
    return null
  }
}

/** The update channel the user last chose on this device. */
function storedChannel(): 'stable' | 'nightly' {
  try {
    return window.localStorage.getItem('platform.update.channel') === 'nightly'
      ? 'nightly'
      : 'stable'
  } catch {
    return 'stable'
  }
}

/** Reads this device. Everything it cannot answer stays at the documented default. */
/**
 * The device as it is now. `countVisit` defaults to true so a caller that opens the report once
 * still counts a visit; the settings screen passes false and counts the visit itself, because it
 * re-reads the device when the language changes and a re-read is not a visit.
 */
export async function readDevice(
  locale: string,
  countVisit = true,
): Promise<DeviceSnapshot> {
  const base = defaultDeviceSnapshot()
  // One computation for the whole shell: the banner and this report both read their state from
  // `observeConnection`, and this reader only hands it the signals. `navigator.onLine` is the one
  // signal the shell measures today; the probe and the API answer have no producer yet.
  const platformOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false
  const signals = shellSignals(platformOnline)
  const connection = observeConnection({
    ...connectionSignalsOf(signals),
    previous: INITIAL_CONNECTION,
    nowMs: Date.now(),
  })
  let quota: number | null = null
  try {
    const estimate = await navigator.storage?.estimate?.()
    quota = typeof estimate?.quota === 'number' ? estimate.quota : null
  } catch {
    quota = null
  }
  return {
    ...base,
    shell: shellKindOf(navigator.userAgent),
    viewportWidthPx: window.innerWidth,
    rtl: readDirection() === 'rtl',
    locale,
    appOrigin: window.location.origin,
    visits: countVisit ? bumpVisits() : readVisits(),
    installPromptDismissedDaysAgo: dismissedDaysAgo(),
    installed: window.matchMedia?.('(display-mode: standalone)').matches ?? false,
    storageQuotaBytes: quota,
    updateChannel: storedChannel(),
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    displays: [
      {
        x: 0,
        y: 0,
        width: window.screen?.width ?? window.innerWidth,
        height: window.screen?.height ?? window.innerHeight,
      },
    ],
    savedGeometry: null,
    nowMs: Date.now(),
    connection: {
      platformOnline,
      probeReachable: signals.probeReachable,
      apiReachable: signals.apiReachable,
      state: connection.visible,
      banner: connection.banner,
      transitions: connection.next.transitions.length,
      changed: connection.changed,
    },
  }
}

/** The set of row ids the find box matched, as `section.row`. */
function matchedRowIds(sections: readonly DeviceSection[], query: string): Set<string> | null {
  if (query.trim().length === 0) return null
  const result = findInReport(sections, query)
  return new Set(result.matches.map((match) => match.blockId))
}

export function PlatformDevicePanel({ locale: localeProp }: { locale?: string }) {
  const storedLocale = readStoredSetting<string>('language.locale')
  const locale = localeProp ?? (typeof storedLocale === 'string' ? storedLocale : 'en')
  const { t, dir } = useAppTranslator(locale)

  const [snapshot, setSnapshot] = useState<DeviceSnapshot | null>(null)
  const [query, setQuery] = useState('')
  const [matchIndex, setMatchIndex] = useState(0)
  const [hidePrivate, setHidePrivate] = useState(false)
  const [testUrl, setTestUrl] = useState('https://example.com/article')

  const countedVisit = useRef(false)

  useEffect(() => {
    let cancelled = false
    // A visit is this screen opening, not every read of the device. The panel re-renders when the
    // language changes (the translator subscribes to it), this effect re-runs with the new locale,
    // and each run used to add a visit to the count the install rule consumes.
    if (!countedVisit.current) {
      countedVisit.current = true
      bumpVisits()
    }
    void readDevice(locale, false).then((next) => {
      if (!cancelled) setSnapshot(next)
    })
    return () => {
      cancelled = true
    }
  }, [locale])

  const sections = useMemo(() => (snapshot ? buildDeviceReport(snapshot) : []), [snapshot])
  const shown = useMemo(
    () =>
      visibleReport(sections, {
        canReadPage: (id) => !hidePrivate || id !== 'security',
      }),
    [sections, hidePrivate],
  )
  const matched = useMemo(() => matchedRowIds(shown, query), [shown, query])
  const filtered = useMemo(
    () =>
      matched === null
        ? shown
        : shown
            .map((section) => ({
              ...section,
              rows: section.rows.filter((row) => matched.has(`${section.id}.${row.id}`)),
            }))
            .filter((section) => section.rows.length > 0),
    [shown, matched],
  )

  const orderedMatches = useMemo(() => (matched ? [...matched] : []), [matched])

  useEffect(() => {
    const id = orderedMatches[matchIndex]
    if (!id) return
    document.getElementById(`device-row-${id}`)?.scrollIntoView({ block: 'center' })
  }, [matchIndex, orderedMatches])

  if (!snapshot) {
    return (
      <div className="w-full">
        <PageHeader title={t('platform.device.title')} />
        <p className="mt-2 text-sm text-tertiary">{t('platform.device.loading')}</p>
      </div>
    )
  }

  const totalRows = deviceReportRowCount(filtered)
  const verdict = navigationDecision(testUrl, snapshot.appOrigin)
  const matchTotal = matched?.size ?? 0

  return (
    <div className="flex w-full flex-col gap-6" dir={dir}>
      <MotionSurface id="settings.device" className="flex flex-col gap-6">
        <PageHeader title={t('platform.device.title')} subtitle={t('platform.device.subtitle')} />

        <Panel>
          <p className="text-sm text-tertiary">
            {t('platform.device.summary', { rows: totalRows, sections: filtered.length })}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <TextField
              label={t('platform.device.find.label')}
              placeholder={t('platform.device.find.placeholder')}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setMatchIndex(0)
              }}
            />
            <div className="flex flex-col justify-end gap-2">
              <p className="text-xs text-tertiary" aria-live="polite">
                {query.trim().length === 0
                  ? ''
                  : matchTotal === 0
                    ? t('platform.device.find.none')
                    : t('platform.device.find.count', { count: matchTotal })}
              </p>
              <button
                type="button"
                className="min-h-11 rounded-lg border border-(--ac-soft) px-3 text-sm hover:bg-(--ac-soft)"
                disabled={matchTotal === 0}
                onClick={() => setMatchIndex((current) => nextReportMatch(matchTotal, current, 1))}
              >
                {t('platform.device.find.next')}
              </button>
            </div>
          </div>
          <div className="mt-3">
            <Toggle
              checked={hidePrivate}
              onChange={setHidePrivate}
              label={t('platform.device.privacy.label')}
              description={t('platform.device.privacy.description')}
            />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <TextField
              label={t('platform.device.link.label')}
              placeholder={t('platform.device.link.placeholder')}
              value={testUrl}
              onChange={(event) => setTestUrl(event.target.value)}
            />
            <div className="flex flex-col justify-end gap-1">
              <p className="text-xs text-tertiary">{t('platform.device.link.verdict')}</p>
              <Badge tone={verdict === 'app-origin' ? 'success' : 'neutral'}>{verdict}</Badge>
            </div>
          </div>
        </Panel>

        <DeviceReportView sections={filtered} locale={locale} />
      </MotionSurface>
    </div>
  )
}
