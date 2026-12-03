'use client'

/**
 * The locked screen (spec 08 file 13, AMB-1302 to AMB-1306). While a session
 * runs, this is what the person sees: five elements and nothing else, an exit
 * control that is always on screen with one shown shortcut, one question with
 * two answers, a read-only banner when the lock belongs to another device, and
 * the room chip when a room is in play.
 *
 * The panel decides nothing: `focus-lock/locked-layout` says what may render,
 * `focus-lock/ambient-exit` builds the question and the record, `focus-lock/
 * device-lock` decides the banner, and `focus-lock/room-lock` says what a room
 * membership means for this lock.
 */
import { useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import {
  EXIT_SHORTCUT,
  exitOutcome,
  exitPrompt,
  type ExitChoice,
} from '@learning-hub/core/focus-lock/ambient-exit'
import { deviceBanner, type DeviceLockState } from '@learning-hub/core/focus-lock/device-lock'
import {
  announce,
  lockedLayout,
  type SessionStateChange,
} from '@learning-hub/core/focus-lock/locked-layout'
import { roomChip, roomLockModel } from '@learning-hub/core/focus-lock/room-lock'
import { formatAppMinutes, formatAppNumber } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

/** The device that started the lock. A label the person chose, never a hardware id. */
const DEVICE_KEY = 'focus.lock.device'

interface DeviceRecord {
  deviceId: string
  deviceLabel: string
}

function thisDevice(): DeviceRecord {
  if (typeof window === 'undefined') return { deviceId: 'this', deviceLabel: 'This device' }
  try {
    const raw = window.localStorage.getItem(DEVICE_KEY)
    if (raw !== null) {
      const parsed = JSON.parse(raw) as DeviceRecord
      if (typeof parsed.deviceId === 'string' && parsed.deviceId !== '') return parsed
    }
  } catch {
    // A malformed record is treated as none, so the panel never guesses an owner.
  }
  const created: DeviceRecord = {
    deviceId: `device-${Math.random().toString(36).slice(2, 10)}`,
    deviceLabel: 'This device',
  }
  window.localStorage.setItem(DEVICE_KEY, JSON.stringify(created))
  return created
}

export interface FocusLockPanelProps {
  /** The running session, or null when nothing runs. */
  session: { startedAt: string; plannedMinutes: number; task?: string | null } | null
  /** Seconds left on the page's own timer. */
  secondsLeft: number
  /** True when the person is in a study room. */
  inRoom?: boolean
}

export function FocusLockPanel({ session, secondsLeft, inRoom = false }: FocusLockPanelProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const [device, setDevice] = useState<DeviceRecord | null>(null)
  const [asking, setAsking] = useState(false)
  const [outcome, setOutcome] = useState<ReturnType<typeof exitOutcome> | null>(null)
  const [note, setNote] = useState('')

  useEffect(() => setDevice(thisDevice()), [])

  const running = session !== null
  const elapsedSeconds = running ? Math.max(0, session.plannedMinutes * 60 - secondsLeft) : 0
  const layout = useMemo(() => lockedLayout(session?.task ?? null), [session?.task])

  // The lock belongs to the device that started it. With one device the banner stays
  // hidden, which is the rule; it is built from a real owner record either way.
  const ownerState: DeviceLockState | null =
    running && device !== null
      ? {
          deviceId: device.deviceId,
          deviceLabel: device.deviceLabel,
          remainingMs: Math.max(0, secondsLeft) * 1000,
          endsAtMs: Date.parse(session.startedAt) + session.plannedMinutes * 60_000,
        }
      : null
  const banner = deviceBanner(ownerState, device?.deviceId ?? 'this')
  const room = roomLockModel({
    host: false,
    selfLocked: running,
    hostLocked: false,
    roomEnded: false,
  })
  const chip = roomChip(inRoom)

  // The exit control is one key, shown on screen, and it never needs a countdown,
  // a hold or a typed phrase.
  useEffect(() => {
    if (!running) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === EXIT_SHORTCUT) setAsking(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [running])

  const prompt = exitPrompt()
  const choose = (choice: ExitChoice) => {
    setOutcome(exitOutcome(choice, elapsedSeconds * 1000))
    setAsking(false)
  }

  const stateChange = (change: SessionStateChange): string => t(announce(change).key)

  if (!running) {
    return (
      <section className={`${GLASS} space-y-2 p-4`}>
        <h2 className="text-sm font-semibold text-body">{t('c4.lock.title')}</h2>
        <p className="text-xs text-tertiary">{t('c4.lock.idle')}</p>
      </section>
    )
  }

  return (
    <section
      className={`${GLASS} space-y-3 p-4`}
      aria-labelledby="focus-lock-title"
      data-politeness={layout.announcements.politeness}
    >
      <header className="flex items-center justify-between gap-2">
        <h2 id="focus-lock-title" className="text-sm font-semibold text-body">
          {t('c4.lock.title')}
        </h2>
        <div className="flex items-center gap-2">
          {chip.show && (
            <span className="rounded-full bg-hub-accent/10 px-2 py-0.5 text-[11px] text-ac-text">
              {t(chip.key)}
            </span>
          )}
          <span className="text-[11px] text-tertiary">{t('c4.lock.offline')}</span>
        </div>
      </header>

      {banner.show && (
        <p className="rounded-lg bg-neutral-100 px-3 py-2 text-xs text-secondary dark:bg-(--hub-panel-2)">
          {t(banner.messageKey, {
            device: banner.deviceLabel ?? '',
            minutes: formatAppMinutes(Math.round(banner.remainingMs / 60_000)),
          })}
        </p>
      )}

      {/* The five elements, in the order the layout contract names. */}
      <ol className="space-y-2" aria-label={t('c4.lock.elements')}>
        <li className="flex items-baseline justify-between gap-3">
          <span className="text-xs text-tertiary">{t('c4.lock.remaining')}</span>
          <span className="font-mono text-lg tabular-nums text-body">
            {formatAppMinutes(Math.max(0, Math.ceil(secondsLeft / 60)))}
          </span>
        </li>
        <li className="truncate text-sm text-secondary" title={layout.taskTitle ?? undefined}>
          {layout.taskTitle ?? t('c4.lock.noTask')}
        </li>
        <li className="flex items-center gap-2">
          <span className="text-xs text-tertiary">{t('c4.lock.soundscape')}</span>
          <span className="text-xs text-tertiary">{t('c4.lock.soundscapeValue')}</span>
        </li>
        <li>
          <label className="block text-xs text-tertiary" htmlFor="focus-lock-note">
            {t('c4.lock.note')}
          </label>
          <textarea
            id="focus-lock-note"
            className="input mt-1 w-full"
            rows={2}
            value={note}
            placeholder={t('c4.lock.notePlaceholder')}
            onChange={(event) => setNote(event.target.value)}
            onBlur={() => setNote((value) => value)}
          />
          <p className="text-[11px] text-tertiary">{t('c4.lock.noteSaves')}</p>
        </li>
        <li className="flex items-center justify-between gap-2">
          <Button variant="secondary" onClick={() => setAsking(true)}>
            {t('c4.lock.exit')}
          </Button>
          <span className="text-[11px] text-tertiary">
            {t('c4.lock.shortcut', { key: prompt.shortcut })}
          </span>
        </li>
      </ol>

      {asking && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="focus-lock-question"
          className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
        >
          <p id="focus-lock-question" className="text-sm text-body">
            {t(prompt.questionKey)}
          </p>
          <div className="flex flex-wrap gap-2">
            {prompt.choices.map((choice) => (
              <Button key={choice.choice} onClick={() => choose(choice.choice)}>
                {t(choice.labelKey)}
              </Button>
            ))}
          </div>
        </div>
      )}

      {outcome !== null && (
        <div className="space-y-1 text-xs text-secondary">
          <p>{t('c4.lock.endedEarly')}</p>
          <p>
            {t('c4.lock.kept', {
              minutes: formatAppMinutes(Math.round(outcome.elapsedMs / 60_000)),
            })}
          </p>
        </div>
      )}

      {room.roomEndNoticeKey !== null && <p className="text-xs">{t(room.roomEndNoticeKey)}</p>}

      <p className="sr-only" aria-live="polite">
        {stateChange('start')}
      </p>

      <p className="text-[11px] text-tertiary">
        {t('c4.lock.floors', {
          px: formatAppNumber(layout.focusRing.minPx),
          contrast: formatAppNumber(layout.focusRing.minContrast),
          body: formatAppNumber(layout.bodyMinPx),
        })}
      </p>
    </section>
  )
}
