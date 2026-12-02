'use client'

/**
 * The marketplace review queue (spec 07.03 MKT-202, MKT-205).
 *
 * Reports used to arrive at a route with nothing on the other end. This panel is that other end:
 * one row per item with live reports, the counts that decide auto-hide, the reasons and notes, and
 * the decisions a reviewer can record. Reporter identities never reach it; the server sends counts.
 *
 * `ReportQueueView` is the pure render, so the tests read the same markup a reviewer sees.
 * `ReportQueuePanel` fetches the queue and posts decisions.
 */
import React, { useCallback, useEffect, useState } from 'react'
import {
  REPORT_REASON_LABEL_KEY,
  type ReportReason,
} from '@learning-hub/core/online/reports'
import {
  NOTE_MIN_CHARS,
  TAKEDOWN_REASON_LABEL_KEY,
  type TakedownReason,
} from '@learning-hub/core/online/moderation'
import { Badge, Button, Callout, Panel, SelectField, Skeleton, TextArea, useToast } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'

type T = (key: string, params?: Record<string, string | number>) => string

export interface QueueEntry {
  itemId: string
  reportCount: number
  engagedCount: number
  autoHide: boolean
  oldestAt: number | null
  reasons: { reason: ReportReason; count: number }[]
  notes: { reason: ReportReason; note: string }[]
  lastDecision: { action: string; reviewer: string; reason: string | null; at: number } | null
  open: boolean
}

const DECISIONS = ['hide', 'restore', 'remove'] as const
const TAKEDOWN_REASONS = Object.keys(TAKEDOWN_REASON_LABEL_KEY) as TakedownReason[]

function daysAgo(at: number | null, now: number): string {
  if (at === null) return '—'
  const days = Math.floor((now - at) / (24 * 60 * 60 * 1000))
  return String(days)
}

