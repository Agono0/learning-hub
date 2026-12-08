'use client'

/**
 * Snooze (NTF-009): a per-item "remind me later" menu, the list of waiting
 * snoozes with cancel, and the runner that brings due items back once.
 *
 * - `SnoozeButtons`: three presets for one notification. Not shown for
 *   channels the core marks time-sensitive.
 * - `SnoozedPanel`: waiting snoozes, soonest first, each cancellable.
 * - `SnoozeRunner`: checks once a minute (and when the tab becomes visible)
 *   for due snoozes, delivers each through the normal local notification path
 *   and marks it returned, so it comes back exactly once.
 */

import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  DND_PRESETS,
  type DndPreset,
  type NotificationChannelId,
} from '@learning-hub/core/notification-center'
import { canSnooze } from '@learning-hub/core/notification-center/gate'
import { detectDeviceZone } from '@learning-hub/core/time-prefs/zone'
import { ReadOutcome } from '@/components/ReadOutcome'
import { readResultOf } from '@/lib/read-state'
import { Button } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { deliverLocalNotification } from '@/platform/permissions'
import { useStoredSetting } from '@/lib/settings-store'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

interface Snooze {
  id: number
  channel: NotificationChannelId
  title: string
  body: string
  actionUrl: string | null
  until: string
}
const KEY = ['notifications', 'snooze']

export function SnoozeButtons({
  channel,
  title,
  body,
  actionUrl,
}: {
  channel: NotificationChannelId
  title: string
  body: string
  actionUrl: string | null
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const [msg, setMsg] = useState<'done' | 'failed' | null>(null)
  const snooze = useMutation({
    mutationFn: (preset: DndPreset) =>
      apiSend('/api/notifications/snooze', 'POST', {
        channel,
        title,
        body,
        actionUrl,
        preset,
        zone: detectDeviceZone(),
      }),
    onSuccess: () => {
      setMsg('done')
      void qc.invalidateQueries({ queryKey: KEY })
    },
    onError: () => setMsg('failed'),
  })
  if (!canSnooze(channel)) return null
  return (
    <span
      className="flex flex-wrap items-center gap-1"
      role="group"
      aria-label={t('notifications.snooze.action')}
    >
      {DND_PRESETS.map((p) => (
        <Button
          key={p}
          variant="ghost"
          disabled={snooze.isPending}
          onClick={() => snooze.mutate(p)}
        >
          {t(`notifications.snooze.${p}`, { hours: p === '3h' ? 3 : 1 })}
        </Button>
      ))}
      {msg ? (
        <span role={msg === 'failed' ? 'alert' : 'status'} className="text-xs text-tertiary">
          {t(msg === 'done' ? 'notifications.snooze.done' : 'notifications.snooze.failed')}
        </span>
      ) : null}
    </span>
  )
}

export function SnoozedPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const list = useQuery({
    queryKey: KEY,
    queryFn: () => apiGet<{ snoozes: Snooze[] }>('/api/notifications/snooze'),
  })
  const cancel = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.snooze'),
    mutationFn: (id: number) => apiSend(`/api/notifications/snooze?id=${id}`, 'DELETE'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: KEY }),
  })
  return (
    <section className="panel space-y-2" aria-labelledby="nc-snoozed">
      <h3 id="nc-snoozed" className="text-sm font-semibold">
        {t('notifications.snooze.title')}
      </h3>
      <ReadOutcome
        state={readResultOf(list)}
        onRetry={() => void list.refetch()}
        what={t('failure.what.snoozes')}
        isEmpty={(answer) => answer.snoozes.length === 0}
        empty={<p className="text-sm text-tertiary">{t('notifications.snooze.empty')}</p>}
      >
        {(answer) => (
          <ul className="space-y-2">
            {answer.snoozes.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-line px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm">{s.title}</p>
                  <p className="text-xs text-tertiary">
                    {t('notifications.snooze.returns', {
                      time: new Date(s.until).toLocaleString(locale, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }),
                    })}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  disabled={cancel.isPending}
                  onClick={() => cancel.mutate(s.id)}
                >
                  {t('notifications.snooze.cancel')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </ReadOutcome>
    </section>
  )
}

/** Renders nothing. Brings due snoozes back once each. */
export function SnoozeRunner() {
  const qc = useQueryClient()
  const running = useRef(false)
  useEffect(() => {
    const tick = async () => {
      if (running.current) return
      running.current = true
      try {
        const { due } = await apiGet<{ due: Snooze[] }>('/api/notifications/snooze')
        for (const s of due) {
          // Mark first: if delivery then fails the item is not repeated every minute.
          const res = await apiSend<{ ok: boolean }>('/api/notifications/snooze', 'PATCH', {
            id: s.id,
          })
          if (res.ok) await deliverLocalNotification(s.title, s.body, { tag: `snooze-${s.id}` })
        }
        if (due.length) void qc.invalidateQueries({ queryKey: KEY })
      } catch {
        /* offline or not ready: try again next minute */
      } finally {
        running.current = false
      }
    }
    void tick()
    const timer = setInterval(() => void tick(), 60_000)
    const onVisible = () => document.visibilityState === 'visible' && void tick()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [qc])
  return null
}
