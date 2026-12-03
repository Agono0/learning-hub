'use client'

/**
 * Settings > Platform runtime: the capability layer's own answers, and the outbox this device holds.
 *
 * The top half is `GET /api/platform/runtime`: one section per rule family (device pressure, shell,
 * widgets, files, network, offline, notices), each row the return value of the module that decides
 * it. The readings a browser can supply itself - battery level and charging, whether it is online -
 * are sent as query parameters, so the report is about this device rather than a hypothetical one.
 *
 * The bottom half is the real offline queue (`@/lib/offline-queue`), not a copy: the rows come from
 * the browser's own storage, the ages and reasons from the outbox rule, and "Send now" runs the
 * queue's own flush. A write the server refuses stays in the list with its reason, which is the
 * point of showing it here rather than in a toast that disappears.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import { Badge, Button, Callout, Skeleton } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { usePendingWrites } from '@/lib/offline-writes'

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

interface OutboxRow {
  id: string
  kind: string
  state: 'pending' | 'failed'
  age: string
  ageLabel: { key: string; params: Record<string, number> }
  reason: string | null
  stale: boolean
  retryable: boolean
}

interface OutboxView {
  counts: { pending: number; failed: number }
  label: { key: string; params: { count: number } }
  rows: OutboxRow[]
  staleIds: string[]
  canDrain: boolean
  summary: { text: string } | null
  progress: string
}

interface BatteryLike {
  level: number
  charging: boolean
  addEventListener?: (type: string, listener: () => void) => void
}

/** The battery reading, when this browser exposes it. Absent is "the platform did not say". */
function useBattery(): { level: number | null; charging: boolean | null } {
  const [reading, setReading] = useState<{ level: number | null; charging: boolean | null }>({
    level: null,
    charging: null,
  })

  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> }
    if (typeof nav.getBattery !== 'function') return
    let live = true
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
      .catch(() => setReading({ level: null, charging: null }))
    return () => {
      live = false
    }
  }, [])

  return reading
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
  const battery = useBattery()
  const online = useOnline()
  const { entries, flush } = usePendingWrites()
  const [report, setReport] = useState<RuntimeEnvelope | null>(null)
  const [reportError, setReportError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<OutboxView | null>(null)
  const [viewError, setViewError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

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
      setReportError(error instanceof Error ? error.message : 'the report could not be read')
    } finally {
      setLoading(false)
    }
  }, [query])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  /** Ask the outbox rule about the queue this browser actually holds. */
  const loadView = useCallback(async () => {
    try {
      const result = await apiSend<{ ok: boolean; view: OutboxView }>(
        '/api/platform/runtime',
        'POST',
        {
          action: 'outbox',
          queue: entries,
          connection: online ? 'online' : 'offline',
          nowMs: Date.now(),
        },
      )
      setView(result.view)
      setViewError(null)
    } catch (error) {
      setView(null)
      setViewError(error instanceof Error ? error.message : 'the queue could not be read')
    }
  }, [entries, online])

  useEffect(() => {
    void loadView()
  }, [loadView])

  const sendNow = useCallback(async () => {
    setSending(true)
    try {
      await flush()
      await loadView()
    } finally {
      setSending(false)
    }
  }, [flush, loadView])

  return (
    <section className="space-y-4" aria-label="Platform runtime">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Activity className="size-4" aria-hidden /> What this device will do
          </h2>
          <p className="mt-1 text-xs text-tertiary">
            Each line is the rule module's own answer for this device. Battery and connection come
            from the browser; nothing here is stored.
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void loadReport()}
          aria-label="Refresh report"
        >
          <RefreshCw className="size-4" aria-hidden /> Refresh
        </Button>
      </header>

      {report ? (
        <p className="flex items-center gap-2 text-xs text-tertiary">
          <Badge tone={report.connection === 'online' ? 'success' : 'neutral'}>
            {report.connection}
          </Badge>
          battery {report.input.batteryLevel ?? 'unknown'}% · thermal {report.input.thermal} ·
          locale {report.input.locale}
        </p>
      ) : null}

      {reportError ? (
        <Callout tone="danger">
          The runtime report could not be read: {reportError}. The rules below are unchanged; this
          is the request failing, not a capability being absent.
        </Callout>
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

      <article className="panel-inset p-4">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Outbox on this device</h3>
            <p className="mt-1 text-xs text-tertiary">
              {view
                ? `${view.counts.pending} waiting, ${view.counts.failed} refused${view.staleIds.length > 0 ? `, ${view.staleIds.length} older than a month` : ''}`
                : 'Reading the queue…'}
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => void sendNow()}
            disabled={sending || !view?.canDrain}
            aria-label="Send the queued writes now"
          >
            {sending ? 'Sending…' : 'Send now'}
          </Button>
        </header>

        {viewError ? (
          <Callout tone="danger">
            The queue could not be read: {viewError}. The writes are still on this device.
          </Callout>
        ) : null}

        {view && view.rows.length === 0 ? (
          <p className="text-sm text-tertiary">
            Nothing is waiting. A write made while the connection is down appears here, with the
            reason it failed if the server refuses it.
          </p>
        ) : null}

        {view && view.rows.length > 0 ? (
          <ul className="space-y-2">
            {view.rows.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-(--ac-soft) pt-2 first:border-0 first:pt-0"
              >
                <div>
                  <p className="text-sm">{row.kind}</p>
                  <p className="text-xs text-tertiary">
                    {row.age}
                    {row.reason ? ` · refused: ${row.reason}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {row.stale ? <Badge tone="neutral">older than a month</Badge> : null}
                  <Badge tone={row.state === 'failed' ? 'danger' : 'neutral'}>{row.state}</Badge>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {view?.summary ? <p className="mt-3 text-xs text-tertiary">{view.summary.text}</p> : null}
      </article>
    </section>
  )
}
