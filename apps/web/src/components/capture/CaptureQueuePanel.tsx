'use client'

/**
 * The queue and failure console (spec 17.07 CST-007, 17.65 OFL-008).
 *
 * Every capture still on this device is one row: kind, size, capture time, attempts and the last
 * send outcome in plain words, never the content. The rows are the real outbox
 * (`localOutboxStore`) that the quick box, selection, voice and share surfaces write; the demo
 * "Clip address" form that used to invent rows here is gone, because a console over a queue no
 * capture ever enters consoles nobody. Each outbox row maps through `outboxConsoleItem` and
 * renders as `consoleRow`. A selection retries up to fifty rows and says how many were refused
 * (`retrySelection`), discard removes the row and says nothing was saved (`discard`), and a row
 * parked at five attempts says why a retry will not help (`parkedReason`). The counts row is
 * `outboxCounts`, the same numbers settings shows, so the two screens cannot disagree.
 *
 * Below the local rows sits the server section (CAP-8): the rows the account's server queue holds,
 * from any device, labelled as server-held. A capture the server saw fail is handed there and
 * leaves the local list. Its Retry is the existing `POST /api/capture/queue/retry`, which moves the
 * row to the front of the line; on the device that still has the body it also sends it now. Open goes
 * to `/inbox?target=<clientId>`. A person's Retry on a local row is exempt from the share retry wait.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ListChecks } from 'lucide-react'
import {
  CONSOLE_SELECTION_MAX,
  consoleRow,
  discard,
  outboxConsoleItem,
  parkedReason,
  retrySelection,
} from '@learning-hub/core/capture/queue-console'
import { outboxCounts } from '@learning-hub/core/capture/queue-durability'
import { formatMoment } from '@/lib/app-locale'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  drainLocalOutbox,
  localOutboxStore,
  type HandedOffItem,
  type HeldCapture,
} from '@/lib/capture-outbox-store'
import { apiGet, apiSend } from '@/lib/transport'
import type { StoredOutboxItem } from '@/lib/capture-outbox-idb'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import './capture-lane-catalogs'
import { formatAppNumber } from '@/lib/format'

/** "8 KB" or "1.4 MB" in the reader's digits. Under 1 MB it says KB, and never "0 KB" for a real size. */
function sizeLabel(bytes: number, locale: string): string {
  const ar = locale.startsWith('ar')
  const nf = { format: (n: number) => formatAppNumber(n, { maximumFractionDigits: 1 }) }
  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024)
    return `${nf.format(mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10)} ${ar ? 'م.ب' : 'MB'}`
  }
  return `${nf.format(Math.max(bytes > 0 ? 1 : 0, Math.round(bytes / 1024)))} ${ar ? 'ك.ب' : 'KB'}`
}

/** A row of the account's server queue, as `GET /api/capture/queue` answers it. */
interface ServerRow {
  id: string
  clientId: string
  path: string
  attempts: number
  state: string
  parkedReason: string | null
  queuedAt: string
}

