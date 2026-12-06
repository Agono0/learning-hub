'use client'

/**
 * Shared timer chip (AMB-803): the room name, the time left rendered from the
 * server's block, and a way to leave the shared timer at any moment. Leaving
 * keeps the person in the room; their presence then reads "personal".
 */

import { useEffect, useState } from 'react'
import { correctDrift, displayedLeftMs, settleTimer } from '@learning-hub/core/ambient/shared-timer'
import { type SharedTimer } from '@learning-hub/core/ambient/shared-timer'
import { Button } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { formatLeft } from '@/lib/shared-timer-view'
import { useAppTranslator } from '@/lib/use-app-translator'
import './ambient-lane-catalogs'

export function SharedTimerChip({
  roomName,
  timer,
  offsetMs = 0,
  following,
  onFollowingChange,
}: {
  roomName: string
  timer: SharedTimer
  /** Server clock minus this device's clock; 0 until one is measured. */
  offsetMs?: number
  following: boolean
  onFollowingChange: (next: boolean) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [now, setNow] = useState(() => Date.now())
  const [shown, setShown] = useState<number | null>(null)

  useEffect(() => {
    if (timer.status !== 'running') return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [timer.status])

  const truth = displayedLeftMs(settleTimer(timer, now + offsetMs), now, offsetMs)
  // Keep the shown number unless it is over 2 s off, then jump (never stretch).
  const left = following ? correctDrift(shown ?? truth, truth) : truth
  useEffect(() => setShown(left), [left])

  const active = timer.status === 'running' || timer.status === 'paused'
  const label = !active
    ? t('rooms.timer.none')
    : !following
      ? t('rooms.timer.personal')
      : timer.status === 'paused'
        ? t('rooms.timer.paused')
        : formatLeft(left)

  return (
    <div
      className="flex flex-wrap items-center gap-3 rounded-[999px] border border-line px-4 py-2"
      role="group"
      aria-label={t('rooms.timer.label', { room: roomName })}
    >
      <span className="max-w-[14ch] truncate text-sm text-secondary">{roomName}</span>
      <span className="text-lg font-semibold tabular-nums" role="timer" aria-live="off" dir="ltr">
        {label}
      </span>
      {active ? (
        <Button variant="ghost" onClick={() => onFollowingChange(!following)}>
          {following ? t('rooms.timer.leave') : t('rooms.timer.rejoin')}
        </Button>
      ) : null}
    </div>
  )
}
