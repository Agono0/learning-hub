'use client'

/**
 * Reminders for a block, and what happened to the reminders that queued while the device was offline
 * (PLN-141, PLN-142, PLN-215).
 *
 * The times come from `@learning-hub/core/study-plan-rules/reminders` through
 * `/api/planner/reminders`: the offsets the planner offers, the time each one fires at for a block
 * start, and the reason a reminder is refused when the block is already past. The offline queue is
 * the device's own list under `planner.queued-reminders`; when there is none the card says so
 * instead of showing an empty reconcile.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { BellRing } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { formatAppTime } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, Panel } from '@/ui'
import { TemporalInput } from '@/components/ui/temporal-input'

const WORKSPACE_KEY = 'pages-active-workspace'
const QUEUED_REMINDERS_KEY = 'planner.queued-reminders'

type Level = { minutes: number; fireAt: number | null; ok: boolean; refusal: string | null }

const COPY = {
  en: {
    title: 'Reminders',
    hint: 'When each reminder fires for the block start you pick. Nothing is scheduled here.',
    start: 'Block starts at',
    pastItem: 'This block already started, so no reminder can be set for it.',
    queued: 'Queued while offline',
    nothingQueued: 'Nothing is waiting to be delivered.',
    reconcile: 'Reconcile the queue',
    delivered: 'delivered',
    dropped: 'dropped',
    diagnostic: 'One diagnostic was sent with the count.',
    error: 'The reminders could not be read.',
    minutes: 'minutes before',
  },
  ar: {
    title: 'التذكيرات',
    hint: 'متى يُطلق كل تذكير بحسب بداية الكتلة التي تختارها. لا شيء يُجدول هنا.',
    start: 'تبدأ الكتلة عند',
    pastItem: 'بدأت هذه الكتلة بالفعل، فلا يمكن ضبط تذكير لها.',
    queued: 'ما انتظر أثناء الانقطاع',
    nothingQueued: 'لا شيء ينتظر التسليم.',
    reconcile: 'طابق القائمة',
    delivered: 'سُلّم',
    dropped: 'أُسقط',
    diagnostic: 'أُرسل تشخيص واحد بالعدد.',
    error: 'تعذّرت قراءة التذكيرات.',
    minutes: 'دقيقة قبل',
  },
} as const

interface ReconcileResponse {
  deliver: { id: string }[]
  dropped: { reminder: { id: string }; reason: string }[]
  notice: { count: number } | null
  diagnostic: { droppedCount: number } | null
}

export function ReminderReconcileCard() {
  const locale = useStoredSetting<string>('language.locale') === 'ar' ? 'ar' : 'en'
  const copy = COPY[locale]
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [start, setStart] = useState('')
  const [options, setOptions] = useState<Level[]>([])
  const [queued, setQueued] = useState<number>(0)
  const [result, setResult] = useState<ReconcileResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setWorkspaceId(readDeviceStorage(WORKSPACE_KEY))
    try {
      const raw = window.localStorage.getItem(QUEUED_REMINDERS_KEY)
      const list = raw ? (JSON.parse(raw) as unknown[]) : []
      setQueued(Array.isArray(list) ? list.length : 0)
    } catch {
      setQueued(0)
    }
  }, [])

  const itemStart = start ? new Date(start).getTime() : null

  const load = useCallback(async () => {
    if (!workspaceId || itemStart === null || Number.isNaN(itemStart)) return
    setError(null)
    try {
      const data = await apiGet<{ options: Level[] }>('/api/planner/reminders', {
        workspaceId,
        itemStart,
      })
      setOptions(data.options)
    } catch {
      setError(copy.error)
    }
  }, [workspaceId, itemStart, copy.error])

  useEffect(() => {
    void load()
  }, [load])

  const reconcile = useCallback(async () => {
    if (!workspaceId) return
    setBusy(true)
    setError(null)
    try {
      const raw = window.localStorage.getItem(QUEUED_REMINDERS_KEY)
      const queue = raw ? (JSON.parse(raw) as unknown[]) : []
      const answer = await apiSend<ReconcileResponse>(
        `/api/planner/reminders?workspaceId=${workspaceId}`,
        'POST',
        { now: Date.now(), dropStale: true, queue, blocks: {} },
      )
      setResult(answer)
      if (answer.dropped.length > 0 || answer.deliver.length > 0) {
        window.localStorage.setItem(QUEUED_REMINDERS_KEY, '[]')
        setQueued(0)
      }
    } catch {
      setError(copy.error)
    } finally {
      setBusy(false)
    }
  }, [workspaceId, copy.error])

  const past = options.length > 0 && options.every((option) => !option.ok)

  return (
    <Panel className="space-y-3">
      <div className="flex items-center gap-2">
        <BellRing size={14} className="text-(--ac-strong) dark:text-(--ac-text)" />
        <p className="text-sm font-semibold">{copy.title}</p>
      </div>
      <p className="text-xs text-tertiary">{copy.hint}</p>

      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-tertiary">{copy.start}</span>
        <TemporalInput
          type="datetime-local"
          aria-label={copy.start}
          value={start}
          onChange={(event) => setStart(event.target.value)}
          className="rounded-xl border border-neutral-200 bg-white/70 px-2 py-1.5 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
        />
      </label>

      {past ? (
        <Callout tone="warning">{copy.pastItem}</Callout>
      ) : (
        options.length > 0 && (
          <ul className="space-y-1 text-sm">
            {options.map((option) => (
              <li key={option.minutes} className="flex items-center justify-between gap-2">
                <span>
                  {option.minutes} {copy.minutes}
                </span>
                <span className="tabular-nums text-tertiary">
                  {option.fireAt === null ? '' : formatAppTime(new Date(option.fireAt))}
                </span>
              </li>
            ))}
          </ul>
        )
      )}

      <div className="space-y-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">
            {copy.queued}
          </p>
          <Badge>{queued}</Badge>
        </div>
        {queued === 0 ? (
          <p className="text-sm text-tertiary">{copy.nothingQueued}</p>
        ) : (
          <Button variant="secondary" disabled={busy} onClick={() => void reconcile()}>
            {copy.reconcile}
          </Button>
        )}
        {result && (
          <p className="text-sm">
            {result.deliver.length} {copy.delivered}, {result.dropped.length} {copy.dropped}
            {result.diagnostic ? ` - ${copy.diagnostic}` : ''}
          </p>
        )}
      </div>

      {error && <Callout tone="danger">{error}</Callout>}
    </Panel>
  )
}