export function CaptureQueuePanel() {
  const { t, locale } = useAppTranslator()
  const [items, setItems] = useState<StoredOutboxItem[] | null>(null)
  const [held, setHeld] = useState<HeldCapture[]>([])
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [serverRows, setServerRows] = useState<ServerRow[]>([])

  const refresh = useCallback(async () => {
    const all = (await localOutboxStore.list()) as StoredOutboxItem[]
    // A row the server holds is shown in the server section, not twice.
    const list = all.filter((i) => (i as HandedOffItem).serverQueued !== true)
    try {
      const answer = await apiGet<{ queue?: ServerRow[] }>('/api/capture/queue')
      setServerRows(Array.isArray(answer?.queue) ? answer.queue : [])
    } catch {
      // Offline or no session: the device rows still show, the server section keeps what it had.
    }
    setItems(list)
    setHeld(localOutboxStore.held())
    setSelected((prev) => new Set([...prev].filter((id) => list.some((i) => i.clientId === id))))
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  // A held row kept from an earlier page arrives after the first paint (CAP-1), so the panel says
  // held as soon as the device hands it over instead of waiting for the next visit.
  useEffect(() => localOutboxStore.onHeldChange(() => setHeld(localOutboxStore.held())), [])

  /**
   * Retries a per-item or selected set through `retrySelection`, so the fifty cap and its refused
   * count are the rule module's, not the screen's. A retried row goes back to waiting with a fresh
   * count and the drain sends everything ready, selected or not.
   */
  const retryIds = useCallback(
    async (ids: string[]) => {
      const { retry, refused } = retrySelection(ids)
      if (retry.length === 0) return
      setBusy(true)
      try {
        const current = await localOutboxStore.list()
        for (const id of retry) {
          const item = current.find((i) => i.clientId === id)
          if (item !== undefined) {
            await localOutboxStore.put({ ...item, state: 'waiting', tries: 0 })
          }
        }
        const result = await drainLocalOutbox(undefined, { force: new Set(retry) })
        const waiting = (await localOutboxStore.list()).filter(
          (i) => (i as HandedOffItem).serverQueued !== true,
        ).length
        await refresh()
        const lines = [t('capture.console.retryResult', { sent: result.sent, waiting })]
        if (refused > 0) {
          lines.push(t('capture.console.selectionCapped', { max: CONSOLE_SELECTION_MAX, refused }))
        }
        setNote(lines.join(' '))
      } finally {
        setBusy(false)
      }
    },
    [refresh, t],
  )

  const discardOne = useCallback(
    async (id: string) => {
      const result = discard(id)
      await localOutboxStore.remove(result.removed)
      setNote(t(result.template))
      await refresh()
    },
    [refresh, t],
  )

  const retryHeldOne = useCallback(
    async (clientId: string) => {
      setBusy(true)
      try {
        await localOutboxStore.retryHeld(clientId, { manual: true })
        await drainLocalOutbox()
        await refresh()
      } finally {
        setBusy(false)
      }
    },
    [refresh],
  )

  /**
   * Retry on a server row: the existing retry route moves it to the front. When this device still
   * holds the body, the local copy is released from its server-held mark and sent now.
   */
  const retryServerOne = useCallback(
    async (row: ServerRow) => {
      setBusy(true)
      try {
        await apiSend('/api/capture/queue/retry', 'POST', { id: row.id })
        const local = (await localOutboxStore.list()).find((i) => i.clientId === row.clientId)
        if (local !== undefined) {
          const { serverQueued: _held, ...rest } = local as HandedOffItem
          await localOutboxStore.put({ ...rest, state: 'waiting', tries: 0 })
          await drainLocalOutbox(undefined, { force: new Set([row.clientId]) })
        }
        setNote(t('capture.console.server.retried'))
        await refresh()
      } catch {
        setNote(t('capture.console.server.retryFailed'))
      } finally {
        setBusy(false)
      }
    },
    [refresh, t],
  )

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const counts = useMemo(() => outboxCounts(items ?? []), [items])
  const rows = useMemo(
    () =>
      (items ?? []).map((item) => {
        const consoleItem = outboxConsoleItem(item)
        return { consoleItem, row: consoleRow(consoleItem), parked: parkedReason(consoleItem) }
      }),
    [items],
  )

  return (
    <Panel
      title={t('capture.console.title')}
      actions={
        <>
          <Badge tone={rows.length === 0 ? 'neutral' : 'warning'}>
            {t('capture.console.badge', { count: rows.length })}
          </Badge>
          <ListChecks className="h-4 w-4 text-indigo-400" />
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-tertiary">{t('capture.console.consequence')}</p>
        <p className="text-xs text-tertiary" data-testid="capture-console-counts">
          {t('capture.console.counts', counts)}
        </p>
        {note !== null && <Callout tone="neutral">{note}</Callout>}
        {held.length > 0 && (
          <Callout tone="warning" title={t('capture.console.held')}>
            <ul className="mt-1 space-y-1">
              {held.map((h) => (
                <li
                  key={h.item.clientId}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <span>
                    {t('capture.console.heldNeeds', {
                      needed: sizeLabel(h.neededBytes, locale),
                      available: sizeLabel(h.availableBytes, locale),
                    })}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => void retryHeldOne(h.item.clientId)}
                  >
                    {t('capture.console.retry')}
                  </Button>
                </li>
              ))}
            </ul>
          </Callout>
        )}
        {items !== null && items.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={busy}
              onClick={() => void retryIds(items.map((i) => i.clientId))}
            >
              {t('capture.console.retryAll')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={selected.size === 0 || busy}
              onClick={() => void retryIds([...selected])}
            >
              {t('capture.console.retrySelected', { count: selected.size })}
            </Button>
          </div>
        )}
        {serverRows.length > 0 && (
          <Callout tone="neutral" title={t('capture.console.server.title')}>
            <p className="text-xs" data-testid="capture-console-server-counts">
              {t('capture.console.server.counts', {
                waiting: serverRows.filter((r) => r.state !== 'parked').length,
                parked: serverRows.filter((r) => r.state === 'parked').length,
              })}
            </p>
            <ul className="mt-1 space-y-1">
              {serverRows.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2"
                  data-testid="capture-console-server-row"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge tone={r.state === 'parked' ? 'warning' : 'neutral'}>
                      {t('capture.console.server.badge')}
                    </Badge>
                    <span className="text-xs text-tertiary">
                      {t('capture.console.attempts', { count: r.attempts })}
                    </span>
                    <span className="text-xs text-tertiary">
                      {formatMoment(Date.parse(r.queuedAt), locale)}
                    </span>
                  </span>
                  <span className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => void retryServerOne(r)}
                    >
                      {t('capture.console.retry')}
                    </Button>
                    <a
                      className="inline-flex items-center text-sm underline"
                      href={`/inbox?target=${encodeURIComponent(r.clientId)}`}
                    >
                      {t('capture.console.server.open')}
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          </Callout>
        )}
        {items === null ? null : rows.length === 0 ? (
          <p className="text-sm text-tertiary">{t('capture.console.empty')}</p>
        ) : (
          <ul className="space-y-2">
            {rows.map(({ consoleItem, row, parked }) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-neutral-200 dark:border-white/10 p-2 text-sm"
                data-testid="capture-console-row"
              >
                <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                  <input
                    type="checkbox"
                    aria-label={t('capture.console.select')}
                    checked={selected.has(row.id)}
                    onChange={() => toggle(row.id)}
                  />
                </label>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        consoleItem.state === 'parked'
                          ? 'warning'
                          : consoleItem.state === 'failed'
                            ? 'danger'
                            : 'neutral'
                      }
                    >
                      {row.kind}
                    </Badge>
                    <span className="text-xs text-tertiary">{sizeLabel(row.byteSize, locale)}</span>
                    <span className="text-xs text-tertiary">
                      {formatMoment(row.capturedAt, locale)}
                    </span>
                    <span className="text-xs text-tertiary">
                      {t('capture.console.attempts', { count: row.attempts })}
                    </span>
                  </div>
                  <p className="mt-1 text-sm">{t(row.words)}</p>
                  {parked.parked && parked.reason !== null && (
                    <p className="text-xs text-tertiary">{t(parked.reason)}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => void retryIds([row.id])}
                  >
                    {t('capture.console.retry')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => void discardOne(row.id)}
                  >
                    {t('capture.console.discard')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  )
}
