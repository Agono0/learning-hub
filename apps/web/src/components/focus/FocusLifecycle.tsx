'use client'

/**
 * Focus session lifecycle (AMB-2700, 2701, 2500, 1600, 1601, 2706):
 * the start summary, countdown, breaks, wrap-up and discard, layered
 * around the legacy /api/focus session (which keeps its XP flow
 * untouched).
 *
 * The page owns the legacy timer; this component owns the core
 * FocusSession machine through the adapter-based controller
 * (@/lib/focus-session-controller). The two stay in sync by watching
 * the legacy running flag: the machine starts when the user presses
 * the summary's start button (which also fires the legacy start), and
 * finishes when the legacy session ends. A break extends the legacy
 * countdown by the break length, so a break really pauses the clock.
 *
 * Persistence: the 5f session record is POSTed to /api/sessions when
 * the draft keeps records; the wrap-up note goes to /api/notes and is
 * linked back to the record (AMB-1601).
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Coffee, Trash2 } from 'lucide-react'
import {
  createTranslator,
  dayKey,
  defaultSessionDraft,
  type SessionDraft,
  type SessionOutcome,
  type WrapUpSummary,
} from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import {
  createFocusSessionController,
  type FocusSessionController,
} from '@/lib/focus-session-controller'
import { SessionStartSummary } from './SessionStartSummary'
import { CountdownOverlay } from './CountdownOverlay'
import { BreakPanel, WrapUpPanel } from './SessionOverlays'

/** Lifecycle phases the page needs to know about (to hide its legacy start panel). */
export type LifecyclePhase = 'draft' | 'countdown' | 'running' | 'break' | 'ended'

interface Props {
  /** Current legacy timer length/task inputs; mirrored into the draft. */
  minutes: number
  task: string
  locale: string
  /** Legacy /api/focus session running flag. */
  legacyRunning: boolean
  /** Fires the legacy session start (POST /api/focus, XP flow). */
  onRequestLegacyStart(): void
  /** Ends the legacy session early without completion (discard path). */
  onRequestLegacyEnd(): void
  /** Adds ms to the legacy countdown so a break pauses it. */
  onExtendLegacyTimer(ms: number): void
  onPhaseChange?(phase: LifecyclePhase): void
}

/** Persists the finished record through the 5f API (AMB-900). */
async function postRecord(outcome: SessionOutcome) {
  const record = outcome.record
  if (!record) return null
  const res = await apiSend<{ session?: { id: string } } | undefined>('/api/sessions', 'POST', {
    segments: outcome.segments,
    plannedMinutes: record.plannedMinutes,
    breaks: outcome.breaks,
    localDate: record.localDate,
    taskLabel: record.taskLabel,
  })
  return res?.session?.id ?? null
}

