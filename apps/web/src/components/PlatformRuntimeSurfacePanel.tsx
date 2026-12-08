'use client'

/**
 * Settings > Platform runtime: the capability layer's own answers, and the outbox this device holds.
 *
 * The top half is `GET /api/platform/runtime`: one section per rule family (device pressure, shell,
 * widgets, files, network, offline, notices), each row the return value of the module that decides
 * it. The readings a browser can supply itself - battery level and charging, whether it is online -
 * are sent as query parameters, so the report is about this device rather than a hypothetical one.
 *
 * The bottom half is the real offline queue (`@/lib/offline-queue`), not a copy, and it lives in
 * its own chunk (`PlatformOutboxSection`, loaded with `next/dynamic`) so the queue and transport
 * graph stays out of this route's eager reach: the rows come from
 * the browser's own storage, the ages and reasons from the outbox rule, and "Send now" runs the
 * queue's own flush. A write the server refuses stays in the list with its reason, which is the
 * point of showing it here rather than in a toast that disappears.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import { Badge, Skeleton } from '@/ui/Feedback'
import { Button } from '@/ui/Button'
import dynamic from 'next/dynamic'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { formatAppNumber } from '@/lib/format'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--c6-platform-server'

const PlatformOutboxSection = dynamic(
  () => import('@/components/PlatformOutboxSection').then((m) => m.PlatformOutboxSection),
  { ssr: false, loading: () => <Skeleton className="h-40" /> },
)

/**
 * The values the report carries that have a known set, worded in the reader's language.
 *
 * Each map falls back to the value itself, so a state the app has not met yet still prints something
 * true instead of an empty gap, which is also what the panel did before these maps existed.
 */
const THERMAL_KEY: Record<string, string> = {
  nominal: 'c6.platform.runtime.thermalState.nominal',
  fair: 'c6.platform.runtime.thermalState.fair',
  serious: 'c6.platform.runtime.thermalState.serious',
  critical: 'c6.platform.runtime.thermalState.critical',
}

const LOCALE_KEY: Record<string, string> = {
  en: 'c6.platform.runtime.localeName.en',
  ar: 'c6.platform.runtime.localeName.ar',
}

/** A report value through its map, or the value itself when the map has no row for it. */
function worded(t: (key: string) => string, map: Record<string, string>, value: string): string {
  const key = map[value]
  return key ? t(key) : value
}

/** The report's connection state, which the badge prints: an enum from the server, worded here. */
const CONNECTION_KEY: Record<RuntimeEnvelope['connection'], string> = {
  online: 'c6.platform.runtime.connection.online',
  offline: 'c6.platform.runtime.connection.offline',
  server_down: 'c6.platform.runtime.connection.serverDown',
}

interface RuntimeItem {
  id: string
  title: string
  statement: string
  detail?: string
}

interface RuntimeSection {
  id: string
  title: string
  summary: string
  items: RuntimeItem[]
}

interface RuntimeEnvelope {
  ok: boolean
  connection: 'online' | 'offline' | 'server_down'
  sections: RuntimeSection[]
  input: {
    locale: string
    batteryLevel: number | null
    batteryCharging: boolean | null
    thermal: string
    platformOnline: boolean
    probeReachable: boolean
    apiReachable: boolean
  }
}

interface BatteryLike {
  level: number
  charging: boolean
  addEventListener?: (type: string, listener: () => void) => void
}

/** The battery reading, when this browser exposes it. Absent is "the platform did not say". */
function useBattery(): {
  level: number | null
  charging: boolean | null
  /** The read itself failed. A refusal is not a device without a battery. */
  failed: unknown
  retry: () => void
} {
  const [reading, setReading] = useState<{ level: number | null; charging: boolean | null }>({
    level: null,
    charging: null,
  })
  const [failed, setFailed] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> }
    if (typeof nav.getBattery !== 'function') return
    let live = true
    setFailed(null)
    void nav
      .getBattery()
      .then((battery) => {
        if (!live) return
        const read = () =>
          setReading({
            level: Math.round(battery.level * 100),
            charging: battery.charging,
          })
        read()
        battery.addEventListener?.('levelchange', read)
        battery.addEventListener?.('chargingchange', read)
      })
      .catch((e) => {
        if (!live) return
        setReading({ level: null, charging: null })
        setFailed(e)
      })
    return () => {
      live = false
    }
  }, [attempt])

  return { ...reading, failed, retry: () => setAttempt((n) => n + 1) }
}

