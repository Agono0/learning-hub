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

import { useConfirm } from '@/components/ui/use-confirm'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Coffee, Trash2 } from 'lucide-react'
import { elapsed as backgroundTabElapsed } from '@learning-hub/core/shells/background-tab'
import {
  FocusSession,
  defaultSessionDraft,
  type SessionDraft,
  type SessionOutcome,
  type WrapUpSummary,
} from '@learning-hub/core/focus/session'
import {
  InterruptionTracker,
  STATE_WRITE_INTERVAL_SECONDS,
  isBreakStale,
  shouldAutoResume,
} from '@learning-hub/core/focus/interruption'
import {
  CUE_VISUAL_KEYS,
  DEFAULT_CUE_SETTINGS,
  NO_ALLOWANCE,
  decideCue,
  grantAllowance,
  milestoneDue,
  speakerSilenced,
  type AppCueId,
  type CueSettings,
} from '@learning-hub/core/focus/app-sounds'
import { dayKey } from '@learning-hub/core/streaks'
import { decideRestore } from '@learning-hub/core/focus/interruption'
import { minuteOfDay } from '@/lib/notice-policy'
import {
  noticeOnReturn,
  breakEndShown,
  cueAllowed,
  dndOn,
  dueNow,
  recordsSessionEnd,
} from '@/lib/focus-notice-decisions'
import { useMinuteOfDay, useNoticeSettings, useQuietWindow } from '@/lib/use-notice-policy'
import { apiGet, apiSend } from '@/lib/transport'
import { readDeviceStorage, removeDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import {
  createFocusSessionController,
  type FinishExtra,
  type FocusSessionController,
} from '@/lib/focus-session-controller'
import { useStoredSetting } from '@/lib/settings-store'
import {
  continueOffer,
  remainingMinutes,
  repeatNoteDue,
  repeatedInterruptionNote,
} from '@learning-hub/core/focus/end/interrupted-end'
import { restoredSession, untrackedNote } from '@learning-hub/core/focus/resume/restore-notes'
import { MOVE_NOTICE_KEY, recordMove, resumeFromMove } from '@learning-hub/core/focus/resume/device-move'
import { isAppSpeaking, isInBackground, playAppCue, readDeviceSound } from '@/lib/session-cues'
import { isNoteShortcut } from '@/lib/session-notes-client'
import { type BreakState, startBreak } from '@learning-hub/core/focus/breaks/break-state'
import { nextPrompt, promptAt } from '@learning-hub/core/focus/breaks/movement'
import { discardPlan } from '@learning-hub/core/focus/start/discard'
import { BLOCK_IN_PROGRESS } from '@learning-hub/core/focus/plan-handoff/block-mapper'
import { secondSessionOnBlock } from '@learning-hub/core/focus/plan-handoff/plan-start'
import {
  blockWriteBackSender,
  retryPending,
  sendWriteBack,
} from '@learning-hub/core/focus/plan-handoff/write-back'
import { shouldWarn, type PlannerBlock } from '@learning-hub/core/focus/start/planner-handoff'
import {
  decideStart,
  recordEntry,
  startOptions,
  type StartProblem,
} from '@learning-hub/core/focus/start/degraded-start'
import { probeStartEnvironment } from '@/lib/focus-start-problems'
import { ReflectionPrompt, SessionNotePanel, SessionNotesList } from './SessionNotes'
import { SessionHistory } from './SessionHistory'
import {
  appendDiagnostic,
  clearSessionState,
  loadSessionState,
  saveSessionState,
  scheduledEndMs,
  type PersistedSession,
} from '@/lib/focus-session-store'
import { SessionStartSummary } from './SessionStartSummary'
import { CountdownOverlay } from './CountdownOverlay'
import { BreakPanel, WrapUpPanel } from './SessionOverlays'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

/** The move this person's other device published, as this tab reads it (F22). */
interface MoveFrame {
  id: string
  elapsedSeconds: number
  subject: string | null
  breakIntervalMin: number
  breakLengthMin: number | null
  /** The session's own length; null only on a move published before the field existed. */
  plannedMinutes: number | null
  publishedAtMs: number
}

/** An open-ended break: the state the panel renders when no fixed length was set. */
const OPEN_BREAK = startBreak({ sessionSeconds: 0, lengthMinutes: null, keepSound: true })

/** Lifecycle phases the page needs to know about (to hide its legacy start panel). */
export type LifecyclePhase = 'draft' | 'countdown' | 'running' | 'break' | 'ended'

/** One key for the notes written in the session this screen is showing (AMB-2605 rule 6). */
const SESSION_NOTES_KEY = 'current'

/** AMB-2704 rule 2: each problem the device reports has its own line in the catalog. */
const START_PROBLEM_KEYS: Record<StartProblem, string> = {
  'audio-blocked': 'focStart.start.audioBlocked',
  'audio-failed': 'focStart.start.audioFailed',
  offline: 'focStart.start.offline',
  'planner-loading': 'focStart.start.plannerLoading',
  'scene-failed': 'focStart.start.sceneFailed',
}

/**
 * F1: the page has one start control, the block card above this panel, so the card presses this
 * handle instead of a second start button existing in the summary. `starting` rides along because
 * the card's button is the only place the pending state is shown.
 */
export interface FocusLifecycleStartHandle {
  begin(): void
  starting: boolean
}

interface Props {
  /** The page's start control reaches this lifecycle through here (F1). */
  startHandle?: { current: FocusLifecycleStartHandle | null }
  /** The pending flag the page's start button shows, so one control can say it is starting. */
  onStartingChange?(starting: boolean): void
  /** The page's own task state follows the summary's task field (#2256). */
  onTask?(task: string): void
  /** Set when the page's block card already holds the task field, so the summary does not repeat it. */
  hideTaskField?: boolean
  /** Current legacy timer length/task inputs; mirrored into the draft. */
  minutes: number
  task: string
  /** Habit the session was opened from, recorded on the session (AMB-401 rule 5). */
  habitId?: number
  locale: string
  /** Legacy /api/focus session running flag. */
  legacyRunning: boolean
  /**
   * The global timer's own phase. A block that reaches its deadline auto-breaks in the engine and
   * `legacyRunning` stays true through that break, so the lifecycle has to know about it: it used to
   * count the auto-break as focus, and a 25-minute block was recorded as 30.
   */
  enginePhase?: string
  /**
   * Fires the legacy session start (POST /api/focus, XP flow) with the draft the person just
   * read, so the record's length and the timer's length are one number (F2).
   */
  onRequestLegacyStart(draft: SessionDraft): void
  /** Ends the legacy session early without completion (discard path). */
  onRequestLegacyEnd(): void
  /** Adds ms to the legacy countdown so a break pauses it. */
  onExtendLegacyTimer(ms: number): void
  /**
   * F22: this device claimed a session that was running on another one, and continues it. The page
   * starts its own clock at the moved position with no server row, because this session's record is
   * written once - here, when it ends - and a row at the claim would be a second record of one
   * session.
   */
  onResumeMoved?(input: { minutes: number; task: string | null; startedAtMs: number }): void
  onPhaseChange?(phase: LifecyclePhase): void
  /** The draft as it changes, so the page's finish line follows the summary's length. */
  onDraftChange?(draft: SessionDraft): void
  /** The plan block the session was opened from (F14); the record carries its id. */
  block?: PlannerBlock | null
  /** The course the session is about, from a `?course=` link (F6); recorded as the course. */
  subject?: { id: string; label: string } | null
  /** The plan query is still pending: a plain start is available, a start from a block waits. */
  planLoading?: boolean
  /** The plan changed while this session ran; the wrap-up says so once (AMB-1802 rule 6, F17). */
  planChanged?: boolean
  /** A study-room membership: a discard leaves the room and says only that (AMB-2706 rule 4). */
  inRoom?: boolean
  /** The room that membership names; the finished record carries it as `room_id`. */
  roomId?: string
  /** A focus lock block is running (AMB-1302). */
  lockRunning?: boolean
  /** That block is strict, so it refuses the discard (AMB-2706 rule 6). */
  lockStrict?: boolean
  /** Leaves the room through the page's own membership writer. */
  onLeaveRoom?(): void
}

/** Persists the finished record through the 5f API (AMB-900). */
async function postRecord(
  outcome: SessionOutcome,
  extra?: FinishExtra,
  link?: { blockId?: string; courseId?: string; roomId?: string },
) {
  const record = outcome.record
  if (!record) return null
  const res = await apiSend<{ session?: { id: string } } | undefined>('/api/sessions', 'POST', {
    segments: outcome.segments,
    plannedMinutes: record.plannedMinutes,
    breaks: outcome.breaks,
    breakSeconds: outcome.breakSeconds,
    localDate: record.localDate,
    taskLabel: record.taskLabel,
    habitId: record.habitId,
    blockId: link?.blockId,
    courseId: link?.courseId,
    roomId: link?.roomId,
    sceneName: record.sceneName,
    // Interruption facts and the session's notes ride along (slice 5k).
    interruptions: record.interruptions,
    restored: record.restored,
    interruptionsUntracked: extra?.interruptionsUntracked ? true : undefined,
    sessionNoteIds: extra?.sessionNoteIds,
  })
  return res?.session?.id ?? null
}

/** A wrap-up line as a catalog key and its params, so the words come from the catalogs. */
interface EndNote {
  key: string
  params?: Record<string, number>
}

/** Whether the scene the session named is gone. A failed read says nothing, so it is not "gone". */
async function sceneIsGone(sceneName: string | undefined): Promise<boolean> {
  if (!sceneName) return false
  try {
    const res = await apiGet<{ scenes?: { name: string }[] }>('/api/scenes')
    return !(res.scenes ?? []).some((scene) => scene.name === sceneName)
  } catch {
    return false
  }
}

/** Interruptions recorded on one local day, this session's included. Null when it cannot be read. */
async function interruptionsOnDay(localDate: string): Promise<number | null> {
  try {
    const res = await apiGet<{
      sessions?: { interruptions?: { count: number }; deletedAt?: string | null }[]
    }>(`/api/sessions?from=${localDate}&to=${localDate}&limit=500`)
    return (res.sessions ?? [])
      .filter((s) => !s.deletedAt)
      .reduce((sum, s) => sum + (s.interruptions?.count ?? 0), 0)
  } catch {
    return null
  }
}

/**
 * What the wrap-up says beyond its numbers (AMB-1605 rule 6, AMB-2900 rules 5 and 7, AMB-2906
 * rule 7): the restored line and the scene fallback, the untracked line, and the day's count once.
 * Each is a key, and each appears at most once.
 */
async function endNotesFor(facts: {
  restored: boolean
  draft: SessionDraft
  interruptionCount: number
  recordSaved: boolean
}): Promise<EndNote[]> {
  const notes: EndNote[] = []
  if (facts.restored) {
    const sceneExists = !(await sceneIsGone(facts.draft.sceneName))
    for (const key of restoredSession({ sceneExists }).notes) notes.push({ key })
  }
  const untracked = untrackedNote(facts.draft.autoPause !== false)
  if (untracked) notes.push({ key: untracked.key })
  if (facts.interruptionCount > 0 && facts.recordSaved) {
    const today = await interruptionsOnDay(dayKey(new Date(), new Date().getTimezoneOffset()))
    if (today !== null && repeatNoteDue(today, facts.interruptionCount)) {
      const note = repeatedInterruptionNote(today)
      if (note) notes.push({ key: note.key, params: note.params })
    }
  }
  return notes
}

export function FocusLifecycle({
  startHandle,
  onStartingChange,
  minutes,
  task,
  onTask,
  hideTaskField,
  habitId,
  locale,
  legacyRunning,
  enginePhase,
  onRequestLegacyStart,
  onRequestLegacyEnd,
  onExtendLegacyTimer,
  onResumeMoved,
  onPhaseChange,
  onDraftChange,
  planLoading,
  planChanged = false,
  block,
  subject,
  inRoom,
  roomId,
  lockRunning,
  lockStrict,
  onLeaveRoom,
}: Props) {
  const { t } = useAppTranslator(locale)
  const { ask, confirmDialog } = useConfirm()
  // The room the session ran in. Leaving the room mid-session keeps the session (rule 7), so the
  // id sticks until the record is posted.
  const roomIdRef = useRef<string | undefined>(undefined)
  if (roomId) roomIdRef.current = roomId
  const controllerRef = useRef<FocusSessionController | null>(null)
  const [draft, setDraft] = useState<SessionDraft>(() => defaultSessionDraft())
  const draftRef = useRef(draft)
  draftRef.current = draft
  const [phase, setPhase] = useState<LifecyclePhase>('draft')
  const [countdownLeft, setCountdownLeft] = useState(0)
  // The break's own state (break-state.ts). The panel renders this, so the countdown, the
  // "length reached" moment and the break scene all come from the rule rather than from a
  // second calculation in the panel.
  const [breakState, setBreakState] = useState<BreakState | null>(null)
  const breakBaseRef = useRef<BreakState | null>(null)
  const [breakLengthReached, setBreakLengthReached] = useState(false)
  // AMB-2502 rule 3: which prompt a break shows, and the one before it, so it never repeats.
  const [movementIndex, setMovementIndex] = useState(0)
  const movementPrevRef = useRef<number | null>(null)
  // AMB-1605 rule 2: a session the restore window closed ended interrupted, not completed.
  const [interruptedEnd, setInterruptedEnd] = useState(false)
  const [endNotes, setEndNotes] = useState<EndNote[]>([])
  const [wrapUp, setWrapUp] = useState<WrapUpSummary | null>(null)
  const [recordId, setRecordId] = useState<string | null>(null)
  /** Standalone rest after the wrap-up (no session is running). */
  const [resting, setResting] = useState(false)
  const [starting, setStarting] = useState(false)
  // AMB-2704: what the device could not do at the moment of the press. It is said on the running
  // screen and never turned into a failed start.
  // The block and the subject the session is started with, read by the record's save at the end.
  const blockRef = useRef(block ?? null)
  blockRef.current = block ?? null
  const subjectRef = useRef(subject ?? null)
  subjectRef.current = subject ?? null
  // The outside-window warning is shown once per block, however many starts follow (AMB-2702 rule 5).
  const warnedBlockRef = useRef<string | null>(null)
  const [windowNote, setWindowNote] = useState(false)
  const [startNotice, setStartNotice] = useState<{
    problems: StartProblem[]
    retry: boolean
  } | null>(null)
  // AMB-2706 rules 4 and 6: a refused discard states why; a discard that leaves a room says so.
  const [discardNotice, setDiscardNotice] = useState<'refused' | 'room-left' | null>(null)
  const breakStartedAtRef = useRef(0)
  // Interruptions (AMB-2901/2903/2905): durations only, never a type.
  const trackerRef = useRef(new InterruptionTracker(() => Date.now()))
  const interruptKindRef = useRef('hidden')
  const restoredRef = useRef(false)
  const [resumePrompt, setResumePrompt] = useState<{ awaySeconds: number } | null>(null)
  const [staleBreakNote, setStaleBreakNote] = useState(false)
  const [restoreOffer, setRestoreOffer] = useState<PersistedSession | null>(null)
  const restoreCheckedRef = useRef(false)
  // F22: the move the other device is holding, whether a request is in flight, and the one line this
  // tab says about it.
  const [moveOffer, setMoveOffer] = useState<MoveFrame | null>(null)
  const [moveBusy, setMoveBusy] = useState(false)
  const [moveLine, setMoveLine] = useState<string | null>(null)
  const [moveBreakNote, setMoveBreakNote] = useState(false)
  // Session notes (slice 5k): ids written this session, the open panel,
  // the start time for per-note offsets, and the end reflection.
  const noteIdsRef = useRef<string[]>([])
  const sessionStartRef = useRef(Date.now())
  const [notePanelOpen, setNotePanelOpen] = useState(false)
  const [reflectionOpen, setReflectionOpen] = useState(false)
  const reflectionShownRef = useRef(false)

  // ── The app's own sounds (AMB-4500 to 4504) ──
  // Three cues only: start, end, milestone. Core decides whether one plays
  // (switch, screen, background, speech, silent mode); this code asks and
  // obeys. Every cue also shows a line on screen, played or not.
  const cueStart = useStoredSetting<boolean>('focus.cue.start')
  // Shared space mode (AMB-2200) also counts as a shared device for notices.
  const sharedDeviceOn = useStoredSetting<boolean>('focus.shared.enabled') === true
  const cueEnd = useStoredSetting<boolean>('focus.cue.end')
  const cueMilestone = useStoredSetting<boolean>('focus.cue.milestone')
  const cueMilestoneMin = useStoredSetting<number>('focus.cue.milestone-minutes')
  const cueVolume = useStoredSetting<number>('focus.cue.volume')
  const cueSettings: CueSettings = {
    start: cueStart ?? DEFAULT_CUE_SETTINGS.start,
    end: cueEnd ?? DEFAULT_CUE_SETTINGS.end,
    milestone: cueMilestone ?? DEFAULT_CUE_SETTINGS.milestone,
    milestoneEveryMin: cueMilestoneMin ?? DEFAULT_CUE_SETTINGS.milestoneEveryMin,
    volume: cueVolume ?? DEFAULT_CUE_SETTINGS.volume,
  }
  const cueSettingsRef = useRef(cueSettings)
  cueSettingsRef.current = cueSettings
  // Allowance to sound on a silent device: this session only, never saved.
  const [allowance, setAllowance] = useState(NO_ALLOWANCE)
  const allowanceRef = useRef(allowance)
  allowanceRef.current = allowance
  const [cueLine, setCueLine] = useState<string | null>(null)
  const [silentNote, setSilentNote] = useState(false)
  const prevPhaseRef = useRef<LifecyclePhase>('draft')
  // Quiet hours (AMB-3205) and the per-kind switches (AMB-3201) come from the
  // settings registry. They are held in refs because fireCue is a stable
  // callback that the timer effects call.
  const noticeSettings = useNoticeSettings()
  const quietWindow = useQuietWindow()
  const minuteNow = useMinuteOfDay()
  const quietWindowRef = useRef(quietWindow)
  quietWindowRef.current = quietWindow
  const noticeSettingsRef = useRef(noticeSettings)
  noticeSettingsRef.current = noticeSettings

  const fireCue = useCallback((cue: AppCueId, sessionEnded = false) => {
    // Do not disturb quiets the app's own chimes and banners for this session
    // (AMB-3200 rule 2), and quiet hours stop the app speaking (AMB-3205 rule 5).
    // A cue is about the moment it marks, so inside the window it is dropped
    // rather than held: a start chime replayed at 07:00 would be noise.
    if (
      !cueAllowed({
        dnd: dndOn(draftRef.current.dnd),
        window: quietWindowRef.current,
        minute: minuteOfDay(new Date()),
      })
    ) {
      return
    }
    const device = readDeviceSound()
    const decision = decideCue({
      cue,
      settings: cueSettingsRef.current,
      device,
      allowance: allowanceRef.current,
      onSessionScreen: true,
      inBackground: isInBackground(),
      speaking: isAppSpeaking(),
      sessionEnded,
    })
    if (decision.play) void playAppCue(cue, cueSettingsRef.current.volume)
    if (decision.reason === 'silent') setSilentNote(true)
    // The visual counterpart. The end is already on screen as the wrap-up.
    if (cue !== 'end') setCueLine(CUE_VISUAL_KEYS[cue])
  }, [])

  // Start cue when the countdown hands over to the running session, end cue
  // when it ends. A break or a restore is neither a start nor an end.
  useEffect(() => {
    const prev = prevPhaseRef.current
    prevPhaseRef.current = phase
    if (prev === 'countdown' && phase === 'running') fireCue('start')
    if (phase === 'ended' && prev !== 'ended') fireCue('end', true)
    if (phase === 'draft' || phase === 'ended') {
      // The allowance ends with the session (AMB-4501 rule 3 and 4).
      setAllowance(NO_ALLOWANCE)
      setSilentNote(false)
    }
  }, [phase, fireCue])

  // ── A session that ended while the user was away (AMB-3202) ──
  // The end is noted only when the page was hidden at that moment, so the
  // user did not end it and did not see it. No push is sent: it is one in app
  // line on return, shown once and then gone. Do not disturb and the switch
  // in settings both silence it. Discards never reach 'ended'.
  // The switch and quiet hours both gate it: inside the window the note is kept
  // and shown once when the window ends, if it is still relevant (AMB-3205 rule 2).
  const noticeSessionEnd = noticeSettingsRef.current['session-end']
  const wrapUpRef = useRef(wrapUp)
  wrapUpRef.current = wrapUp
  const [awayNotice, setAwayNotice] = useState<{ minutes: number | null } | null>(null)
  const AWAY_KEY = 'focus.notice.session-end.v1'
  useEffect(() => {
    if (phase !== 'ended') return
    // AMB-3201 rule 4: one session end notice, and only when the view was hidden.
    if (
      !recordsSessionEnd({
        viewVisible: document.visibilityState === 'visible',
        alreadySent: false,
      })
    )
      return
    if (dndOn(draftRef.current.dnd) || noticeSessionEnd === false) return
    const seconds = wrapUpRef.current?.focusedSeconds ?? 0
    writeDeviceStorage(AWAY_KEY, JSON.stringify({ minutes: seconds / 60 }))
  }, [phase, noticeSessionEnd])
  useEffect(() => {
    const show = () => {
      if (document.visibilityState !== 'visible') return
      const raw = readDeviceStorage(AWAY_KEY)
      if (!raw) return
      const timing = dueNow({
        kind: 'session-end',
        window: quietWindowRef.current,
        minute: minuteOfDay(new Date()),
        stillRelevant: noticeSettingsRef.current['session-end'],
      })
      // Held: keep the note and let the next tick (or the window ending) show it.
      if (timing === 'held') return
      // Read once and remove at once: it is never shown a second time.
      removeDeviceStorage(AWAY_KEY)
      if (timing === 'dropped') return
      try {
        const saved = JSON.parse(raw) as { minutes?: number }
        setAwayNotice(
          noticeOnReturn({
            viewVisibleAtEnd: false,
            endedByUser: false,
            discarded: false,
            alreadyShown: false,
            sharedDevice: sharedDeviceOn,
            focusedMinutes: typeof saved.minutes === 'number' ? saved.minutes : 0,
          }),
        )
      } catch {
        /* a damaged note is dropped */
      }
    }
    show()
    document.addEventListener('visibilitychange', show)
    return () => document.removeEventListener('visibilitychange', show)
    // minuteNow re-runs this so a note held through quiet hours appears when
    // the window ends, without a reload.
  }, [minuteNow])

  // Milestone cue: focused time crossing a multiple of the spacing.
  useEffect(() => {
    if (phase !== 'running') return
    let prev = controllerRef.current?.machine.focusedSeconds() ?? 0
    const id = setInterval(() => {
      const machine = controllerRef.current?.machine
      if (!machine) return
      const now = machine.focusedSeconds()
      const s = cueSettingsRef.current
      if (s.milestone && milestoneDue(prev, now, s.milestoneEveryMin)) fireCue('milestone')
      prev = now
    }, 1000)
    return () => clearInterval(id)
  }, [phase, fireCue])

  // The one-line visual counterpart fades after a few seconds.
  useEffect(() => {
    if (!cueLine) return
    const id = setTimeout(() => setCueLine(null), 4000)
    return () => clearTimeout(id)
  }, [cueLine])

  // Keep the page informed so it can hide its legacy start panel.
  useEffect(() => onPhaseChange?.(phase), [phase, onPhaseChange])

  // The page's length and task inputs prefill the draft while idle (AMB-2700 rule 5), one way
  // only: the draft is the one the session starts with, and the page never writes back over an
  // edit made in the summary. Only a value that actually changed in the page is applied, so typing
  // a task does not undo a length typed in the summary (F2).
  const mirroredRef = useRef({ minutes, task, habitId })
  useEffect(() => {
    if (phase !== 'draft') return
    const seen = mirroredRef.current
    if (seen.minutes === minutes && seen.task === task && seen.habitId === habitId) return
    mirroredRef.current = { minutes, task, habitId }
    setDraft((d) => ({
      ...d,
      plannedMinutes: seen.minutes === minutes ? d.plannedMinutes : minutes,
      taskLabel: seen.task === task ? d.taskLabel : task.trim() === '' ? undefined : task.trim(),
      habitId,
    }))
  }, [minutes, task, habitId, phase])

  // The page's finish line follows the draft's length, which the summary can change on its own.
  const onDraftChangeRef = useRef(onDraftChange)
  onDraftChangeRef.current = onDraftChange
  useEffect(() => {
    onDraftChangeRef.current?.(draft)
  }, [draft])

  /** What only the UI knows, added to the record at the end. */
  const finishExtra = useCallback(
    (draftOf: SessionDraft = draftRef.current): FinishExtra => ({
      interruptions: trackerRef.current.summary(),
      restored: restoredRef.current,
      interruptionsUntracked: draftOf.autoPause === false ? true : undefined,
      sessionNoteIds: noteIdsRef.current,
    }),
    [],
  )

  /** Offers the reflection once per session (AMB-2601 rule 3). */
  const offerReflection = useCallback(() => {
    if (reflectionShownRef.current) return
    reflectionShownRef.current = true
    setReflectionOpen(true)
  }, [])

  const writtenBackRef = useRef(new Set<string>())
  const finish = useCallback(async () => {
    const controller = controllerRef.current
    if (!controller) return
    try {
      const extra = finishExtra()
      const result = await controller.finish(undefined, extra)
      const count = extra.interruptions?.count ?? 0
      // AMB-1605 rule 2: a session the user was interrupted out of says so, and offers its minutes.
      setInterruptedEnd(count > 0)
      setEndNotes(
        await endNotesFor({
          restored: restoredRef.current,
          draft: draftRef.current,
          interruptionCount: count,
          recordSaved: result.recordId !== null,
        }),
      )
      setWrapUp(result.wrapUp)
      setRecordId(result.recordId)
      // F15: the record writes itself back to its block once; a failed write is queued for the next open.
      const planned = blockRef.current
      if (
        planned !== null &&
        result.recordId !== null &&
        !writtenBackRef.current.has(result.recordId)
      ) {
        writtenBackRef.current.add(result.recordId)
        void sendWriteBack(
          window.localStorage,
          { blockId: String(planned.id), recordId: result.recordId },
          blockWriteBackSender(apiSend),
        )
      }
      offerReflection()
    } finally {
      setPhase('ended')
    }
  }, [finishExtra, offerReflection])

  // F15 rule 7: a write back that failed is retried when /focus opens.
  useEffect(() => {
    void retryPending(window.localStorage, blockWriteBackSender(apiSend))
  }, [])

  // A block that reaches its deadline auto-breaks in the engine, and the break is not focus: the
  // focus segment closes here at the moment the engine leaves `focusing`, so the record's minutes are
  // the block's own minutes. The break stays the engine's - the bar keeps its break and discard - so
  // there is nothing to resume here, only time to stop counting.
  useEffect(() => {
    if (enginePhase !== 'breaking') return
    const controller = controllerRef.current
    if (!controller || controller.machine.phase !== 'running') return
    controller.machine.startBreak()
  }, [enginePhase])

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

  /** A break begins: its state is built by the rule, so the panel has one source. */
  const beginBreakState = useCallback((sessionSeconds: number) => {
    breakStartedAtRef.current = Date.now()
    const state = startBreak({
      sessionSeconds,
      lengthMinutes: draftRef.current.breakLengthMin,
      keepSound: true,
    })
    breakBaseRef.current = state
    setBreakState(state)
    // AMB-2502 rule 3: rotate from the fixed list, never the same prompt twice in a row.
    setMovementIndex((current) => {
      const next = nextPrompt({ index: current, previousIndex: movementPrevRef.current })
      movementPrevRef.current = next
      return next
    })
  }, [])

  // Time-driven transitions (countdown end, auto breaks, break length).
  useEffect(() => {
    if (phase !== 'countdown' && phase !== 'running' && phase !== 'break') return
    const id = setInterval(() => {
      const controller = controllerRef.current
      if (!controller) return
      const events = controller.tick()
      for (const event of events) {
        if (event === 'break-started') beginBreakState(controller.machine.focusedSeconds())
      }
      setPhase(controller.machine.phase)
      setCountdownLeft(controller.machine.countdownRemainingSeconds)
      setBreakLengthReached(controller.machine.breakLengthReached)
      if (controller.machine.phase === 'break') {
        const base = breakBaseRef.current
        if (base !== null) {
          // AMB-3601 rule 1: the visible break timer is recomputed from timestamps, so a
          // throttled interval in a background tab cannot shift it.
          const elapsed = backgroundTabElapsed({
            startedAtMs: breakStartedAtRef.current,
            nowMs: Date.now(),
          }).seconds
          setBreakState({
            ...base,
            breakSeconds: elapsed,
            remainingSeconds:
              base.remainingSeconds === null ? null : Math.max(0, base.remainingSeconds - elapsed),
          })
        }
      } else {
        setBreakState(null)
        breakBaseRef.current = null
      }
    }, 1000)
    return () => clearInterval(id)
  }, [phase, beginBreakState])

  const minutesLabel = useCallback(
    (seconds: number) =>
      t('focus.wrapup.minutesValue', {
        // The count, not a formatted string: the Arabic entry is an ICU plural and needs a number.
        n: Math.max(1, Math.ceil(seconds / 60)),
      }),
    // `locale` is not read here: `t` is the translator built from it, so listing both asked for a
    // rebuild the label did not need.
    [t],
  )

  const buildController = useCallback(
    (d: SessionDraft, todayBefore: number, existing?: FocusSession) =>
      createFocusSessionController(
        d,
        todayBefore,
        {
          saveRecord: (outcome, extra) => {
            const ranIn = roomIdRef.current
            roomIdRef.current = undefined
            return postRecord(outcome, extra, {
              blockId: blockRef.current?.id,
              courseId: subjectRef.current?.id,
              roomId: ranIn,
            })
          },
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
        },
        existing,
      ),
    [],
  )

  /** Rebuilds the machine from a saved snapshot with the open segment closed at the last save. */
  const rebuild = useCallback((saved: PersistedSession, clock: () => number) => {
    const snap = saved.snapshot
    const closed =
      snap.phase === 'running' && !snap.paused
        ? {
            ...snap,
            segments: [
              ...snap.segments,
              {
                startedAt: new Date(snap.runningSince).toISOString(),
                endedAt: new Date(snap.savedAtMs).toISOString(),
              },
            ],
            paused: true,
          }
        : snap
    return FocusSession.restore(saved.draft, closed, clock)
  }, [])

  // A session that ended while the app was closed is recorded at its own end, not at
  // the last save (AMB-1604 rule 1). Past the window that follows that end the record
  // is written and the person is left with the journal, with no wrap up (rules 2-3).
  const closeRestored = useCallback(
    async (saved: PersistedSession, endedAtMs: number, mode: 'wrap-up' | 'journal-only') => {
      restoredRef.current = true
      setInterruptedEnd(true)
      const machine = rebuild(saved, () => endedAtMs)
      // The clock is what ends the record: finishing closes the open segment at it, so the end
      // is the session's own end and not the last save. A save taken while paused restores the
      // paused flag, and a paused finish closes no segment at all, so this call is what clears
      // it. Its argument is the away time to add, and zero is right: a closed session adds none.
      machine.recover(0)
      const controller = buildController(saved.draft, 0, machine)
      controllerRef.current = controller
      clearSessionState(window.localStorage)
      onRequestLegacyEnd()
      try {
        const extra = finishExtra(saved.draft)
        const result = await controller.finish(undefined, extra)
        setEndNotes(
          await endNotesFor({
            restored: true,
            draft: saved.draft,
            interruptionCount: extra.interruptions?.count ?? 0,
            recordSaved: result.recordId !== null,
          }),
        )
        setWrapUp(mode === 'wrap-up' ? result.wrapUp : null)
        setRecordId(result.recordId)
        if (mode === 'wrap-up') offerReflection()
      } finally {
        setPhase('ended')
      }
    },
    [rebuild, buildController, onRequestLegacyEnd, finishExtra, offerReflection],
  )

  const continueRestored = useCallback(() => {
    const saved = restoreOffer
    if (!saved) return
    const awaySeconds = Math.max(0, (Date.now() - saved.snapshot.savedAtMs) / 1000)
    const machine = rebuild(saved, () => Date.now())
    machine.recover(awaySeconds)
    controllerRef.current = buildController(saved.draft, 0, machine)
    restoredRef.current = true
    setDraft(saved.draft)
    // The gap is away time, never session time (AMB-2900 rule 4).
    onExtendLegacyTimer(awaySeconds * 1000)
    trackerRef.current.begin()
    trackerRef.current.end()
    setRestoreOffer(null)
    setPhase(machine.phase)
  }, [restoreOffer, rebuild, buildController, onExtendLegacyTimer])

  const dismissRestore = useCallback(async () => {
    const saved = restoreOffer
    if (!saved) return
    setRestoreOffer(null)
    // AMB-2900 rule 6: dismissing ends the session; its record is kept. The end is
    // now, because the person ended it now rather than letting it run out.
    await closeRestored(saved, Date.now(), 'wrap-up')
  }, [restoreOffer, closeRestored])

  // F22: the read that finds a move, once on arrival and again whenever the person comes back to
  // this tab. A move published by the other device while this one sat open in the draft state would
  // otherwise never be offered - the one poll this used to make ran before the move existed.
  //
  // Nothing is claimed by it: a claim is permanent, so a tab that grabbed the session on load could
  // take it from the device the person meant to use. This only makes the offer appear.
  useEffect(() => {
    if (phase !== 'draft') return
    let alive = true
    const check = () => {
      void apiGet<{ move?: MoveFrame | null }>('/api/focus/moves')
        .then((answer) => {
          const move = answer?.move
          if (!alive || !move) return
          // An offer already on screen is the same fact: keep it rather than replacing it mid-press.
          setMoveOffer((current) => current ?? move)
        })
        .catch(() => {
          /* no answer is not a move: the offer stays away */
        })
    }
    check()
    const onVisible = () => {
      if (document.visibilityState === 'visible') check()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [phase])

  /** F22: continue the session the other device handed over, at the position it left off. */
  const continueMoved = useCallback(async () => {
    const offer = moveOffer
    if (!offer || moveBusy) return
    setMoveBusy(true)
    setMoveLine(null)
    let move: MoveFrame | null = null
    try {
      const answer = await apiSend<{ move?: MoveFrame } | undefined>(
        `/api/focus/moves/${offer.id}/claim`,
        'POST',
      )
      move = answer?.move ?? null
    } catch {
      setMoveBusy(false)
      setMoveOffer(null)
      setMoveLine(t('focPhone.move.gone'))
      return
    }
    if (!move) {
      setMoveBusy(false)
      setMoveOffer(null)
      setMoveLine(t('focPhone.move.gone'))
      return
    }
    // The rhythm question is settled by the module that owns the rule: this device's breaks win for
    // the rest of the session, and it says so once (rule 4).
    const resumed = resumeFromMove(move, draft, Date.now())
    const next: SessionDraft = {
      ...draft,
      taskLabel: move.subject ?? undefined,
      breakIntervalMin: resumed.breaks.breakIntervalMin,
      breakLengthMin: resumed.breaks.breakLengthMin,
      // The length is the session's: a 25-minute block does not become a 50-minute one by moving.
      plannedMinutes: resumed.plannedMinutes,
      // A move carries a position, not a countdown: the session is already under way here.
      countdownSeconds: 0,
    }
    const startedAtMs = Date.now() - move.elapsedSeconds * 1000
    const machine = FocusSession.restore(next, resumed.snapshot, () => Date.now())
    controllerRef.current = buildController(next, 0, machine)
    sessionStartRef.current = startedAtMs
    setDraft(next)
    setMoveOffer(null)
    setMoveBreakNote(resumed.note !== null)
    setMoveBusy(false)
    setPhase('running')
    onResumeMoved?.({
      minutes: resumed.plannedMinutes,
      task: next.taskLabel ?? null,
      startedAtMs,
    })
  }, [moveOffer, moveBusy, draft, buildController, onResumeMoved, t])

  /**
   * F22: offer this running session to the person's other device. What crosses is the frame the core
   * module defines - the position, the subject and the break rhythm - and nothing the frame does not
   * name: the scene and the sound stay on this device (rule 3), and so do the notes (rule 7).
   */
  const offerToOtherDevice = useCallback(async () => {
    const controller = controllerRef.current
    if (!controller || moveBusy) return
    setMoveBusy(true)
    setMoveLine(null)
    try {
      await apiSend('/api/focus/moves', 'POST', {
        elapsedSeconds: controller.machine.focusedSeconds(),
        subject: draft.taskLabel ?? null,
        breakIntervalMin: draft.breakIntervalMin,
        breakLengthMin: draft.breakLengthMin,
        plannedMinutes: draft.plannedMinutes,
      })
    } catch (err) {
      setMoveBusy(false)
      // A pending move is not a failure: the other device already holds one, and publishing a second
      // would be two sessions on one person's devices - the state this feature exists to prevent.
      setMoveLine(
        t(
          (err as { code?: string }).code === 'move_pending'
            ? 'focPhone.move.pending'
            : 'focPhone.move.failed',
        ),
      )
      return
    }
    // Rule 5: this device stops and says only that the session moved. No record is written here -
    // the session is not over, it is on the other device now, and a record would count it twice.
    recordMove({
      getItem: readDeviceStorage,
      setItem: writeDeviceStorage,
      removeItem: removeDeviceStorage,
    })
    controller.machine.discard()
    clearSessionState(window.localStorage)
    onRequestLegacyEnd()
    setMoveBusy(false)
    setMoveLine(t('focPhone.moved.line'))
    // Said once, here. The flag exists for a tab that never reached this line - a crash or a close
    // between the 201 and the paint - so the next visit's notice can say it instead; once this tab
    // has said it, the flag is cleared and the sentence is not owed a second time.
    removeDeviceStorage(MOVE_NOTICE_KEY)
    setPhase('draft')
  }, [draft, moveBusy, onRequestLegacyEnd, t])

  // ── Interruptions (AMB-2901, 2903, 2906) ──
  // Hidden tab / screen lock / audio taken: pause. Coming back: resume
  // quietly under 3 s, otherwise show a one-time prompt with the time
  // away. Off per session (AMB-2906): the session keeps running and the
  // wrap-up notes that interruptions were not tracked.
  useEffect(() => {
    if (phase !== 'running' && phase !== 'break') return
    if (draftRef.current.autoPause === false) return
    const onVisibility = () => {
      const controller = controllerRef.current
      if (!controller) return
      const tracker = trackerRef.current
      if (document.visibilityState === 'hidden') {
        interruptKindRef.current = 'hidden'
        tracker.begin()
        controller.machine.interrupt()
        return
      }
      if (!tracker.interrupted) return
      const awaySeconds = tracker.end()
      appendDiagnostic(
        window.localStorage,
        { atMs: Date.now(), type: interruptKindRef.current, seconds: Math.round(awaySeconds) },
        Date.now(),
      )
      const machine = controller.machine
      const wasBreak = machine.phase === 'break'
      machine.recover(awaySeconds)
      if (wasBreak) {
        // Away time is not break time: shift the page's break clock too.
        breakStartedAtRef.current += awaySeconds * 1000
        if (isBreakStale(awaySeconds)) {
          // AMB-2903 rules 3-5: a stale break ends; work resumes at its old position.
          onExtendLegacyTimer(Date.now() - breakStartedAtRef.current)
          machine.resumeFromBreak()
          setPhase('running')
          setStaleBreakNote(true)
        }
      } else {
        onExtendLegacyTimer(awaySeconds * 1000)
      }
      if (!shouldAutoResume(awaySeconds)) setResumePrompt({ awaySeconds })
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [phase, onExtendLegacyTimer])

  // ── Persistence (AMB-2900 rule 1): every 15 s while a session is live. ──
  useEffect(() => {
    if (phase !== 'running' && phase !== 'break') return
    const write = () => {
      const controller = controllerRef.current
      if (!controller) return
      saveSessionState(window.localStorage, {
        draft: draftRef.current,
        snapshot: controller.machine.snapshot(),
        interruptions: trackerRef.current.summary(),
      })
    }
    write()
    const id = setInterval(write, STATE_WRITE_INTERVAL_SECONDS * 1000)
    return () => clearInterval(id)
  }, [phase])

  // Session over (finished or discarded): nothing left to restore.
  useEffect(() => {
    if (phase === 'ended' || phase === 'draft') {
      if (phase === 'ended') clearSessionState(window.localStorage)
    }
  }, [phase])

  // ── Restore (AMB-2900 rules 2-7, AMB-1604 rules 1-3): when the legacy session
  // comes back after a reopen and a saved lifecycle exists, offer to continue it
  // while its own duration has time left; once that duration has run out it is
  // recorded as ended at its own end. ──
  useEffect(() => {
    if (!legacyRunning || controllerRef.current || restoreCheckedRef.current) return
    restoreCheckedRef.current = true
    const saved = loadSessionState(window.localStorage)
    if (!saved) return
    const endedAtMs = scheduledEndMs(saved)
    // Nothing has run yet (a session closed during its countdown): only ever offered back.
    if (endedAtMs === null) {
      setRestoreOffer(saved)
      return
    }
    const decision = decideRestore({
      endedAtMs,
      savedAtMs: saved.snapshot.savedAtMs,
      nowMs: Date.now(),
    })
    if (decision.kind === 'continue') {
      setRestoreOffer(saved)
    } else {
      void closeRestored(saved, decision.endedAtMs, decision.mode)
    }
  }, [legacyRunning, closeRestored])

  const begin = useCallback(() => {
    setStarting(true)
    setWindowNote(false)
    const today = dayKey(new Date(), new Date().getTimezoneOffset())
    const start = (todayBefore: number, problems: StartProblem[]) => {
      setStarting(false)
      // AMB-2704 rule 4: the plain start stays available whatever the plan is doing. A start
      // from a block is the control that waits for the plan, and that control is the plan strip's.
      if (!startOptions(problems).plain) return
      // AMB-2704 rules 2, 5 and 7: the start says what the device could not do, and it starts.
      const decision = decideStart(problems)
      setStartNotice(decision.note === null ? null : { problems, retry: decision.retry })
      // Rule 7: a degraded start is a note on the session, never an error row. The record's own
      // note field is the sessions route's (slice S1), so the note rides with the session's
      // diagnostics until it has one.
      if (recordEntry(decision) !== null) {
        appendDiagnostic(
          window.localStorage,
          { atMs: Date.now(), type: `start:${problems.join('+')}`, seconds: 0 },
          Date.now(),
        )
      }
      setDiscardNotice(null)
      // A fresh session: no stale saved state, no carried-over interruptions.
      clearSessionState(window.localStorage)
      trackerRef.current = new InterruptionTracker(() => Date.now())
      restoredRef.current = false
      noteIdsRef.current = []
      sessionStartRef.current = Date.now()
      reflectionShownRef.current = false
      setNotePanelOpen(false)
      setReflectionOpen(false)
      setResumePrompt(null)
      setStaleBreakNote(false)
      setInterruptedEnd(false)
      setMovementIndex(0)
      movementPrevRef.current = null
      const controller = buildController(draftRef.current, todayBefore)
      controllerRef.current = controller
      controller.machine.start()
      setCountdownLeft(controller.machine.countdownRemainingSeconds)
      setPhase(controller.machine.phase)
      // F2: the draft the person just read is the draft the timer runs with, not the page's copy.
      onRequestLegacyStart(draftRef.current)
    }
    // The device is read at the moment of the press: this gesture is what lets the audio graph
    // start, so the answer is the real one and not a guess made on mount.
    void (async () => {
      const problems = await probeStartEnvironment({
        planLoading: planLoading === true,
        deviceSilent: speakerSilenced(readDeviceSound(), allowanceRef.current),
      }).catch(() => [] as StartProblem[])
      // Today's focused total feeds the wrap-up; records are optional, so
      // a failed read never blocks a session from starting.
      const todayBefore = await apiGet<{
        sessions?: { focusedSeconds: number; deletedAt?: string | null }[]
      }>(`/api/sessions?from=${today}&to=${today}`)
        .then((res) =>
          (res.sessions ?? [])
            .filter((s) => !s.deletedAt)
            .reduce((sum, s) => sum + s.focusedSeconds, 0),
        )
        .catch(() => 0)
      // F14: a start from a block marks it in progress; a block that already is asks once first.
      const planned = blockRef.current
      if (planned !== null) {
        const fresh = await apiGet<{ block?: { status: string | null } }>(
          `/api/planner/blocks/${planned.id}`,
        ).catch(() => null)
        const alreadyInProgress = fresh?.block
          ? fresh.block.status === BLOCK_IN_PROGRESS
          : planned.state === 'started'
        if (
          secondSessionOnBlock(alreadyInProgress).asksOnce &&
          !(await ask({
            title: t('focBlockStart.secondSession.title'),
            confirmLabel: t('focBlockStart.secondSession.confirm'),
            cancelLabel: t('focus.confirm.cancel'),
          }))
        ) {
          setStarting(false)
          return
        }
        // The session starts whether or not the write lands; the record still carries the id.
        await apiSend(`/api/planner/blocks/${planned.id}`, 'PATCH', {
          status: BLOCK_IN_PROGRESS,
        }).catch(() => null)
        if (
          warnedBlockRef.current !== planned.id &&
          shouldWarn(new Date().toISOString(), planned, false)
        ) {
          warnedBlockRef.current = planned.id
          setWindowNote(true)
        }
      }
      start(todayBefore, problems)
    })()
  }, [onRequestLegacyStart, buildController, planLoading, ask, t])

  // F1: the card's Start presses this lifecycle's own begin, so the machine, the block mark and the
  // record all happen on the one path. The handle carries the pending flag with it: the card is the
  // only surface that shows it.
  useEffect(() => {
    if (!startHandle) return
    startHandle.current = { begin, starting }
    return () => {
      startHandle.current = null
    }
  }, [startHandle, begin, starting])

  // The card's button says it is starting until the lifecycle answers, including the case where a
  // refused start leaves the phase in draft.
  useEffect(() => onStartingChange?.(starting), [onStartingChange, starting])

  /** AMB-2704 rule 5: the retry asks the device again, and the line goes when it answers clean. */
  const retryStart = useCallback(() => {
    void probeStartEnvironment({
      planLoading: planLoading === true,
      deviceSilent: speakerSilenced(readDeviceSound(), allowanceRef.current),
    })
      .then((problems) => {
        const decision = decideStart(problems)
        setStartNotice(decision.note === null ? null : { problems, retry: decision.retry })
      })
      .catch(() => {
        // A probe that failed must not read as "all clear": the notice the person is looking at
        // stays until a probe answers clean, which is what the comment above promises.
      })
  }, [planLoading])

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
    beginBreakState(controller.machine.focusedSeconds())
    controller.machine.startBreak()
    setPhase('break')
  }, [beginBreakState])

  const discard = useCallback(async () => {
    const controller = controllerRef.current
    if (!controller) return
    // AMB-2706 rule 1: one action; the confirm only appears once the session has 2+ focused
    // minutes (discard.ts CONFIRM_ABOVE_SECONDS), a strict focus lock refuses the discard, and a
    // room is left through the page's own membership (rule 4).
    const plan = discardPlan({
      elapsedSeconds: controller.machine.focusedSeconds(),
      inRoom: inRoom === true,
      lockRunning: lockRunning === true,
      lockStrict: lockStrict === true,
    })
    if (!plan.allowed) {
      // Rule 6: a refusal is a stated reason on screen, never a button that does nothing.
      setDiscardNotice('refused')
      return
    }
    setDiscardNotice(null)
    if (
      plan.confirmationNeeded &&
      !(await ask({
        title: t('focus.session.discardConfirm'),
        confirmLabel: t('focus.session.discard'),
        cancelLabel: t('focus.confirm.cancel'),
        destructive: true,
      }))
    ) {
      return
    }
    // Rule 4: the room hears only that the person left, and nothing about the session.
    if (plan.roomMessage !== null) {
      onLeaveRoom?.()
      setDiscardNotice('room-left')
    }
    controller.machine.discard()
    controllerRef.current = null
    // The note about the moved session's breaks was about that session; it does not outlive it.
    setMoveBreakNote(false)
    setPhase('draft')
    onRequestLegacyEnd()
  }, [inRoom, lockRunning, lockStrict, onLeaveRoom, onRequestLegacyEnd, t, ask])

  /** Back to the draft summary after the wrap-up or a rest. */
  const settle = useCallback(() => {
    controllerRef.current = null
    setWrapUp(null)
    setRecordId(null)
    setResting(false)
    setResumePrompt(null)
    setStaleBreakNote(false)
    setNotePanelOpen(false)
    setReflectionOpen(false)
    setStartNotice(null)
    setDiscardNotice(null)
    setMoveBreakNote(false)
    setPhase('draft')
  }, [])

  // ── Session notes (AMB-2600) ──
  // "n" opens the panel while a session runs or rests; Esc (inside the
  // panel) closes it. The timer is never touched. A new panel = a new note.
  const noteSeqRef = useRef(0)
  const [noteSeq, setNoteSeq] = useState(0)
  useEffect(() => {
    if (phase !== 'running' && phase !== 'break') return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (
        isNoteShortcut({
          key: e.key,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          altKey: e.altKey,
          targetTag: el?.tagName,
          targetEditable: el?.isContentEditable === true,
        })
      ) {
        e.preventDefault()
        openNotePanel()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // openNotePanel only touches refs and setters, stable for a session.
  }, [phase])

  function openNotePanel() {
    noteSeqRef.current += 1
    setNoteSeq(noteSeqRef.current)
    setNotePanelOpen(true)
  }

  /** The id one open panel writes under: one panel, one note, however often it is saved. */
  const noteIdFor = useCallback(() => `note-${sessionStartRef.current}-${noteSeqRef.current}`, [])

  /** Saves the note for the open panel (same id each time = same note). */
  const saveSessionNote = useCallback(
    async (text: string) => {
      const id = noteIdFor()
      const inBreak = controllerRef.current?.machine.phase === 'break'
      const res = await apiSend<{ note?: { id: string } } | undefined>(
        '/api/session-notes',
        'POST',
        {
          id,
          text,
          kind: 'note',
          offsetSeconds: Math.max(0, (Date.now() - sessionStartRef.current) / 1000),
          inBreak,
        },
      )
      if (res?.note && !noteIdsRef.current.includes(res.note.id)) {
        noteIdsRef.current.push(res.note.id)
      }
    },
    [noteIdFor],
  )

  const notesUi = (
    <>
      {notePanelOpen ? (
        <SessionNotePanel
          key={noteSeq}
          locale={locale}
          onSave={saveSessionNote}
          onClose={() => setNotePanelOpen(false)}
          // The panel writes under the same id the save posts under, so one open panel is one note.
          noteId={noteIdFor()}
          // One key for the notes of the session this screen is showing (AMB-2605 rule 6).
          sessionKey={SESSION_NOTES_KEY}
          sessionActive
          sessionStartedAt={sessionStartRef.current}
          inBreak={phase === 'break'}
          // F6's deep link (a course, deck or reading the session started from) is slice S4's;
          // until it lands there is no subject to attach a note to.
          subject={null}
        />
      ) : (
        <button
          type="button"
          onClick={openNotePanel}
          title={t('focus.notes.hint')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11"
        >
          {t('focus.notes.add')}
        </button>
      )}
      {confirmDialog}
    </>
  )

  // Plain-time notes for the wrap-up (AMB-2905 rules 4-5, AMB-2906 rule 7).
  // time away, a restore marker without a cause, a neutral untracked note.
  const interruptions = trackerRef.current.summary()
  const wrapNotes: string[] = []
  if (interruptions.count > 0) {
    wrapNotes.push(
      t('focus.wrapup.away', {
        count: interruptions.count,
        time: minutesLabel(interruptions.totalAwaySeconds),
      }),
    )
  }
  // The restored, scene-fallback, untracked and day-count lines were decided once, at the end.
  for (const note of endNotes) wrapNotes.push(t(note.key, note.params))
  // AMB-1802 rule 6: the plan changed mid-session and the person is told once, here, not during it.
  if (planChanged) wrapNotes.push(t('focus.plan.changed'))

  if (restoreOffer && legacyRunning) {
    // AMB-2900 rule 2/6: continue offer with the gap named; dismissible.
    const away = Math.max(0, (Date.now() - restoreOffer.snapshot.savedAtMs) / 1000)
    return (
      <GlassPanel
        as="section"
        radius={18}
        className="space-y-3 p-4"
        aria-label={t('focus.restore.title')}
      >
        <p className="text-sm" role="status">
          {t('focus.restore.offer', { time: minutesLabel(away) })}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={continueRestored}
            className="rounded-lg bg-hub-accent px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
          >
            {t('focus.restore.continue')}
          </button>
          <button
            type="button"
            onClick={() => void dismissRestore()}
            className="rounded-lg border border-neutral-300 px-4 py-1.5 text-sm dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
          >
            {t('focus.restore.dismiss')}
          </button>
        </div>
      </GlassPanel>
    )
  }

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

  // AMB-2502 rule 1: the prompt line exists only in a session where the user turned it on.
  const movementPrompt = draft.movementPrompts === true ? promptAt(movementIndex) : null

  if (phase === 'break') {
    // The break-length reminder obeys its switch and quiet hours (AMB-3203,
    // AMB-3205): switched off or inside the window, the break panel stays and
    // only the reminder line is withheld.
    const breakReminderDue =
      breakLengthReached &&
      breakEndShown({
        breakEndEnabled: noticeSettings['break-reminder'],
        window: quietWindow,
        minute: minuteOfDay(new Date()),
      })
    return (
      <>
        <BreakPanel
          state={breakState ?? OPEN_BREAK}
          announceLengthReached={breakReminderDue}
          onResume={resumeBreak}
          locale={locale}
          movementPrompt={movementPrompt}
        />
        <div className="mt-2 flex justify-center">{notesUi}</div>
      </>
    )
  }

  if (resting) {
    return (
      <BreakPanel
        state={OPEN_BREAK}
        announceLengthReached={false}
        onResume={settle}
        locale={locale}
        movementPrompt={movementPrompt}
      />
    )
  }

  if (phase === 'ended' && wrapUp) {
    return (
      <>
        {awayNotice && (
          <p className="mb-2 text-center text-sm text-tertiary" role="status">
            {awayNotice.minutes === null
              ? t('focus.notice.sessionEndedShared')
              : t('focus.notice.sessionEnded', {
                  minutes: awayNotice.minutes,
                })}{' '}
            <button
              type="button"
              onClick={settle}
              className="text-ac-text underline-offset-2 hover:underline"
            >
              {t('focus.notice.startAnother')}
            </button>{' '}
            <button
              type="button"
              onClick={() => setAwayNotice(null)}
              className="text-ac-text underline-offset-2 hover:underline"
            >
              {t('focus.notice.dismiss')}
            </button>
          </p>
        )}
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
          notes={wrapNotes}
          interrupted={interruptedEnd}
          continueMinutes={
            interruptedEnd
              ? (() => {
                  const left = remainingMinutes(wrapUp.plannedMinutes, wrapUp.focusedSeconds)
                  return continueOffer(left).offered ? left : null
                })()
              : null
          }
          onContinue={(n) => {
            // The offer is the one press that starts the rest. Nothing starts until it is made.
            settle()
            draftRef.current = { ...draftRef.current, plannedMinutes: n }
            setDraft(draftRef.current)
            begin()
          }}
        />
        {reflectionOpen && (
          <ReflectionPrompt
            locale={locale}
            onDone={() => setReflectionOpen(false)}
            onSave={async (text) => {
              await apiSend('/api/session-notes', 'POST', {
                text,
                kind: 'reflection',
                offsetSeconds: 0,
                sessionId: recordId,
              })
            }}
          />
        )}
      </>
    )
  }

  if (phase === 'running') {
    // The legacy running panel owns the clock; this bar adds the
    // lifecycle actions (break, discard) next to it.
    return (
      // The bar carries a test id: the browser spec drives break, discard and notes from here, and
      // the class that used to find it (`border-rose-300` on the discard button) was a raw status
      // colour the token migration replaced. A hook that names the bar cannot drift with a palette.
      <div
        data-testid="focus-running-bar"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {windowNote && (
          <p className="w-full text-center text-xs text-tertiary" role="status">
            {t('focBlockStart.outsideWindow')}
          </p>
        )}
        {startNotice !== null && (
          <p className="w-full text-center text-xs text-tertiary" role="status">
            {startNotice.problems.map((problem) => t(START_PROBLEM_KEYS[problem])).join(' ')}
            {startNotice.retry && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={retryStart}
                  className="text-ac-text underline-offset-2 hover:underline"
                >
                  {t('focStart.start.retry')}
                </button>
              </>
            )}
          </p>
        )}
        {discardNotice === 'refused' && (
          <p className="w-full text-center text-sm text-danger-text" role="alert">
            {t('focStart.discard.refusedStrictLock')}
          </p>
        )}
        {cueLine && (
          <p className="w-full text-center text-xs text-tertiary" role="status">
            {t(cueLine)}
          </p>
        )}
        {silentNote && speakerSilenced(readDeviceSound(), allowance) && (
          <p className="w-full text-center text-xs text-tertiary" role="status">
            {t('focus.cue.silentNote')}{' '}
            <button
              type="button"
              onClick={() => setAllowance(grantAllowance())}
              className="text-ac-text underline-offset-2 hover:underline"
            >
              {t('focus.cue.allowSound')}
            </button>
          </p>
        )}
        {resumePrompt && (
          <p className="w-full text-center text-sm text-tertiary" role="status">
            {t('focus.interrupt.back', { time: minutesLabel(resumePrompt.awaySeconds) })}{' '}
            <button
              type="button"
              onClick={() => setResumePrompt(null)}
              className="text-ac-text underline-offset-2 hover:underline"
            >
              {t('focus.interrupt.ok')}
            </button>
          </p>
        )}
        {staleBreakNote && (
          <p className="w-full text-center text-sm text-tertiary" role="status">
            {t('focus.interrupt.staleBreak')}
          </p>
        )}
        {moveLine !== null && (
          // Where the person is. A refused move leaves the session running, so the line cannot wait
          // for the draft state to render - that is the state they are not in.
          <p className="w-full text-center text-sm text-tertiary" role="status">
            {moveLine}
          </p>
        )}
        {moveBreakNote && (
          // Rule 4, once: this device's breaks apply for the rest of the session. The claim sets the
          // flag and this is where the session is, so the sentence is on screen while it is true.
          <p className="w-full text-center text-sm text-tertiary" role="status">
            {t('focPhone.move.breaks')}
          </p>
        )}
        <button
          type="button"
          onClick={() => void offerToOtherDevice()}
          disabled={moveBusy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs disabled:opacity-60 dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11"
        >
          {t('focPhone.move.continue')}
        </button>
        <button
          type="button"
          onClick={startManualBreak}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11"
        >
          <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
          {t('focus.break.take')}
        </button>
        <button
          type="button"
          onClick={discard}
          className="inline-flex items-center gap-1.5 rounded-lg border border-danger-strong px-3 py-1.5 text-xs text-danger-text [@media(pointer:coarse)]:min-h-11"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t('focus.session.discard')}
        </button>
        {notesUi}
      </div>
    )
  }

  return (
    <>
      {moveLine !== null && (
        <p className="mb-2 text-sm text-tertiary" role="status">
          {moveLine}
        </p>
      )}
      {moveOffer !== null && (
        <GlassPanel
          as="section"
          radius={18}
          className="mb-3 space-y-3 p-4"
          aria-label={t('focPhone.move.waitingTitle')}
        >
          <p className="text-sm font-medium">{t('focPhone.move.waitingTitle')}</p>
          <p className="text-sm text-tertiary">{t('focPhone.move.waitingHint')}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void continueMoved()}
              disabled={moveBusy}
              className="rounded-lg bg-hub-accent px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
            >
              {t('focPhone.move.resume')}
            </button>
            <button
              type="button"
              onClick={() => setMoveOffer(null)}
              className="rounded-lg border border-neutral-300 px-4 py-1.5 text-sm dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
            >
              {t('focPhone.move.notNow')}
            </button>
          </div>
        </GlassPanel>
      )}
      {discardNotice === 'room-left' && (
        <p className="mb-2 text-sm text-tertiary" role="status">
          {t('focStart.discard.roomLeft')}
        </p>
      )}
      <SessionStartSummary
        draft={draft}
        onChange={setDraft}
        onTask={onTask}
        showTask={hideTaskField !== true}
        locale={locale}
      />
      {!sharedDeviceOn && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-tertiary">{t('focus.notesList.title')}</summary>
          {/* On a shared device this list is not reachable outside a session (AMB-2605 rule 6), so
              the panel that opens it is not offered at all. */}
          {/* This branch only renders in the draft state, so no session is active here: on a
              shared device that is what empties the list (AMB-2605 rule 6). */}
          <SessionNotesList locale={locale} sessionActive={false} sessionKey={SESSION_NOTES_KEY} />
        </details>
      )}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-tertiary">{t('focus.history.title')}</summary>
        <SessionHistory locale={locale} />
      </details>
    </>
  )
}