export function FocusLifecycle({
  minutes,
  task,
  locale,
  legacyRunning,
  onRequestLegacyStart,
  onRequestLegacyEnd,
  onExtendLegacyTimer,
  onPhaseChange,
}: Props) {
  const { t } = createTranslator(locale)
  const controllerRef = useRef<FocusSessionController | null>(null)
  const [draft, setDraft] = useState<SessionDraft>(() => defaultSessionDraft())
  const draftRef = useRef(draft)
  draftRef.current = draft
  const [phase, setPhase] = useState<LifecyclePhase>('draft')
  const [countdownLeft, setCountdownLeft] = useState(0)
  const [breakLeft, setBreakLeft] = useState<number | null>(null)
  const [breakLengthReached, setBreakLengthReached] = useState(false)
  const [wrapUp, setWrapUp] = useState<WrapUpSummary | null>(null)
  const [recordId, setRecordId] = useState<string | null>(null)
  /** Standalone rest after the wrap-up (no session is running). */
  const [resting, setResting] = useState(false)
  const [starting, setStarting] = useState(false)
  const breakStartedAtRef = useRef(0)

  // Keep the page informed so it can hide its legacy start panel.
  useEffect(() => onPhaseChange?.(phase), [phase, onPhaseChange])

  // The legacy length/task inputs mirror into the draft while idle.
  useEffect(() => {
    if (phase !== 'draft') return
    setDraft((d) => ({
      ...d,
      plannedMinutes: minutes,
      taskLabel: task.trim() === '' ? undefined : task.trim(),
    }))
  }, [minutes, task, phase])

  const finish = useCallback(async () => {
    const controller = controllerRef.current
    if (!controller) return
    try {
      const result = await controller.finish()
      setWrapUp(result.wrapUp)
      setRecordId(result.recordId)
    } finally {
      setPhase('ended')
    }
  }, [])

  // The legacy session ending finishes the machine (records + wrap-up).
  const prevRunning = useRef(legacyRunning)
  useEffect(() => {
    const was = prevRunning.current
    prevRunning.current = legacyRunning
    if (!was || legacyRunning) return
    const controller = controllerRef.current
    if (!controller) return
    if (phase === 'countdown') {
      // The legacy start failed or was cancelled: no session exists.
      controller.machine.cancelCountdown()
      controllerRef.current = null
      setPhase('draft')
      return
    }
    if (phase === 'running' || phase === 'break') void finish()
  }, [legacyRunning, phase, finish])

  // Time-driven transitions (countdown end, auto breaks, break length).
  useEffect(() => {
    if (phase !== 'countdown' && phase !== 'running' && phase !== 'break') return
    const id = setInterval(() => {
      const controller = controllerRef.current
      if (!controller) return
      const events = controller.tick()
      for (const event of events) {
        if (event === 'break-started') breakStartedAtRef.current = Date.now()
      }
      setPhase(controller.machine.phase)
      setCountdownLeft(controller.machine.countdownRemainingSeconds)
      setBreakLengthReached(controller.machine.breakLengthReached)
      const lengthMin = draftRef.current.breakLengthMin
      if (controller.machine.phase === 'break' && lengthMin !== null) {
        const elapsed = (Date.now() - breakStartedAtRef.current) / 1000
        setBreakLeft(Math.max(0, Math.ceil(lengthMin * 60 - elapsed)))
      } else {
        setBreakLeft(null)
      }
    }, 1000)
    return () => clearInterval(id)
  }, [phase])

  const begin = useCallback(() => {
    setStarting(true)
    const today = dayKey(new Date(), new Date().getTimezoneOffset())
    const start = (todayBefore: number) => {
      setStarting(false)
      const controller = createFocusSessionController(draftRef.current, todayBefore, {
        saveRecord: (outcome) => postRecord(outcome),
        saveNote: async (text) => {
          const res = await apiSend<{ note: { id: number | string } }>('/api/notes', 'POST', {
            title: text.slice(0, 80),
            content: text,
            status: 'inbox',
          })
          return String(res.note.id)
        },
        linkNote: async (recId, noteId) => {
          await apiSend(`/api/sessions/${recId}`, 'PATCH', { noteId })
        },
        now: () => Date.now(),
        localDateKey: () => dayKey(new Date(), new Date().getTimezoneOffset()),
        newId: () => crypto.randomUUID(),
      })
      controllerRef.current = controller
      controller.machine.start()
      setCountdownLeft(controller.machine.countdownRemainingSeconds)
      setPhase(controller.machine.phase)
      onRequestLegacyStart()
    }
    // Today's focused total feeds the wrap-up; records are optional, so
    // a failed read never blocks a session from starting.
    apiGet<{ sessions?: { focusedSeconds: number; deletedAt?: string | null }[] }>(
      `/api/sessions?from=${today}&to=${today}`,
    )
      .then((res) =>
        start(
          (res.sessions ?? [])
            .filter((s) => !s.deletedAt)
            .reduce((sum, s) => sum + s.focusedSeconds, 0),
        ),
      )
      .catch(() => start(0))
  }, [onRequestLegacyStart])

  // start() always clears `starting` via the path above.

  const resumeBreak = useCallback(() => {
    const controller = controllerRef.current
    if (!controller) return
    onExtendLegacyTimer(Date.now() - breakStartedAtRef.current)
    controller.machine.resumeFromBreak()
    setPhase('running')
  }, [onExtendLegacyTimer])

  const startManualBreak = useCallback(() => {
    const controller = controllerRef.current
    if (!controller) return
    breakStartedAtRef.current = Date.now()
    controller.machine.startBreak()
    setPhase('break')
  }, [])

  const discard = useCallback(() => {
    const controller = controllerRef.current
    if (!controller) return
    // AMB-2706 rule 1: one action; the confirm only appears once the
    // session has 2+ focused minutes.
    if (
      controller.machine.focusedSeconds() >= 120 &&
      !window.confirm(t('focus.session.discardConfirm'))
    ) {
      return
    }
    controller.machine.discard()
    controllerRef.current = null
    setPhase('draft')
    onRequestLegacyEnd()
  }, [onRequestLegacyEnd, t])

  /** Back to the draft summary after the wrap-up or a rest. */
  const settle = useCallback(() => {
    controllerRef.current = null
    setWrapUp(null)
    setRecordId(null)
    setResting(false)
    setPhase('draft')
  }, [])

  if (phase === 'countdown') {
    return (
      <CountdownOverlay
        remainingSeconds={countdownLeft}
        locale={locale}
        onSkip={() => {
          controllerRef.current?.machine.skipCountdown()
          setPhase('running')
        }}
      />
    )
  }

  if (phase === 'break') {
    return (
      <BreakPanel
        breakSecondsLeft={breakLeft}
        lengthReached={breakLengthReached}
        onResume={resumeBreak}
        locale={locale}
      />
    )
  }

  if (resting) {
    return (
      <BreakPanel breakSecondsLeft={null} lengthReached={false} onResume={settle} locale={locale} />
    )
  }

  if (phase === 'ended' && wrapUp) {
    return (
      <WrapUpPanel
        wrapUp={wrapUp}
        locale={locale}
        onSaveNote={(text) => {
          void controllerRef.current?.saveWrapUpNote(recordId, text)
        }}
        onStartBreak={() => {
          setWrapUp(null)
          setResting(true)
        }}
        onStartAnother={settle}
        onClose={settle}
      />
    )
  }

  if (phase === 'running') {
    // The legacy running panel owns the clock; this bar adds the
    // lifecycle actions (break, discard) next to it.
    return (
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={startManualBreak}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700"
        >
          <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
          {t('focus.break.take')}
        </button>
        <button
          type="button"
          onClick={discard}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-xs text-red-600 dark:border-red-900 dark:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t('focus.session.discard')}
        </button>
      </div>
    )
  }

  return (
    <SessionStartSummary
      draft={draft}
      onChange={setDraft}
      onStart={begin}
      starting={starting}
      locale={locale}
    />
  )
}