/** Whether the browser says it has a connection. The server answer decides the rest. */
function useOnline(): boolean {
  const [online, setOnline] = useState(true)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

function Rows({ section }: { section: RuntimeSection }) {
  return (
    <article className="panel-inset p-4">
      <header className="mb-3">
        <h3 className="text-sm font-semibold">{section.title}</h3>
        <p className="mt-1 text-xs text-tertiary">{section.summary}</p>
      </header>
      <dl className="space-y-3">
        {section.items.map((item) => (
          <div key={item.id} className="border-t border-(--ac-soft) pt-2 first:border-0 first:pt-0">
            <dt className="text-xs font-medium uppercase tracking-wider text-tertiary">
              {item.title}
            </dt>
            <dd className="mt-0.5 text-sm">{item.statement}</dd>
            {item.detail ? <dd className="mt-0.5 text-xs text-tertiary">{item.detail}</dd> : null}
          </div>
        ))}
      </dl>
    </article>
  )
}

export function PlatformRuntimeSurfacePanel() {
  const { t } = useAppTranslator()
  const battery = useBattery()
  const online = useOnline()
  const [report, setReport] = useState<RuntimeEnvelope | null>(null)
  const [reportError, setReportError] = useState<{ cause: unknown } | null>(null)
  const [loading, setLoading] = useState(true)

  const query = useMemo(
    () => ({
      battery: battery.level ?? undefined,
      charging: battery.charging === null ? undefined : battery.charging ? 1 : 0,
      online: online ? 1 : 0,
    }),
    [battery.level, battery.charging, online],
  )

  const loadReport = useCallback(async () => {
    setLoading(true)
    try {
      const result = await apiGet<RuntimeEnvelope>('/api/platform/runtime', query)
      setReport(result)
      setReportError(null)
    } catch (error) {
      setReport(null)
      setReportError({ cause: error })
    } finally {
      setLoading(false)
    }
  }, [query])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  return (
    <section className="space-y-4" aria-label={t('c6.platform.runtime')}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Activity className="size-4" aria-hidden /> {t('c6.platform.runtime.title')}
          </h2>
          <p className="mt-1 text-xs text-tertiary">{t('c6.platform.runtime.subtitle')}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void loadReport()}
          aria-label={t('c6.platform.runtime.refreshReport')}
        >
          <RefreshCw className="size-4" aria-hidden /> {t('c6.platform.runtime.refresh')}
        </Button>
      </header>

      {battery.failed ? (
        <LocalizedLoadFailure
          error={battery.failed}
          what={t('failure.what.batteryReading')}
          onRetry={battery.retry}
        />
      ) : null}

      {report ? (
        <p className="flex items-center gap-2 text-xs text-tertiary">
          <Badge tone={report.connection === 'online' ? 'success' : 'neutral'}>
            {t(CONNECTION_KEY[report.connection])}
          </Badge>
          {t('c6.platform.runtime.battery')}{' '}
          {report.input.batteryLevel === null
            ? t('c6.platform.runtime.unknown')
            : formatAppNumber(report.input.batteryLevel)}
          % ·{' '}
          {t('c6.platform.runtime.thermal')} {worded(t, THERMAL_KEY, report.input.thermal)} ·{' '}
          {t('c6.platform.runtime.locale')} {worded(t, LOCALE_KEY, report.input.locale)}
        </p>
      ) : null}

      {reportError ? (
        // The battery reading already fails in the reader's language; the report failing in English
        // beside it is the defect this panel was fixed for.
        <LocalizedLoadFailure
          error={reportError.cause}
          what={t('c6.platform.runtime.reportWhat')}
          onRetry={() => void loadReport()}
        />
      ) : null}

      {loading && !report ? (
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : null}

      {report ? (
        <div className="grid gap-3 md:grid-cols-2">
          {report.sections.map((section) => (
            <Rows key={section.id} section={section} />
          ))}
        </div>
      ) : null}

      <PlatformOutboxSection />
    </section>
  )
}