export function ReportQueueView({
  t,
  items,
  threshold,
  now,
  busy = false,
  onDecide,
}: {
  t: T
  items: QueueEntry[]
  threshold: number
  now: number
  busy?: boolean
  onDecide: (itemId: string, action: string, extra?: { reason?: string; note?: string }) => void
}) {
  const [takedown, setTakedown] = useState<{ itemId: string; reason: string; note: string } | null>(
    null,
  )

  return (
    <Panel title={t('marketplace.queue.title')}>
      <p className="text-xs text-secondary">{t('marketplace.queue.intro', { n: threshold })}</p>

      {items.length === 0 ? (
        <p className="mt-2 text-sm text-secondary">{t('marketplace.queue.empty')}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {items.map((entry) => {
            const form = takedown?.itemId === entry.itemId ? takedown : null
            const noteOk = (form?.note.trim().length ?? 0) >= NOTE_MIN_CHARS
            return (
              <li
                key={entry.itemId}
                data-testid="queue-row"
                className="rounded-2xl border border-border p-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{entry.itemId}</span>
                  <span className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge tone={entry.autoHide ? 'danger' : 'neutral'}>
                      {t(
                        entry.reportCount === 1
                          ? 'marketplace.queue.reportsOne'
                          : 'marketplace.queue.reports',
                        { n: entry.reportCount },
                      )}
                    </Badge>
                    <Badge tone={entry.engagedCount >= threshold ? 'warning' : 'neutral'}>
                      {t('marketplace.queue.engaged', {
                        used: entry.engagedCount,
                        limit: threshold,
                      })}
                    </Badge>
                    <span className="text-secondary">
                      {t('marketplace.queue.age', { n: daysAgo(entry.oldestAt, now) })}
                    </span>
                  </span>
                </div>

                <p className="mt-1 text-xs text-secondary">
                  {entry.reasons
                    .map((row) => `${t(REPORT_REASON_LABEL_KEY[row.reason])} x${row.count}`)
                    .join(' · ')}
                </p>

                {entry.notes.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-xs">
                    {entry.notes.slice(0, 2).map((row, index) => (
                      <li key={`${row.reason}-${index}`} className="text-secondary">
                        {t(REPORT_REASON_LABEL_KEY[row.reason])}: {row.note}
                      </li>
                    ))}
                  </ul>
                )}

                {entry.autoHide && (
                  <p className="mt-1 text-xs text-danger-text">{t('marketplace.queue.hidden')}</p>
                )}

                <p className="mt-1 text-xs text-secondary">
                  {entry.lastDecision
                    ? t('marketplace.queue.lastDecision', {
                        action: t(`marketplace.queue.action.${entry.lastDecision.action}`),
                        reviewer: entry.lastDecision.reviewer,
                      })
                    : t('marketplace.queue.undecided')}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {DECISIONS.map((action) => (
                    <Button
                      key={action}
                      variant={action === 'hide' ? 'primary' : 'secondary'}
                      disabled={busy}
                      onClick={() => onDecide(entry.itemId, action)}
                    >
                      {t(`marketplace.queue.action.${action}`)}
                    </Button>
                  ))}
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() =>
                      setTakedown(
                        form
                          ? null
                          : { itemId: entry.itemId, reason: TAKEDOWN_REASONS[0]!, note: '' },
                      )
                    }
                  >
                    {t('marketplace.queue.action.takedown')}
                  </Button>
                </div>

                {form && (
                  <div className="mt-2 space-y-2">
                    <SelectField
                      label={t('marketplace.queue.takedown.reason')}
                      value={form.reason}
                      onChange={(e) =>
                        setTakedown({ ...form, reason: e.currentTarget.value })
                      }
                    >
                      {TAKEDOWN_REASONS.map((reason) => (
                        <option key={reason} value={reason}>
                          {t(TAKEDOWN_REASON_LABEL_KEY[reason])}
                        </option>
                      ))}
                    </SelectField>
                    <TextArea
                      label={t('marketplace.queue.takedown.note')}
                      value={form.note}
                      onChange={(e) => setTakedown({ ...form, note: e.currentTarget.value })}
                    />
                    <p className="text-xs text-secondary">
                      {t('marketplace.queue.takedown.noteHint', { n: NOTE_MIN_CHARS })}
                    </p>
                    <Button
                      variant="danger"
                      disabled={busy || !noteOk}
                      onClick={() => {
                        onDecide(entry.itemId, 'takedown', {
                          reason: form.reason,
                          note: form.note.trim(),
                        })
                        setTakedown(null)
                      }}
                    >
                      {t('marketplace.queue.takedown.send')}
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

interface QueueResponse {
  items: QueueEntry[]
  now: number
  autoHideThreshold: number
}

export function ReportQueuePanel({ t }: { t: T }) {
  const [data, setData] = useState<QueueResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { toast } = useToast()

  const load = useCallback(async () => {
    try {
      const res = await apiGet<QueueResponse>('/api/marketplace/reports')
      setData(res)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function decide(itemId: string, action: string, extra?: { reason?: string; note?: string }) {
    setBusy(true)
    try {
      await apiSend('/api/marketplace/moderate', 'POST', {
        actionId: `${itemId}-${action}-${Date.now()}`,
        itemId,
        action,
        reason: extra?.reason,
        note: extra?.note,
      })
      toast({ tone: 'success', title: t('marketplace.queue.recorded') })
      await load()
    } catch (e) {
      toast({
        tone: 'danger',
        title: t('marketplace.queue.failed'),
        description: e instanceof Error ? e.message : String(e),
      })
    } finally {
      setBusy(false)
    }
  }

  if (error) return <Callout tone="danger">{error}</Callout>
  if (!data) return <Skeleton />
  return (
    <ReportQueueView
      t={t}
      items={data.items}
      threshold={data.autoHideThreshold}
      now={data.now}
      busy={busy}
      onDecide={(itemId, action, extra) => void decide(itemId, action, extra)}
    />
  )
}
