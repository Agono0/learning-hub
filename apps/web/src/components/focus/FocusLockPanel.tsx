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
 * device-lock` decides the banner and who may exit, and `focus-lock/room-lock`
 * says what a room membership means for this lock.
 *
 * The body copy is set at 16 px because the layout contract in locked-layout
 * says a locked screen never drops below it; a screen that prints the rule and
 * breaks it would be worse than one that stays quiet.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import {
  EXIT_SHORTCUT,
  exitOutcome,
  exitPrompt,
  type ExitChoice,
} from '@learning-hub/core/focus-lock/ambient-exit'
import {
  deviceBanner,
  reconnectKeepsEndTime,
  remoteExitAllowed,
  secondDeviceStart,
  type DeviceLockState,
} from '@learning-hub/core/focus-lock/device-lock'
import {
  announce,
  lockedLayout,
  type SessionStateChange,
} from '@learning-hub/core/focus-lock/locked-layout'
import { roomChip, roomExitPlan, roomLockModel } from '@learning-hub/core/focus-lock/room-lock'
import type { LifecyclePhase } from '@/components/focus/FocusLifecycle'
import { formatAppMinutes, formatAppNumber } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

/** The device that started the lock. A label the person chose, never a hardware id. */
const DEVICE_KEY = 'focus.lock.device'
/** The lock record: one per browser store, so a second device reads the same owner. */
const OWNER_KEY = 'focus.lock.owner'
/** The room membership the person set for this session. */
const ROOM_KEY = 'focus.lock.room'

interface DeviceRecord {
  deviceId: string
  deviceLabel: string
}

interface OwnerRecord {
  sessionId: string
  deviceId: string
  deviceLabel: string
  endsAtMs: number
}

interface RoomRecord {
  inRoom: boolean
  host: boolean
  ended: boolean
}

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? null : (JSON.parse(raw) as T)
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(key, JSON.stringify(value))
}

function thisDevice(): DeviceRecord {
  const stored = readJson<DeviceRecord>(DEVICE_KEY)
  if (stored !== null && typeof stored.deviceId === 'string' && stored.deviceId !== '')
    return stored
  const created: DeviceRecord = {
    deviceId: `device-${Math.random().toString(36).slice(2, 10)}`,
    deviceLabel: 'This device',
  }
  writeJson(DEVICE_KEY, created)
  return created
}

export interface FocusLockPanelProps {
  /** The running session, or null when nothing runs. */
  session: { id: number; startedAt: string; plannedMinutes: number; task?: string | null } | null
  /** Seconds left on the page's own timer. */
  secondsLeft: number
  /** Ends the session for real. The panel never pretends an exit happened. */
  onEnd: (keepTime: boolean) => void
  /** The lifecycle phase the page owns. Announcements follow it, not a constant. */
  phase?: LifecyclePhase
}

/** The announcement one lifecycle phase change produces, or null for a silent one. */
function announcementFor(
  phase: LifecyclePhase | undefined,
  previous: LifecyclePhase | null,
): SessionStateChange | null {
  if (phase === 'running') return previous === 'break' ? 'resume' : 'start'
  if (phase === 'break') return 'pause'
  if (phase === 'ended') return 'end'
  return null
}

export function FocusLockPanel({ session, secondsLeft, onEnd, phase }: FocusLockPanelProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const [device, setDevice] = useState<DeviceRecord | null>(null)
  const [owner, setOwner] = useState<OwnerRecord | null>(null)
  const [room, setRoom] = useState<RoomRecord>({ inRoom: false, host: false, ended: false })
  const [asking, setAsking] = useState(false)
  const [outcome, setOutcome] = useState<ReturnType<typeof exitOutcome> | null>(null)
  const [note, setNote] = useState('')
  const [announcement, setAnnouncement] = useState<SessionStateChange | null>(null)
  const previousPhase = useRef<LifecyclePhase | null>(null)

  const running = session !== null
  const sessionId = session?.id ?? null

  // One mount pass: the device, the lock record and the room membership. A lock
  // started here writes its owner; a record from another device is left alone.
  useEffect(() => {
    const me = thisDevice()
    setDevice(me)
    setRoom(readJson<RoomRecord>(ROOM_KEY) ?? { inRoom: false, host: false, ended: false })
    if (sessionId === null) {
      setOwner(null)
      return
    }
    const stored = readJson<OwnerRecord>(OWNER_KEY)
    if (stored !== null && stored.sessionId === sessionId) {
      setOwner(stored)
      return
    }
    const created: OwnerRecord = {
      sessionId,
      deviceId: me.deviceId,
      deviceLabel: me.deviceLabel,
      endsAtMs: Date.parse(session.startedAt) + session.plannedMinutes * 60_000,
    }
    writeJson(OWNER_KEY, created)
    setOwner(created)
  }, [sessionId, session?.startedAt, session?.plannedMinutes])

  // The note belongs to the session and is written when the field is left.
  useEffect(() => {
    if (sessionId === null) {
      setNote('')
      return
    }
    const saved = window.localStorage.getItem(`focus.lock.note.${sessionId}`)
    setNote(saved ?? '')
  }, [sessionId])

  // Announcements follow the phase the page reports: start when a session
  // begins, pause on a break, resume when it comes back, end when it is over.
  // A region fixed on one string would never say any of that.
  useEffect(() => {
    const change = announcementFor(phase, previousPhase.current)
    previousPhase.current = phase ?? null
    if (change !== null) setAnnouncement(change)
  }, [phase])

  const layout = useMemo(() => lockedLayout(session?.task ?? null), [session?.task])

  // Who holds the lock: this device, or another one. A record written by another
  // device is the case the banner exists for, and it carries no exit control.
  const ownerState: DeviceLockState | null =
    owner === null
      ? null
      : {
          deviceId: owner.deviceId,
          deviceLabel: owner.deviceLabel,
          remainingMs: Math.max(0, owner.endsAtMs - Date.now()),
          endsAtMs: owner.endsAtMs,
        }
  const banner = deviceBanner(ownerState, device?.deviceId ?? '')
  const otherDevice = owner !== null && device !== null && owner.deviceId !== device.deviceId
  const second = secondDeviceStart(otherDevice)
  const mayExit = owner === null || remoteExitAllowed(owner.deviceId, device?.deviceId ?? '')
  // A reload keeps the end time instead of restarting the timer.
  const remainingSeconds =
    owner === null
      ? Math.max(0, secondsLeft)
      : Math.max(
          0,
          Math.round(reconnectKeepsEndTime(owner.endsAtMs, Date.now()).remainingMs / 1000),
        )

  const roomModel = roomLockModel({
    host: room.host,
    selfLocked: running,
    // A guest never learns whether the host's own screen is locked, so this is
    // only ever true for the host's own view of their lock.
    hostLocked: room.host && running,
    roomEnded: room.ended,
  })
  const chip = roomChip(room.inRoom)

  // The exit control is one key, shown on screen, and it never needs a countdown,
  // a hold or a typed phrase.
  useEffect(() => {
    if (!running || !mayExit) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === EXIT_SHORTCUT) setAsking(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [running, mayExit])

  const prompt = exitPrompt()
  const choose = (choice: ExitChoice) => {
    const kept = exitOutcome(choice, Math.max(0, session?.plannedMinutes ?? 0) * 60_000)
    // A room is left before the lock goes, and "end and keep" keeps the session.
    const plan = roomExitPlan(choice)
    if (room.inRoom) {
      const left: RoomRecord = { inRoom: false, host: false, ended: false }
      setRoom(left)
      writeJson(ROOM_KEY, left)
    }
    setOutcome(kept)
    setAsking(false)
    setAnnouncement('end')
    onEnd(plan.sessionKept)
  }

  const leaveRoom = () => {
    const next: RoomRecord = { inRoom: false, host: false, ended: true }
    setRoom(next)
    writeJson(ROOM_KEY, next)
  }

  const joinRoom = () => {
    const next: RoomRecord = { inRoom: true, host: false, ended: false }
    setRoom(next)
    writeJson(ROOM_KEY, next)
  }

  const saveNote = () => {
    if (sessionId === null) return
    window.localStorage.setItem(`focus.lock.note.${sessionId}`, note)
  }

  if (!running) {
    return (
      <section className={`${GLASS} space-y-2 p-4 text-base`}>
        <h2 className="text-base font-semibold text-body">{t('c4.lock.title')}</h2>
        {outcome !== null && (
          <div className="space-y-1 text-base text-secondary">
            <p>{t('c4.lock.endedEarly')}</p>
            <p>
              {t('c4.lock.kept', {
                minutes: formatAppMinutes(Math.round(outcome.elapsedMs / 60_000)),
              })}
            </p>
          </div>
        )}
        <p className="text-base text-tertiary">{t('c4.lock.idle')}</p>
        {/* The region outlives the running layout: "session ended" is announced
            after the locked screen is gone, not into a removed node. */}
        <p className="sr-only" aria-live={layout.announcements.politeness}>
          {announcement === null ? '' : t(announce(announcement).key)}
        </p>
      </section>
    )
  }

  return (
    <section
      className={`${GLASS} space-y-3 p-4 text-base`}
      aria-labelledby="focus-lock-title"
      data-politeness={layout.announcements.politeness}
    >
      <header className="flex items-center justify-between gap-2">
        <h2 id="focus-lock-title" className="text-base font-semibold text-body">
          {t('c4.lock.title')}
        </h2>
        <div className="flex items-center gap-2">
          {chip.show && (
            <span className="rounded-full bg-hub-accent/10 px-2 py-0.5 text-base text-ac-text">
              {t(chip.key)}
            </span>
          )}
          <span className="text-base text-tertiary">{t('c4.lock.offline')}</span>
        </div>
      </header>

      {banner.show && (
        <p className="rounded-lg bg-neutral-100 px-3 py-2 text-base text-secondary dark:bg-(--hub-panel-2)">
          {t(banner.messageKey, {
            device: banner.deviceLabel ?? '',
            minutes: formatAppMinutes(Math.round(banner.remainingMs / 60_000)),
          })}
        </p>
      )}

      {second.ask && second.messageKey !== null && (
        <div className="space-y-1">
          <p className="text-base text-secondary">{t(second.messageKey)}</p>
          {/* The default is stated, not hidden behind a control: the spec says both
              sessions are kept and never merged. */}
          <p className="text-base text-tertiary">{t('c4.lock.keepBoth')}</p>
        </div>
      )}

      {/* The five elements, in the order the layout contract names. */}
      <ol className="space-y-2" aria-label={t('c4.lock.elements')}>
        <li className="flex items-baseline justify-between gap-3">
          <span className="text-base text-tertiary">{t('c4.lock.remaining')}</span>
          <span className="font-mono text-base tabular-nums text-body">
            {formatAppMinutes(Math.max(0, Math.ceil(remainingSeconds / 60)))}
          </span>
        </li>
        <li className="truncate text-base text-secondary" title={layout.taskTitle ?? undefined}>
          {layout.taskTitle ?? t('c4.lock.noTask')}
        </li>
        <li className="flex items-center gap-2">
          <span className="text-base text-tertiary">{t('c4.lock.soundscape')}</span>
          <span className="text-base text-tertiary">{t('c4.lock.soundscapeValue')}</span>
        </li>
        <li>
          <label className="block text-base text-tertiary" htmlFor="focus-lock-note">
            {t('c4.lock.note')}
          </label>
          <textarea
            id="focus-lock-note"
            className="input mt-1 w-full text-base"
            rows={2}
            value={note}
            placeholder={t('c4.lock.notePlaceholder')}
            onChange={(event) => setNote(event.target.value)}
            onBlur={saveNote}
          />
          <p className="text-base text-tertiary">{t('c4.lock.noteSaves')}</p>
        </li>
        <li className="flex flex-wrap items-center justify-between gap-2">
          {mayExit ? (
            <Button variant="secondary" className="text-base" onClick={() => setAsking(true)}>
              {t('c4.lock.exit')}
            </Button>
          ) : (
            <span className="text-base text-tertiary">{t('c4.lock.noExitHere')}</span>
          )}
          {/* A shortcut that does nothing on this device must not be advertised here. */}
          {mayExit && (
            <span className="text-base text-tertiary">
              {t('c4.lock.shortcut', { key: prompt.shortcut })}
            </span>
          )}
        </li>
      </ol>

      {asking && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="focus-lock-question"
          className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
        >
          <p id="focus-lock-question" className="text-base text-body">
            {t(prompt.questionKey)}
          </p>
          <div className="flex flex-wrap gap-2">
            {prompt.choices.map((choice) => (
              <Button
                key={choice.choice}
                className="text-base"
                onClick={() => choose(choice.choice)}
              >
                {t(choice.labelKey)}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {room.inRoom ? (
          <Button variant="ghost" className="text-base" onClick={leaveRoom}>
            {t('c4.lock.leaveRoom')}
          </Button>
        ) : (
          <Button variant="ghost" className="text-base" onClick={joinRoom}>
            {t('c4.lock.joinRoom')}
          </Button>
        )}
        {roomModel.roomEndNoticeKey !== null && (
          <p className="text-base text-secondary">{t(roomModel.roomEndNoticeKey)}</p>
        )}
        {roomModel.guestSessionContinues && (
          <p className="text-base text-tertiary">{t('c4.lock.guestContinues')}</p>
        )}
      </div>

      <p className="sr-only" aria-live={layout.announcements.politeness}>
        {announcement === null ? '' : t(announce(announcement).key)}
      </p>

      <p className="text-base text-tertiary">
        {t('c4.lock.floors', {
          px: formatAppNumber(layout.focusRing.minPx),
          contrast: formatAppNumber(layout.focusRing.minContrast),
          body: formatAppNumber(layout.bodyMinPx),
        })}
      </p>
    </section>
  )
}
