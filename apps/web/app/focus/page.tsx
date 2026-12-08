'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { LoadFailure } from '@/ui/LoadFailure'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Globe,
  Monitor,
  Phone,
  Plus,
  Shield,
  Sparkles,
  Timer,
  TreePine,
  Wind,
  X,
  XCircle,
  Trash2,
} from 'lucide-react'
import {
  BREATH_SECONDS,
  FRICTION_PROMPT,
  phoneProtocolChecklist,
  finishTimeVisibility,
  tickGate,
  createFrictionGate,
  type FrictionGate,
} from '@learning-hub/core/src/focus'
import { parseHabitStartQuery } from '@learning-hub/core/habits/scene-link'
import {
  parseBlockStartQuery,
  plannerBlockFromRow,
  type PlannedBlockLike,
} from '@learning-hub/core/focus/plan-handoff/block-mapper'
import { prefill as prefillBlockLength } from '@learning-hub/core/focus/plan-handoff/plan-start'
import { prefillFromBlock } from '@learning-hub/core/focus/start/planner-handoff'
import {
  QUICK_EXIT_OFF,
  quickExit,
  returnFromQuickExit,
  titleFor,
  type DisplayPrivacy,
  type QuickExit,
} from '@learning-hub/core/src/focus/shared-display'
import {
  DEFAULT_ALLOWED_DOMAINS,
  normalizeDomain,
  normalizeExeName,
} from '@learning-hub/core/src/focus-lock'
import type { FrictionTrigger } from '@learning-hub/core/src/types'
import { apiGet, apiSend } from '@/lib/transport'
import { requestFocusPresentation, releaseFocusPresentation } from '@/platform/pwa'
import { Button, IconButton, PageHeader, SelectField, Toggle, useToast } from '@/ui'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { EmptyState, Skeleton } from '@/ui'
import { motion, useAmbientPause, MotionSurface } from '@/motion'
import { motionOK } from '@/lib/motion'
import { KeyMetricRow } from '@/components/ui/key-metric-row'
import { ReadOutcome } from '@/components/ReadOutcome'
import { readResultOf } from '@/lib/read-state'
import { FocusModePicker } from '@/components/tasks/FocusModePicker'
import { SectionHeader } from '@/components/ui/section-header'
import { IconTile } from '@/components/ui/icon-tile'
import { ChipPicker } from '@/components/ui/chip-picker'
import { LongSessionStudio } from '@/components/focus/LongSessionStudio'
import { SessionReportPanel } from '@/components/focus/SessionReportPanel'
import { FocusDayTotals, FocusScenePanel } from '@/components/focus/FocusScenePanel'
import { leaveRoom } from '@learning-hub/core/focus-lock/room-lock'
import { roomIdForSession } from '@learning-hub/core/focus/start/room-start'
import { useRoomMembership } from '@/lib/room-membership'

import { useGsapReveal } from '@/lib/useGsapReveal'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { MixerPanel } from '@/components/ambient/MixerPanel'
import { BreathingBreak } from '@/components/focus/BreathingBreak'
import { FocusClock } from '@/components/focus/FocusClock'
import {
  FocusLifecycle,
  type FocusLifecycleStartHandle,
  type LifecyclePhase,
} from '@/components/focus/FocusLifecycle'
import { FocusBlockCard } from '@/components/focus/FocusBlockCard'
import { StudyWithSomeone } from '@/components/focus/StudyWithSomeone'
import { useStoredSetting } from '@/lib/settings-store'
import { useGlobalTimer } from '@/lib/use-global-timer'
import { createStartLatch, leakCounts } from '@/lib/timer-settle'
import { holdPresentationWhile } from '@/lib/focus-presentation-guard'
import { SceneHandoff } from '@/components/focus/SceneHandoff'
import { MovedSessionNotice } from '@/components/focus/MovedSessionNotice'
import { FlowStatePanel } from '@/components/FlowStatePanel'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { queryKeys } from '@/lib/query-keys'
import {
  forgetNativeLockToken,
  nativeReleaseToken,
  rememberNativeLockToken,
} from '@/lib/focus-native-token'
import { EmergencyDialerTile } from '@/components/EmergencyDialerTile'
import { MaxFocusPrecheck } from '@/components/MaxFocusPrecheck'
import { MaxFocusAllowlistEditor } from '@/components/MaxFocusAllowlistEditor'
import { SiteBlockList } from '@/components/focus/SiteBlockList'
import { copyToClipboard } from '@/lib/share-links'
import { MaxFocusSessionHistory } from '@/components/MaxFocusSessionHistory'
import { MaxFocusReportCard } from '@/components/MaxFocusReportCard'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import {
  DEVICE_OWNER_ADB_COMMAND,
  deviceOwnerStatus,
  type DeviceOwnerStatus,
  deviceOwnerProvisioningSupported,
} from '@/platform/device-owner'
import { useAppTranslator } from '@/lib/use-app-translator'
import { readerTodayKey } from '@/lib/reader-day'
import {
  focusPlan,
  localDayKey,
  planRefreshIntervalMs,
  planSignature,
  startFromBlock,
  usePlanRows,
  type PlanBlockRow,
} from '@/lib/focus-plan'
import {
  FocusPlanStrip,
  FocusPlanSuggestion,
  planFloorNote,
} from '@/components/focus/FocusPlanStrip'
import './focus-lane-catalogs'

// The 3D presentation canvas is optional during focus sessions — keep three.js
// out of the focus route's critical path (same pattern as /world and the graph).
const WorldCanvas = dynamic(() => import('@/ui/WorldCanvas').then((m) => m.WorldCanvas), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
})
// Loaded on its own chunk so the scene layers stay out of the Focus Time route's first-load bytes.
const ImmersiveFocusScene = dynamic(
  () => import('@/components/focus/ImmersiveFocusScene').then((m) => m.ImmersiveFocusScene),
  { ssr: false, loading: () => null },
)
// The exit gate is the only thing on this page that validates a schema in the browser: the device-held
// PIN vault is read with zod through packages/core/src/focus-lock/pin.ts. It renders only once a Max
// session is locked, so it rides its own chunk and keeps zod off this route's first load - the perf
// gate charged /focus and /focus/max for it on 2026-12-08, which is what this split answers.
const MaxFocusExitGate = dynamic(
  () => import('@/components/MaxFocusExitGate').then((m) => m.MaxFocusExitGate),
  { ssr: false, loading: () => null },
)

interface FocusSession {
  id: number
  startedAt: string
  endedAt: string | null
  plannedMinutes: number
  actualMinutes: number | null
  type: string
  task: string | null
  leaks: number
  completed: boolean
  mode?: string
  lockedUntil?: string | null
  exitRequestedAt?: string | null
}

interface DetoxState {
  steps: { id: string; label: string; detail: string }[]
  state: Record<string, boolean>
  done: boolean
}

interface FocusLockData {
  active: boolean
  sessionId: number | null
  mode: 'standard' | 'max'
  endsAt: string | null
  lockedUntil: string | null
  exitRequestedAt: string | null
  exitState: 'none' | 'locked' | 'cooldown' | 'can_confirm' | 'ended'
  cooldownRemainingSec: number
  allowlist: {
    domains: string[]
    apps: string[]
  }
  lastHeartbeatAt: string | null
  task: string | null
}

interface AllowlistPreset {
  id: number
  name: string
  domains: string[]
  apps: string[]
  isDefault: boolean
}

interface BridgeInfo {
  ok: boolean
  pairingToken: string
  lastHeartbeatAt: string | null
  extensionId?: string | null
  loopbackPort: number
}

const BREATH_LABELS = ['Breathe in…', 'Hold…', 'Breathe out…'] as const

/** Precommitment duration choices for Max Focus (same set as before, extracted for ChipPicker). */
const MAX_MINUTE_OPTIONS = [15, 25, 45, 60, 90, 120] as const

function breathLabel(cycleSecond: number): string {
  if (cycleSecond < BREATH_SECONDS.inhale) return BREATH_LABELS[0]
  if (cycleSecond < BREATH_SECONDS.inhale + BREATH_SECONDS.hold) return BREATH_LABELS[1]
  return BREATH_LABELS[2]
}

const isTauriDesktop =
  typeof window !== 'undefined' &&
  Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)

interface DistractionRow {
  id: number
  name: string
  kind: 'app' | 'website' | 'habit'
}

/**
 * Device Owner provisioning panel (M2-10) — Max Focus Tier 1 on Android.
 *
 * Android + Tauri only (null otherwise, hydration-safe: platform detected
 * after mount). Shows the EXACT one-time ADB provisioning command with a
 * copy button (confirm-in-place "Copied") and the live provisioned state
 * from the native plugin. Honest copy: provisioning needs a computer, and
 * enabling device admin alone grants nothing.
 */
function DeviceOwnerPanel() {
  const { t } = useAppTranslator()
  const [supported, setSupported] = useState(false)
  const [status, setStatus] = useState<DeviceOwnerStatus | null>(null)
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setSupported(deviceOwnerProvisioningSupported())
    void deviceOwnerStatus().then(setStatus)
    return () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current)
    }
  }, [])

  if (!supported) return null

  const copy = () => {
    void navigator.clipboard
      .writeText(DEVICE_OWNER_ADB_COMMAND)
      .then(() => {
        setCopied(true)
        if (copiedTimer.current) clearTimeout(copiedTimer.current)
        copiedTimer.current = setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {
        // clipboard blocked — the command is fully visible/selectable above
      })
  }

  return (
    <div className="panel space-y-3">
      <p className="label">{t('focusRoute.deviceOwner.title')}</p>
      <p className="text-xs text-secondary">{t('focusRoute.deviceOwner.body')}</p>
      <code className="scroll-x block rounded-lg bg-neutral-100 px-3 py-2 text-xs break-all text-neutral-800 dark:bg-(--hub-sunken) dark:text-neutral-200">
        {DEVICE_OWNER_ADB_COMMAND}
      </code>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={copy}>
          {copied ? t('focusRoute.deviceOwner.copied') : t('focusRoute.deviceOwner.copy')}
        </Button>
        <span className="text-xs text-tertiary">
          {status
            ? status.isDeviceOwner
              ? t('focusRoute.deviceOwner.provisioned')
              : t('focusRoute.deviceOwner.notProvisioned')
            : t('focusRoute.deviceOwner.unknown')}
        </span>
      </div>
    </div>
  )
}

/**
 * The distraction log (F-08③): the apps/sites declared war on, persisted via
 * /api/distractions CRUD — the surface the friction gate and the browser
 * extension read. One primary action (add); remove is quiet.
 */
export function DistractionAppsPanel() {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const [newName, setNewName] = useState('')
  const list = useQuery({
    queryKey: ['distractions'],
    queryFn: () => apiGet<{ distractions: DistractionRow[] }>('/api/distractions'),
  })

  const add = useMutation({
    mutationFn: (name: string) => apiSend('/api/distractions', 'POST', { name, kind: 'website' }),
    onSuccess: () => {
      setNewName('')
      void qc.invalidateQueries({ queryKey: ['distractions'] })
    },
    onError: (err) => {
      console.warn('[distractions] add failed:', err)
    },
  })
  const remove = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.focusSession'),
    mutationFn: (id: number) => apiSend(`/api/distractions?id=${id}`, 'DELETE'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['distractions'] }),
  })

  return (
    <div className="panel space-y-3">
      <p className="label">{t('focusRoute.distraction.title')}</p>
      <p className="text-xs text-tertiary">{t('focusRoute.distraction.body')}</p>
      <div className="flex gap-2">
        <input
          className="input h-9 flex-1 text-sm [@media(pointer:coarse)]:min-h-11"
          placeholder={t('focusRoute.distraction.placeholder')}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && newName.trim().length >= 2) add.mutate(newName.trim())
          }}
          aria-label={t('focusRoute.distraction.addLabel')}
        />
        <Button
          variant="primary"
          className="text-xs"
          disabled={newName.trim().length < 2 || add.isPending}
          onClick={() => add.mutate(newName.trim())}
        >
          <Plus className="h-3.5 w-3.5" /> {t('focusRoute.distraction.add')}
        </Button>
      </div>
      <ReadOutcome
        state={readResultOf(list)}
        onRetry={() => void list.refetch()}
        what={t('failure.what.distractions')}
        isEmpty={(answer) => answer.distractions.length === 0}
        empty={<p className="text-xs text-tertiary">{t('focusRoute.distraction.empty')}</p>}
      >
        {(answer) => (
          <ul className="space-y-1">
            {answer.distractions.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-neutral-700 dark:text-neutral-200">
                  {r.name}
                  <span className="ms-2 text-xs uppercase tracking-wide text-tertiary">
                    {r.kind}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  className="px-2 py-1 text-tertiary hover:text-danger-text"
                  title={`Remove ${r.name}`}
                  onClick={() => remove.mutate(r.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </ReadOutcome>
    </div>
  )
}

export function FocusScreen({ mode = 'focus' }: { mode?: 'focus' | 'max' }) {
  const breatheRef = useRef<HTMLDivElement>(null)
  useAmbientPause(breatheRef)

  // Hydration-safe press scale: motionOK() differs between server and client, and framer-motion
  // adds tabIndex when whileTap is set, which mismatched the server HTML. Opt in after mount.
  const [tapOk, setTapOk] = useState(false)
  useEffect(() => {
    setTapOk(motionOK())
  }, [])
  const qc = useQueryClient()
  const { toast } = useToast()

  // The surface is the route's: `/focus` is the block, `/focus/max` is the lock. A tab pair made
  // a person choose between two products before using either.
  const activeTab: 'standard' | 'max' = mode === 'max' ? 'max' : 'standard'

  // ── standard session starter state ──
  const [minutes, setMinutes] = useState(25)
  const [task, setTask] = useState('')
  // The draft's own length, read back from the lifecycle: the summary can change it, and the ETA
  // line below has to follow the number the session will actually run (F2).
  const [draftMinutes, setDraftMinutes] = useState(25)
  // Hydration-safe: the finish line depends on the wall clock, which can never match the
  // prerendered HTML - compute it after mount (null until then).
  const [finishLine, setFinishLine] = useState<string | null>(null)
  useEffect(() => {
    setFinishLine(finishTimeVisibility(new Date(), draftMinutes))
  }, [draftMinutes])
  // Today's plan (AMB-1800 to AMB-1802). The screen only reads the planner's blocks; starting from
  // one pre-fills the task and the length, and a change during a session is noticed on the refresh.
  const [planNote, setPlanNote] = useState<string | null>(null)
  const planAtStart = useRef<string | null>(null)
  // Habit this session was opened from (spec 08 file 33): an id from the link, never a name.
  const [habitId, setHabitId] = useState<number | undefined>(undefined)
  // Opened from a habit's offer (AMB-401): prefill the length and the label
  // once. Nothing starts here; the user still presses Start.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const parsed = parseHabitStartQuery(q.get('habit'), q.get('minutes'))
    if (!parsed) return
    setHabitId(parsed.habitId)
    if (parsed.minutes !== null) setMinutes(Math.min(180, Math.max(5, parsed.minutes)))
    const name = q.get('name')
    if (name) setTask(name.slice(0, 200))
  }, [])
  const [protocol, setProtocol] = useState<Record<string, boolean>>({})
  // ── Max Focus state ──
  const [maxMinutes, setMaxMinutes] = useState(45)
  const [maxTask, setMaxTask] = useState('')
  const [selectedPresetId, setSelectedPresetId] = useState<number | undefined>()
  const [extraDomains, setExtraDomains] = useState<string[]>([])
  const [extraApps, setExtraApps] = useState<string[]>([])
  const [newDomain, setNewDomain] = useState('')
  const [newApp, setNewApp] = useState('')
  const [copiedToken, setCopiedToken] = useState(false)
  // M2-16: the explicit pre-session confirm — the start button gates on it.
  const [precheckConfirmed, setPrecheckConfirmed] = useState(false)

  // ── running session state ──
  // One focus session for the whole app. The timer lives in the global provider
  // (`@/lib/use-global-timer`), so the immersive scene screen shows the block this page started,
  // pausing it here pauses it there, and a block ended on either screen is the same record
  // (spec 08 file 193). This page reads the session and never owns a second one.
  const timer = useGlobalTimer()
  const [show3DMode, setShow3DMode] = useState(false)
  const [showBreathing, setShowBreathing] = useState(false)
  // Session lifecycle (AMB-2700/2701/2500/1600): summary, countdown,
  // breaks, wrap-up. The legacy panel hides while it is active.
  const [lifecyclePhase, setLifecyclePhase] = useState<LifecyclePhase>('draft')
  const locale = useStoredSetting<string>('language.locale')
  // A focus block or the pause inside it is a session; a break is the same timer between blocks.
  const running = timer.focusing || timer.state.phase === 'breaking'
  const secondsLeft = timer.remaining
  const leaks = timer.leaks
  // Real minutes into the running block, for the flow card (FLR-002): what the plan allows minus what
  // is left, and 0 when no block is running. The card is handed this, never a made-up figure.
  const focusElapsedMinutes = running
    ? Math.max(0, Math.round((timer.plannedMinutes * 60 - timer.remaining) / 60))
    : 0
  // The page's own shape of the running session, so the panels below read one object whichever
  // screen started the block. `id` is 0 while the start never reached the server (offline): the
  // panels then send no session id instead of a wrong one.
  const session = useMemo<FocusSession | null>(() => {
    if (!running) return null
    return {
      id: timer.sessionId ?? 0,
      startedAt: timer.state.startedAt,
      endedAt: null,
      plannedMinutes: timer.plannedMinutes,
      actualMinutes: null,
      type: timer.state.type,
      task: timer.task,
      leaks: timer.leaks,
      completed: false,
    }
  }, [
    running,
    timer.sessionId,
    timer.state.startedAt,
    timer.state.type,
    timer.plannedMinutes,
    timer.task,
    timer.leaks,
  ])
  // Shared screens (AMB-2200 to 2202): device settings choose what the
  // screen shows; quick exit hides it all behind a neutral screen while the
  // timer keeps running.
  const sharedOn = useStoredSetting<boolean>('focus.shared.enabled') === true
  const hideTitleOn = useStoredSetting<boolean>('focus.shared.hide-title') === true
  // The digits every number on the screen uses, the plan strip included (spec 13.11 FMT-001).
  const numeralsPref = useStoredSetting<string>('language.numerals') ?? 'auto'
  const privacy: DisplayPrivacy = { shared: sharedOn, hideTitle: hideTitleOn }
  // This component reads its translator as `tShared` below, and also keeps the plain `t`: the
  // surface lane gate and the catalog generator read `t('key')` literals, so a key called only
  // through the alias is never attributed to a lane - the reset steps' label is called as `t`.
  const { t, locale: activeLocale } = useAppTranslator(locale ?? undefined)
  const tShared = t
  // Opened from a plan block or a course link (F14, F6): `?block=<id>` and `?course=<id>&label=<text>`.
  // Nothing starts from the link; it prefills the start screen and the learner still presses Start.
  const [blockId, setBlockId] = useState<number | null>(null)
  const [subject, setSubject] = useState<{ id: string; label: string } | null>(null)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const parsed = parseBlockStartQuery(q.get('block'), q.get('course'), q.get('label'))
    setBlockId(parsed.blockId)
    setSubject(parsed.subject)
  }, [])
  const blockQuery = useQuery<{ block: PlannedBlockLike }>({
    queryKey: ['focus-start-block', blockId],
    enabled: blockId !== null,
    queryFn: () => apiGet<{ block: PlannedBlockLike }>(`/api/planner/blocks/${blockId}`),
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const startBlock = useMemo(
    () =>
      blockQuery.data
        ? plannerBlockFromRow(blockQuery.data.block, {
            fallbackZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          })
        : null,
    [blockQuery.data],
  )
  // Once per block: the block's title and length become the task and the length, both still
  // editable, and a block under the floor starts at the floor with the stated note.
  const prefilledBlockRef = useRef<string | null>(null)
  useEffect(() => {
    if (!startBlock || prefilledBlockRef.current === startBlock.id) return
    prefilledBlockRef.current = startBlock.id
    const fromBlock = prefillFromBlock(startBlock)
    const start = prefillBlockLength({
      title: fromBlock.taskLabel ?? '',
      minutes: fromBlock.plannedMinutes,
    })
    setMinutes(start.plannedMinutes)
    if (fromBlock.taskLabel) setTask(fromBlock.taskLabel.slice(0, 200))
    setPlanNote(planFloorNote(start.notes, tShared))
  }, [startBlock, tShared])
  // Study-room membership (spec 08 file 13, AMB-1304). The locked screen renders
  // five elements and nothing else, so the control that changes membership lives
  // here on the page and the locked screen only shows the chip and the notices.
  // The record is the room screen's to write: it holds a seat only while a live room screen says
  // so, and a stale or code-less flag reads as no room (so this page never names one it is not in).
  const { room, writeRoom } = useRoomMembership()
  const roomId = roomIdForSession(room, Date.now())
  const [quick, setQuick] = useState<QuickExit>(QUICK_EXIT_OFF)

  // The quick-exit cover is a modal takeover: it exists to hide the session from whoever walks past,
  // so a screen reader must not be able to walk the page behind it either. `useModalOverlay` takes
  // the scroll lock and the inert background, `FocusTrap` keeps the keyboard on its one control.
  const quickExitRef = useRef<HTMLElement | null>(null)
  useModalOverlay(quickExitRef, quick.active)
  // Quick exit key (AMB-2202): Ctrl+Shift+X works in every mode.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'x') setQuick(quickExit())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const sessionTitle = (raw: string | null | undefined): string => {
    const c = titleFor('screen', raw ?? null, privacy)
    // The last fallback is a catalog key, not a literal: with no task named this label is what an
    // Arabic screen was printing in English ("FOCUS SESSION"), because a hardcoded default is the
    // one string a full translation pass never reaches.
    return (
      c.title ?? (c.labelKey !== null ? tShared(c.labelKey) : tShared('focus.shared.titleHidden'))
    )
  }

  // ── friction gate state ──
  const [gate, setGate] = useState<FrictionGate | null>(null)
  const [reflectionText, setReflectionText] = useState('')
  const gateStartedAt = useRef<number>(0)

  // ── Max Focus query & status ──
  const maxLock = useQuery<{ ok: boolean; lock: FocusLockData }>({
    queryKey: ['focus-max-lock'],
    queryFn: () => apiGet('/api/focus/max'),
    refetchInterval: (query) => (query.state.data?.lock?.active ? 2000 : 10000),
  })

  const allowlists = useQuery<{ ok: boolean; allowlists: AllowlistPreset[] }>({
    queryKey: ['focus-allowlists'],
    queryFn: () => apiGet('/api/focus/allowlists'),
  })

  const bridge = useQuery<BridgeInfo>({
    queryKey: ['focus-bridge'],
    queryFn: () => apiGet('/api/focus/bridge'),
  })

  const activeLock = maxLock.data?.lock
  const isMaxFocusActive = Boolean(activeLock?.active && activeLock?.mode === 'max')

  // Honest leak counting via Page Visibility. The count lives on the timer, not on this page, so
  // the immersive scene screen counts into the same number and a reload does not start at zero.
  // A break is time off, so only a focus block counts: `timer.focusing` is false while breaking.
  const countsLeaks = leakCounts(timer.state)
  useEffect(() => {
    if (!countsLeaks) return
    const onVisibility = () => {
      if (document.hidden) timer.addLeak()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [countsLeaks, timer])

  /**
   * End the block the app is running. The timer settles the one session (minutes, leaks, XP), so
   * an end from this page and an end from the immersive screen write the same row; `keepElapsed`
   * false is the "end" that leaves the elapsed time out of the record.
   */
  const endSession = useCallback(
    async (completed: boolean, _leakCount: number, keepElapsed = true) => {
      if (!running) return
      await timer.end({ completed, keepElapsed })
      setGate(null)
      setReflectionText('')
      void qc.invalidateQueries({ queryKey: queryKeys.focus })
      void qc.invalidateQueries({ queryKey: ['focus-max-lock'] })
    },
    [running, timer, qc],
  )

  useEffect(() => {
    if (!gate) return
    const t = setInterval(() => {
      setGate((g) => (g ? tickGate(g, { type: 'tick' }) : g))
    }, 1000)
    return () => clearInterval(t)
  }, [gate])

  const planQuery = useQuery<{ blocks: PlanBlockRow[] }>({
    queryKey: ['focus-plan'],
    queryFn: () => {
      const day = localDayKey(new Date())
      return apiGet<{ blocks: PlanBlockRow[] }>('/api/planner/blocks', { from: day, to: day })
    },
    refetchInterval: planRefreshIntervalMs(),
  })
  // F17: a change made elsewhere is applied to the strip quietly and reported once, in the wrap-up.
  const planRows = usePlanRows(planQuery.data?.blocks, isMaxFocusActive, task)
  const plan = focusPlan(planRows.rows, new Date().toISOString())
  const planChanged =
    planRows.changed ||
    (planAtStart.current !== null &&
      planAtStart.current !== planSignature(planQuery.data?.blocks ?? []))

  // The start the lifecycle asks for. It goes to the one timer, which creates the server session
  // and keeps the block on this device, so the immersive screen opens on the same block (F2: the
  // timer, the record and the summary carry one length).
  // The max pre-commit checklist is a commitment made on screen, and it is recorded: the max start
  // sends the ticks with the session, into the column the standard start has written since #2311.

  // The press and the server answer are not the same moment: the block only shows as running once
  // the session row exists, so the button has to say it is starting until then, and a second press
  // in that gap must not send a second POST.
  const startLatch = useRef(createStartLatch())
  const [startPending, setStartPending] = useState(false)
  const startSession = {
    mutate: (start: {
      plannedMinutes: number
      task?: string
      protocol?: Record<string, boolean>
    }) => {
      if (!startLatch.current.tryEnter()) return
      setStartPending(true)
      planAtStart.current = planSignature(planQuery.data?.blocks ?? [])
      const minutes = Math.max(1, Math.min(180, Math.round(start.plannedMinutes)))
      void timer
        .start({
          plannedMinutes: minutes,
          type: minutes <= 25 ? 'pomodoro' : minutes <= 50 ? 'deep' : 'custom',
          task: start.task ?? null,
        })
        .catch((err: unknown) => reportWriteFailure(err, 'failure.what.focusSession'))
        .finally(() => {
          startLatch.current.leave()
          setStartPending(false)
        })
    },
    isPending: startPending,
  }

  // F1: the page has one start control, the block card, and it presses the lifecycle's own begin so
  // every session has its controller behind it (the record, the wrap-up and the block mark all live
  // there). The card shows the pending state the lifecycle reports back, so a refused start does not
  // leave a button saying "Starting" for ever.
  const beginRef = useRef<FocusLifecycleStartHandle | null>(null)
  const [beginPending, setBeginPending] = useState(false)

  // ── Max Focus Mutations ──
  const startMaxSessionMutation = useMutation({
    mutationFn: async () => {
      // Mobile presentation: fullscreen + keep-screen-awake for the session, given back when the
      // start fails so a refused start leaves nothing fullscreen behind.
      return holdPresentationWhile(requestFocusPresentation, releaseFocusPresentation, async () => {
        const res = await apiSend<{ ok: boolean; session: FocusSession; lock: FocusLockData }>(
          '/api/focus/max',
          'POST',
          {
            minutes: maxMinutes,
            allowlistId: selectedPresetId,
            extraDomains: extraDomains.length > 0 ? extraDomains : undefined,
            extraApps: extraApps.length > 0 ? extraApps : undefined,
            task: maxTask.trim() || undefined,
            // #6251: the ticks this card collected, recorded on the session row the way the
            // standard start records them (#2311). Every id is written, so a start with nothing
            // ticked records five falses rather than an empty object.
            protocol: Object.fromEntries(
              phoneProtocolChecklist.map((item) => [item.id, protocol[item.id] === true]),
            ),
          },
        )

        // Invoke native Windows watchdog if on Tauri
        if (isTauriDesktop) {
          try {
            const { invoke } = await import('@tauri-apps/api/core')
            const nativeToken = bridge.data?.pairingToken ?? ''
            await invoke('focus_lock_apply', {
              payload: {
                ends_at: res.lock.endsAt,
                apps: res.lock.allowlist.apps,
                domains: res.lock.allowlist.domains,
                token: nativeToken,
                strict: false,
              },
            })
            rememberNativeLockToken(nativeToken)
          } catch (err) {
            console.warn('Native focus watchdog apply note:', err)
          }
        }
        return res
      })
    },
    onSuccess: (res) => {
      // The lock created the session server-side; the one timer takes it over so the countdown,
      // the immersive screen and the record are the same block instead of a second one.
      if (res?.session) {
        timer.adopt({
          sessionId: res.session.id,
          plannedMinutes: res.session.plannedMinutes,
          task: res.session.task,
          startedAt: res.session.startedAt,
        })
      }
      toast({
        title: tShared('focPhone.max.engaged'),
        description: tShared('focPhone.max.engagedBody', { minutes: maxMinutes }),
        tone: 'success',
      })
      void qc.invalidateQueries({ queryKey: ['focus-max-lock'] })
      void qc.invalidateQueries({ queryKey: queryKeys.focus })
    },
    onError: (err: Error) => {
      toast({ title: writeFailureText(err, 'failure.what.change'), tone: 'danger' })
    },
  })

  // M2-18: the early-exit arc (request → 60s cooldown → PIN-confirmed exit)
  // lives in <MaxFocusExitGate> — PIN setup, PIN entry and the mandatory
  // reason are its internals. The page only refetches on change and releases
  // the native watchdog once a confirmed exit actually lands.
  const exitGateChanged = useCallback(() => {
    void qc.invalidateQueries({ queryKey: ['focus-max-lock'] })
    void qc.invalidateQueries({ queryKey: queryKeys.focus })
  }, [qc])

  const exitGateExited = useCallback(() => {
    void releaseFocusPresentation()
    if (isTauriDesktop) {
      void (async () => {
        try {
          const { invoke } = await import('@tauri-apps/api/core')
          // The native lock releases only for the token it was applied with, which can differ
          // from the current pairing token after a rotation.
          await invoke('focus_lock_release', {
            token: nativeReleaseToken(bridge.data?.pairingToken ?? ''),
          })
          forgetNativeLockToken()
        } catch {
          /* native bridge optional — the server already ended the session */
        }
      })()
    }
  }, [bridge.data?.pairingToken])

  const armGate = (trigger: FrictionTrigger) => {
    if (!session) return
    setReflectionText('')
    gateStartedAt.current = Date.now()
    setGate(
      createFrictionGate(trigger, {
        session: {
          plannedMinutes: session.plannedMinutes,
          task: task || undefined,
          startedAt: session.startedAt,
        },
      }),
    )
  }

  const finishGate = async (proceeded: boolean) => {
    if (!gate) return
    const trigger = gate.state.trigger
    const reflection = proceeded ? reflectionText.trim() : undefined
    const delaySec = Math.round((Date.now() - gateStartedAt.current) / 1000)
    setGate(
      proceeded
        ? tickGate(gate, { type: 'reflect', text: reflectionText })
        : tickGate(gate, { type: 'abort' }),
    )
    try {
      await apiSend('/api/friction', 'POST', {
        trigger,
        proceeded,
        reflection,
        sessionId: session !== null && session.id > 0 ? session.id : undefined,
        delaySec,
      })
    } catch {
      /* best-effort */
    }
    if (proceeded) {
      setTimeout(() => setGate(null), 600)
    } else {
      await endSession(false, leaks)
    }
  }

  const history = useQuery({
    queryKey: queryKeys.focus,
    queryFn: () => apiGet<{ sessions: FocusSession[]; running: FocusSession | null }>('/api/focus'),
  })
  const detox = useQuery({
    queryKey: ['detox'],
    queryFn: () => apiGet<DetoxState>('/api/onboarding/detox'),
  })

  const detoxStep = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.focusSession'),
    mutationFn: (step: string) =>
      apiSend<{ state: Record<string, boolean> }>('/api/onboarding/detox', 'POST', {
        step,
        done: true,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['detox'] }),
  })

  const addDomain = () => {
    const trimmed = newDomain.trim().toLowerCase()
    if (!trimmed) return
    if (!extraDomains.includes(trimmed)) {
      setExtraDomains((prev) => [...prev, trimmed])
    }
    setNewDomain('')
  }

  const addApp = () => {
    const trimmed = newApp.trim()
    if (!trimmed) return
    if (!extraApps.includes(trimmed)) {
      setExtraApps((prev) => [...prev, trimmed])
    }
    setNewApp('')
  }

  const copyToken = async () => {
    if (!bridge.data?.pairingToken) return
    // Say "copied" only when it really was (spec 25/12 PLAT-173 rule 2).
    if (!(await copyToClipboard(bridge.data.pairingToken))) return
    setCopiedToken(true)
    setTimeout(() => setCopiedToken(false), 2000)
  }

  // M2-16: resolved allowlist preview (defaults + preset + extras) — what
  // stays reachable once the lock engages; everything else is blocked.
  const precheckDomains = Array.from(
    new Set(
      [
        ...DEFAULT_ALLOWED_DOMAINS,
        ...(allowlists.data?.allowlists.find((p) => p.id === selectedPresetId)?.domains ?? []),
        ...extraDomains,
      ]
        .map(normalizeDomain)
        .filter(Boolean),
    ),
  )
  const precheckApps = Array.from(
    new Set(
      [
        ...(allowlists.data?.allowlists.find((p) => p.id === selectedPresetId)?.apps ?? []),
        ...extraApps,
      ]
        .map(normalizeExeName)
        .filter(Boolean),
    ),
  )

  // GSAP count-up (per-page motion mandate): the honest leak counter ticks up
  // when a tab switch is caught. The hook rewrites textContent in a client
  // effect — SSR and the integration tests keep the static final number.
  const leaksCountRef = useGsapCountUp(leaks)

  // Display-only aggregates for the session history panel — pure reductions
  // over the already-fetched list, no data logic touched.
  const sessions = history.data?.sessions ?? []
  // A first visit is not a dashboard: with no block planned, no session run and none running, the
  // page is the one card that starts a block. The history, the reports and the rest arrive once
  // there is something to report on.
  // A failed read is not a first visit: with the plan or the history read failing, the panels below
  // are the only place that failure can be said, and hiding them hid the failure too.
  const firstVisit =
    sessions.length === 0 &&
    planRows.rows.length === 0 &&
    session === null &&
    !history.isError &&
    !planQuery.isError
  const totalMinutes = sessions.reduce((n, s) => n + (s.actualMinutes ?? s.plannedMinutes), 0)
  const completedSessions = sessions.filter((s) => s.completed).length
  const totalLeaks = sessions.reduce((n, s) => n + s.leaks, 0)
  const avgMinutes = sessions.length > 0 ? Math.round(totalMinutes / sessions.length) : 0

  // A block that is waiting to start owns the length: the card starts the same session the block
  // would, so it does not offer a second answer beside it (`FocusBlockCard.blockMinutes`).
  const waitingBlockMinutes = plan.current
    ? Math.max(
        1,
        Math.round(
          (new Date(plan.current.endsAt).getTime() - new Date(plan.current.startsAt).getTime()) /
            60_000,
        ),
      )
    : null

  // The card's button starts the block at the block's length, so the block also owns the honest end
  // time it can show. Nothing planned means no end time, because the length is still the person's.
  const waitingBlockEndsAt = plan.current
    ? formatMoment(plan.current.endsAt, locale ?? currentAppLocale(), 'time', {
        format: { hour: 'numeric', minute: '2-digit' },
      })
    : null

  return (
    <MotionSurface id="focus.page" as="div" className="flex flex-col gap-5">
      <PageHeader
        icon={<Timer className="h-6 w-6 text-indigo-400" />}
        title={tShared(mode === 'max' ? 'focPhone.page.titleMax' : 'focPhone.page.title')}
        actions={
          mode === 'max' ? (
            <Link
              href="/focus"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm text-neutral-600 hover:bg-neutral-100 dark:text-secondary dark:hover:bg-neutral-800"
            >
              {tShared('focPhone.page.tabStandard')}
            </Link>
          ) : (
            <Link
              href="/focus/max"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm text-neutral-600 hover:bg-neutral-100 dark:text-secondary dark:hover:bg-neutral-800"
            >
              <Shield className="h-3.5 w-3.5" />
              {tShared('focPhone.page.tabMax')}
              {isMaxFocusActive && (
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </Link>
          )
        }
      />
      {/* One line under the tabs that says what the open tab does, so a first-time reader knows
          which mode they are in before they press anything. */}
      <p className="max-w-[60ch] text-sm text-secondary" data-focus-tab-hint>
        {tShared(activeTab === 'max' ? 'focPhone.page.hintMax' : 'focPhone.page.hintStandard')}
      </p>
      {/* Direction 1, "One block" (docs/renders/focus-directions.md): one card that says what the
          page is for, takes the one thing being worked on, and starts it. It stays the page's one
          surface while the block runs: the locked screen renders inside it, so the clock never
          leaves the page and there is no second card to hand over to. */}
      {activeTab === 'standard' && (
        <FocusBlockCard
          minutes={waitingBlockMinutes ?? minutes}
          onMinutes={setMinutes}
          blockMinutes={waitingBlockMinutes}
          endsAt={waitingBlockEndsAt}
          task={task}
          onTask={setTask}
          onStart={() => beginRef.current?.begin()}
          starting={beginPending}
          locale={locale}
          running={
            session === null
              ? null
              : {
                  session,
                  secondsLeft,
                  phase: lifecyclePhase,
                  room,
                  onEnd: (keepTime: boolean) => void endSession(false, leaks, keepTime),
                }
          }
        />
      )}

      {/* F20: the draft state's "Study with someone" action. It renders only while nothing is
          running - a pairing is an invitation to start together, not a second clock - and the card
          owns its own poll, so nothing here holds pairing state. */}
      {activeTab === 'standard' && session === null && <StudyWithSomeone />}

      {/* Today's plan (AMB-1800): the block a person already planned is the next thing they
          would act on, so it sits under the card that starts one instead of behind the
          disclosure. Hidden on a shared screen, which is what that setting promises. */}
      {!sharedOn && (
        <>
          <FocusPlanStrip
            plan={plan}
            t={tShared}
            locale={activeLocale}
            numerals={numeralsPref}
            planChanged={planChanged && session !== null}
            onStart={(view) => {
              const start = startFromBlock(view)
              setMinutes(start.plannedMinutes)
              setTask(start.taskLabel)
              setPlanNote(planFloorNote(start.notes, tShared))
            }}
          />
          {/* F18: one line when the day has no block, from the person's own history. */}
          <FocusPlanSuggestion
            t={tShared}
            userScope="me"
            dayHasAnyBlock={planRows.rows.length > 0}
            onAccept={(fill) => {
              setMinutes(fill.minutes)
              setTask(fill.task)
            }}
          />
        </>
      )}

      {planNote !== null && (
        <p className="text-xs text-tertiary" data-testid="focus-plan-note">
          {planNote}
        </p>
      )}

      {/* The immersive scene plays here during a block and can be turned off (AMB-046). Idle, the
          same panel lives in the Scene sheet with the rest of the scene settings: two copies of it
          on one screen was one of the things that made this page hard to read. */}
      {session !== null && (
        <ImmersiveFocusScene
          running
          inRoom={room.inRoom}
          onLeaveRoom={() => writeRoom(leaveRoom())}
        />
      )}

      {/* F22: the tab that was resumed says the session moved, once (AMB-2902 rule 5). */}
      <MovedSessionNotice locale={locale ?? currentAppLocale()} />

      {/* The session lifecycle used to be mounted inside the page's "Everything else" disclosure,
          which meant the break bar, the wrap-up and the restore offer were only reachable by opening
          a shut panel during a block. It belongs where the block is: under the card, always mounted,
          with the card's own clock above it (the bar adds break and discard next to that clock). */}
      {activeTab === 'standard' && (
        <>
          {lifecyclePhase === 'draft' && (
            <p className="label" data-testid="focus-summary-label">
              {tShared('focus.summary.title')}
            </p>
          )}
          {/* Session lifecycle (AMB-2700/2701/2500/1600/1601/2706):
          start summary -> countdown -> running (breaks) -> wrap-up.
          It layers around the legacy session: starting fires the
          legacy /api/focus start too, and the legacy timer ending
          finishes the lifecycle (record + wrap-up). */}
          <FocusLifecycle
            startHandle={beginRef}
            onStartingChange={setBeginPending}
            minutes={minutes}
            task={task}
            habitId={habitId}
            locale={locale}
            legacyRunning={running}
            enginePhase={timer.state.phase}
            // F22: a claimed move continues on this device's own clock, positioned where the other
            // device stopped. No server row: the record for this session is written when it ends.
            onResumeMoved={(input) => timer.startAt(input)}
            onTask={setTask}
            hideTaskField
            onRequestLegacyStart={(draft) =>
              startSession.mutate({
                plannedMinutes: draft.plannedMinutes,
                task: draft.taskLabel,
              })
            }
            onRequestLegacyEnd={() => void endSession(false, leaks)}
            onExtendLegacyTimer={(ms) => {
              // A break moves the end of the same block the immersive screen shows (AMB-1702).
              const minutes = Math.max(1, Math.round(ms / 60_000))
              const result = timer.extend(minutes)
              if (!result.ok) toast({ title: 'That break could not be added', tone: 'danger' })
            }}
            onPhaseChange={setLifecyclePhase}
            onDraftChange={(draft) => {
              setDraftMinutes(draft.plannedMinutes)
              // One length (F2): the draft is what the start reads, so a length typed in the
              // summary is the length the card's chips show above it.
              setMinutes((m) => (m === draft.plannedMinutes ? m : draft.plannedMinutes))
            }}
            planChanged={planChanged}
            planLoading={planQuery.isPending || (blockId !== null && blockQuery.isPending)}
            block={startBlock}
            subject={subject}
            inRoom={room.inRoom}
            roomId={roomId}
            lockRunning={isMaxFocusActive}
            lockStrict={isMaxFocusActive}
            onLeaveRoom={() => writeRoom(leaveRoom())}
          />

          {quick.active && (
            <FocusTrap
              active
              nodeRef={quickExitRef}
              role="dialog"
              aria-modal="true"
              aria-label={tShared('focus.shared.quickExitRunning')}
              className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-neutral-100 dark:bg-neutral-900"
            >
              <p className="label">{tShared('focus.shared.quickExitRunning')}</p>
              <Button variant="ghost" onClick={() => setQuick((q) => returnFromQuickExit(q, true))}>
                {tShared('focus.shared.quickExitBack')}
              </Button>
            </FocusTrap>
          )}

          {running && (
            <MotionSurface id="focus.page" when="view">
              <div className="panel space-y-4 text-center">
                {/* What this block is and where it is playing, stated rather than offered as
                buttons: the two controls that used to sit here read as actions on the block, and
                the view they switched now lives with the rest of the scene in More tools. */}
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="label">{sessionTitle(session?.task)}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs text-tertiary"
                      data-testid="focus-scene-now"
                    >
                      <TreePine className="h-3.5 w-3.5" aria-hidden />
                      {show3DMode
                        ? tShared('focPhone.running.forest3d')
                        : tShared('focPhone.running.calm2d')}
                    </span>
                    <button
                      type="button"
                      className="text-xs font-medium text-secondary underline decoration-neutral-300 underline-offset-4 transition-colors hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 [@media(pointer:coarse)]:min-h-11"
                      onClick={() => setQuick(quickExit())}
                    >
                      {tShared('focus.shared.quickExit')}
                    </button>
                  </div>
                </div>

                {show3DMode && (
                  <div className="w-full h-64 rounded-2xl overflow-hidden border border-emerald-900/30 bg-slate-950">
                    <WorldCanvas
                      viewMode="diorama"
                      timerTheme="tree"
                      progress={
                        session && session.plannedMinutes > 0
                          ? Math.max(
                              0,
                              Math.min(1, 1 - secondsLeft / (session.plannedMinutes * 60)),
                            )
                          : 0
                      }
                    />
                  </div>
                )}

                {/* The block's clock. The test id is the one hook the wiring drive reads, so it
                can prove the scene screen and this page show the same remaining time. */}
                <div data-testid="focus-clock">
                  <FocusClock
                    secondsLeft={secondsLeft}
                    locale={locale}
                    className="text-6xl font-bold tracking-tight"
                  />
                </div>
                <div className="flex items-center justify-center gap-6 text-sm text-tertiary">
                  <span>
                    {tShared('focPhone.running.tabSwitches')}{' '}
                    <span
                      ref={leaksCountRef}
                      className={leaks > 0 ? 'font-semibold text-status-warning-text' : ''}
                    >
                      {leaks}
                    </span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="ghost"
                    className="border border-neutral-200 dark:border-(--hub-border)"
                    onClick={() => armGate('break_focus')}
                  >
                    {tShared('focPhone.running.endEarly')}
                  </Button>
                  <Button
                    variant="ghost"
                    className="border border-amber-500/40 text-status-warning-text"
                    onClick={() => armGate('relapse')}
                  >
                    {tShared('focPhone.running.logRelapse')}
                  </Button>
                </div>
                {/* What both buttons do, said once and in a person's words: the buttons used to
                    name the mechanism ("friction gate") instead of what pressing them does. */}
                <p className="text-xs text-tertiary">{tShared('focPhone.running.gateNote')}</p>
              </div>
            </MotionSurface>
          )}

          {gate && (
            /* The gate is an always-dark ritual surface: scoping the `dark`
           class here flips the mode tokens for its subtree, so token text
           stays readable on the black backdrop in light mode too. */
            <div className="dark fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-6 text-center backdrop-blur">
              {gate.state.phase === 'countdown' && (
                <div className="space-y-4">
                  <p className="text-lg text-secondary">
                    {gate.state.trigger === 'relapse' ? 'Before you go back…' : 'Ending early?'}
                  </p>
                  <div className="text-8xl font-bold tabular-nums">{gate.state.secondsLeft}</div>
                  <p className="max-w-sm text-sm text-tertiary">
                    The gate is not a punishment — it separates the impulse from the action.{' '}
                    {FRICTION_PROMPT.split('.')[0]} in a moment.
                  </p>
                </div>
              )}

              {gate.state.phase === 'breathing' && (
                <div className="space-y-6">
                  <p className="text-lg text-secondary">
                    Breath {gate.state.breathNumber} of 3 — 4-7-8
                  </p>
                  <div
                    ref={breatheRef}
                    data-ambient=""
                    className="breathe mx-auto grid h-40 w-40 place-items-center rounded-full bg-indigo-500/20 text-xl font-semibold text-indigo-200"
                  >
                    {breathLabel(gate.state.cycleSecond ?? 0)}
                  </div>
                </div>
              )}

              {gate.state.phase === 'reflection' && (
                <div className="w-full max-w-md space-y-4">
                  <p className="text-lg font-medium text-secondary">{FRICTION_PROMPT}</p>
                  <textarea
                    className="input min-h-32"
                    placeholder="Write it — a concrete next action inside the app."
                    value={reflectionText}
                    onChange={(e) => setReflectionText(e.target.value)}
                    autoFocus
                  />
                  <div className="flex items-center justify-center gap-3">
                    <Button
                      variant="primary"
                      disabled={reflectionText.trim() === ''}
                      onClick={() => void finishGate(true)}
                    >
                      <CheckCircle2 className="h-4 w-4" /> I will do that instead — proceed
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-tertiary"
                      onClick={() => void finishGate(false)}
                    >
                      <XCircle className="h-4 w-4" /> Abort the session
                    </Button>
                  </div>
                  <p className="text-xs text-tertiary">
                    Proceeding requires a written reflection — that is the whole point.
                  </p>
                </div>
              )}

              {gate.state.phase === 'outcome' && (
                <p className="text-xl text-secondary">
                  {gate.state.outcome === 'proceeded'
                    ? 'Good choice. Resuming…'
                    : 'Session closed. No guilt — fresh start framing.'}
                </p>
              )}
            </div>
          )}
        </>
      )}

      {/* Breaks and tools: the three things a person reaches for before starting, or instead of it.
          They used to be three identical-looking text links with no label over them, and two of them
          leave the page while the third opens a panel here. Each is a tile now, with an icon, under
          a heading that says what the row is, and the two that navigate carry an arrow. */}
      {activeTab === 'standard' && (
        <section className="space-y-2" data-testid="focus-tools">
          <p className="label">{tShared('focPhone.tools.title')}</p>
          <div data-focus-entries className="grid grid-cols-3 gap-2">
            {showBreathing ? (
              <div className="col-span-3">
                <BreathingBreak locale={locale} onClose={() => setShowBreathing(false)} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowBreathing(true)}
                className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-neutral-200 px-1 py-2 text-center text-xs text-secondary transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) dark:border-(--hub-border) dark:hover:bg-(--hub-panel-2)"
              >
                <Wind className="h-4 w-4" aria-hidden />
                {tShared('breathing.title')}
              </button>
            )}
            <Link
              href="/scene"
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-neutral-200 px-1 py-2 text-center text-xs text-secondary transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) dark:border-(--hub-border) dark:hover:bg-(--hub-panel-2)"
            >
              <Sparkles className="h-4 w-4" aria-hidden />
              {tShared('focPhone.draft.immersive')}
              <ArrowUpRight className="h-3 w-3 text-tertiary" aria-hidden />
            </Link>
            <Link
              href="/physiology?view=coherence"
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-neutral-200 px-1 py-2 text-center text-xs text-secondary transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) dark:border-(--hub-border) dark:hover:bg-(--hub-panel-2)"
            >
              <Activity className="h-4 w-4" aria-hidden />
              {tShared('focPhone.draft.pacer')}
              <ArrowUpRight className="h-3 w-3 text-tertiary" aria-hidden />
            </Link>
          </div>
        </section>
      )}

      {/* Everything else, named: the drawer used to say "Everything else on this page" over fifteen
          panels with no order and no sentence saying what any of it was for. The three groups below
          are the same panels, headed and explained; the last block is the device-level tools that
          are configured once and then forgotten. */}
      <details
        hidden={activeTab !== 'standard'}
        data-testid="focus-more"
        className="rounded-xl border border-neutral-200 px-4 py-3 dark:border-(--hub-border)"
      >
        <summary className="cursor-pointer text-sm font-medium text-secondary [@media(pointer:coarse)]:min-h-11">
          {tShared('focPhone.block.more')}
        </summary>
        <p className="mt-1 text-xs text-secondary">{tShared('focPhone.block.moreHint')}</p>
        <div className="mt-4 flex flex-col gap-6">
          <section className="space-y-2" data-testid="focus-group-scene">
            <h3 className="text-sm font-semibold text-strong">{tShared('focPhone.setup.scene')}</h3>
            <p className="text-xs text-secondary">{tShared('focPhone.setup.sceneHint')}</p>
            {/* How the scene plays. It was a chip in the running block's header, where pressing it
            looked like doing something to the block; it is a view of the scene, so it sits here. */}
            <div
              className="inline-flex rounded-lg border border-neutral-200 p-0.5 dark:border-(--hub-border)"
              role="group"
              aria-label={tShared('focPhone.setup.scene')}
              data-testid="focus-scene-view"
            >
              {(
                [
                  [true, 'focPhone.running.forest3d'],
                  [false, 'focPhone.running.calm2d'],
                ] as const
              ).map(([three, key]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={show3DMode === three}
                  onClick={() => setShow3DMode(three)}
                  className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                    show3DMode === three
                      ? 'bg-neutral-100 font-medium text-strong dark:bg-(--hub-panel-2)'
                      : 'text-tertiary hover:text-strong'
                  }`}
                >
                  {tShared(key)}
                </button>
              ))}
            </div>
            <ImmersiveFocusScene
              running={false}
              inRoom={room.inRoom}
              onLeaveRoom={() => writeRoom(leaveRoom())}
            />
            <div className="max-sm:order-2 empty:hidden">
              <FocusScenePanel
                session={session}
                secondsLeft={secondsLeft}
                plannedMinutes={timer.plannedMinutes}
                onExtend={(minutes) => timer.extend(minutes)}
              />
              {/* The scene this device is in, named on the page that runs the block (AMB-046). */}
              <SceneHandoff />
            </div>
          </section>

          <section className="space-y-2" data-testid="focus-group-sound">
            <h3 className="text-sm font-semibold text-strong">{tShared('focPhone.setup.sound')}</h3>
            <p className="text-xs text-secondary">{tShared('focPhone.setup.soundHint')}</p>
            <div className="max-sm:order-2 empty:hidden">
              <MixerPanel />
            </div>
          </section>

          <section className="space-y-2" data-testid="focus-group-rules">
            <h3 className="text-sm font-semibold text-strong">{tShared('focPhone.setup.rules')}</h3>
            <p className="text-xs text-secondary">{tShared('focPhone.setup.rulesHint')}</p>
            {!running && lifecyclePhase === 'draft' && (
              // On a phone the summary's Start is the one control that starts a session, and the
              // task it starts on is the field in this panel: at phone width the panel comes first
              // (#2256). `order-first` only applies under `max-sm`, so the desktop column keeps the
              // summary above the draft exactly as it reads.
              <MotionSurface id="focus.page" when="view" className="max-sm:order-first">
                <div className="panel space-y-4">
                  {subject !== null && (
                    <p className="text-xs text-tertiary" data-testid="focus-subject">
                      {tShared('focBlockStart.subject', { label: subject.label })}
                    </p>
                  )}
                  {blockQuery.isError && (
                    <p
                      role="status"
                      className="text-xs text-tertiary"
                      data-testid="focus-block-failed"
                    >
                      {tShared('focBlockStart.loadFailed')}
                    </p>
                  )}
                  {planNote !== null && (
                    <p className="text-xs text-tertiary" data-testid="focus-plan-note">
                      {planNote}
                    </p>
                  )}
                  {/* S3-32: focus strategies over the standard timer — the
            picker applies the strategy's focus length; countdown
            defaults to the bound task's remaining estimate (S3-80,
            S3-34 binding via the task input below). */}
                  <FocusModePicker
                    today={readerTodayKey()}
                    boundTask={
                      task.trim().length > 0 ? { estimateMs: null, timeSpentOnDay: {} } : null
                    }
                    onApplyMinutes={setMinutes}
                  />

                  <div className="flex items-center justify-between">
                    {/* ETA is quiet info, not a second control. The summary's Start is the one
              control that starts a session (AMB-2700 rule 5, F1); the length above is
              a readout of the preset that pre-filled it, and the summary owns the edit. */}
                    <p className="text-sm text-secondary" aria-live="polite">
                      {finishLine}
                    </p>
                  </div>

                  <div className="rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)">
                    <p className="label mb-2 flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5" /> {tShared('focPhone.protocol.title')}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {phoneProtocolChecklist.map((item) => (
                        <Toggle
                          key={item.id}
                          label={tShared(`focPhone.protocol.${item.id}`)}
                          checked={protocol[item.id] === true}
                          onChange={(checked) => setProtocol((p) => ({ ...p, [item.id]: checked }))}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </MotionSurface>
            )}

            {/* ─── DISTRACTION APPS (F-08③) ───────────────────────────────────── */}
            <MotionSurface id="focus.page" when="view">
              <DistractionAppsPanel />
            </MotionSurface>

            {/* ─── EMERGENCY DIALER (M2-15) ────────────────────────────────────── */}
            <MotionSurface id="focus.page" when="view">
              <EmergencyDialerTile />
            </MotionSurface>
          </section>

          <div className="flex flex-col gap-6 border-t border-neutral-200 pt-5 dark:border-(--hub-border)">
            <div className="max-sm:order-2 empty:hidden">
              {/* Flow readiness (FLR-002): the timer's own minutes in, hand-set sliders labelled as such. */}
              <FlowStatePanel elapsedMinutes={focusElapsedMinutes} />
            </div>

            {/* ─── DEVICE OWNER PROVISIONING (M2-10) ───────────────────────────── */}
            <MotionSurface id="focus.page" when="view">
              <DeviceOwnerPanel />
            </MotionSurface>

            {/* ─── SESSION REPORT CARD (M2-34) ─────────────────────────────────── */}
            <MaxFocusReportCard />

            {/* ─── LONG SESSIONS (C4 lane B: length, overtime, extensions, the split) ── */}
            <MotionSurface id="focus.page" when="view">
              <LongSessionStudio />
            </MotionSurface>
            <MotionSurface id="focus.page" when="view">
              <SessionReportPanel />
            </MotionSurface>
          </div>
        </div>
      </details>

      {activeTab === 'max' && (
        <MotionSurface id="focus.page" when="view">
          <div className="space-y-4">
            {isMaxFocusActive && activeLock ? (
              /* Active Max Focus Screen */
              <div className="panel space-y-6 border-indigo-500/40 bg-gradient-to-b from-indigo-950/20 to-white dark:to-(--hub-panel) p-6 text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-400">
                  <Shield className="h-4 w-4" />
                  {tShared('focPhone.max.active')}
                </div>

                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-strong">
                    {activeLock.task || 'Deep Learning Lockdown'}
                  </h2>
                  <p className="text-sm text-secondary mt-1">
                    Committed until{' '}
                    {formatMoment(new Date(activeLock.endsAt ?? ''), currentAppLocale(), 'time') ??
                      ''}
                  </p>
                </div>

                {/* Allowlist Snapshot Notice */}
                <div className="mx-auto max-w-lg rounded-xl border border-(--glass-border) bg-neutral-100 dark:bg-(--hub-panel-2) p-3.5 text-start text-xs">
                  <div className="font-semibold text-secondary mb-1 flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-indigo-400" />
                    Allowed Destinations:
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <span className="rounded bg-hub-accent/10 px-2 py-0.5 text-ac-text border border-hub-accent/20">
                      All of YouTube (learn & research)
                    </span>
                    {activeLock.allowlist.domains
                      .filter(
                        (d) =>
                          !d.includes('youtube') &&
                          !d.includes('youtu.be') &&
                          !d.includes('ytimg') &&
                          !d.includes('googlevideo'),
                      )
                      .map((d) => (
                        <span
                          key={d}
                          className="rounded border border-(--glass-border) bg-neutral-100 dark:bg-(--hub-panel-2) px-2 py-0.5 text-secondary"
                        >
                          {d}
                        </span>
                      ))}
                    {activeLock.allowlist.apps.map((a) => (
                      <span
                        key={a}
                        className="rounded bg-emerald-500/10 px-2 py-0.5 text-status-success-text border border-emerald-500/30"
                      >
                        {tShared('focus.max.appPrefix', { name: a })}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Early Exit Gate — request, 60s reflection, PIN + reason (M2-18) */}
                <MaxFocusExitGate
                  lock={activeLock}
                  onChanged={exitGateChanged}
                  onExited={exitGateExited}
                />
              </div>
            ) : (
              /* Max Focus Session Configurator */
              <div className="space-y-4">
                <div className="panel space-y-4">
                  <div className="flex items-start gap-3">
                    <IconTile icon={Shield} tone="accent" />
                    <div>
                      <h2 className="text-base font-bold text-strong">
                        {tShared('focus.max.sessionTitle')}
                      </h2>
                      <p className="text-xs text-tertiary mt-0.5">
                        {tShared('focus.max.sessionBody')}
                      </p>
                    </div>
                  </div>

                  {/* Duration Picker */}
                  <div>
                    <label className="label mb-1.5 block">{tShared('focus.max.duration')}</label>
                    <ChipPicker
                      label={tShared('focus.max.duration')}
                      items={MAX_MINUTE_OPTIONS.map((m) => ({
                        value: String(m),
                        label: tShared('focus.max.minutes', { minutes: m }),
                      }))}
                      value={String(maxMinutes)}
                      onChange={(v) => setMaxMinutes(Number(v))}
                    />
                  </div>

                  {/* Task Input */}
                  <div>
                    <label className="label mb-1.5 block">{tShared('focus.max.task')}</label>
                    <input
                      className="input"
                      placeholder={tShared('focus.max.taskPlaceholder')}
                      value={maxTask}
                      onChange={(e) => setMaxTask(e.target.value)}
                    />
                  </div>

                  {/* Allowlist Preset Picker. The list is the read: with it failed, the select
                      used to render with no options, which reads as "you have no presets" rather
                      than as a read that did not land. */}
                  <ReadOutcome
                    state={readResultOf(allowlists)}
                    onRetry={() => void allowlists.refetch()}
                    what={tShared('failure.what.allowlistPresets')}
                  >
                    {(answer) => (
                      <SelectField
                        label={tShared('focus.max.preset')}
                        value={selectedPresetId ?? ''}
                        onChange={(e) =>
                          setSelectedPresetId(e.target.value ? Number(e.target.value) : undefined)
                        }
                      >
                        {answer.allowlists.map((p) => (
                          <option key={p.id} value={p.id}>
                            {tShared('focus.max.presetOption', {
                              name: p.name,
                              domains: p.domains.length,
                              apps: p.apps.length,
                            })}
                            {p.isDefault ? tShared('focus.max.presetDefault') : ''}
                          </option>
                        ))}
                      </SelectField>
                    )}
                  </ReadOutcome>

                  {/* Extra Domains */}
                  <div>
                    <label className="label mb-1.5 block">{tShared('focus.max.extraSites')}</label>
                    <div className="flex gap-2">
                      <input
                        className="input text-xs"
                        placeholder={tShared('focus.max.extraSitesPlaceholder')}
                        value={newDomain}
                        onChange={(e) => setNewDomain(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDomain())}
                      />
                      <Button variant="ghost" className="text-xs" onClick={addDomain}>
                        <Plus className="h-3.5 w-3.5" /> {tShared('focus.max.add')}
                      </Button>
                    </div>
                    {extraDomains.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {extraDomains.map((d) => (
                          <span
                            key={d}
                            className="inline-flex items-center gap-1 rounded border border-(--glass-border) bg-neutral-100 dark:bg-(--hub-panel-2) px-2 py-0.5 text-xs text-secondary"
                          >
                            {d}
                            <IconButton
                              label={`Remove allowed domain ${d}`}
                              onClick={() => setExtraDomains(extraDomains.filter((x) => x !== d))}
                              className="hover:text-danger-text"
                            >
                              <X className="h-3 w-3" />
                            </IconButton>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Extra Apps */}
                  <div>
                    <label className="label mb-1.5 block">{tShared('focus.max.extraApps')}</label>
                    <div className="flex gap-2">
                      <input
                        className="input text-xs"
                        placeholder={tShared('focus.max.extraAppsPlaceholder')}
                        value={newApp}
                        onChange={(e) => setNewApp(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addApp())}
                      />
                      <Button variant="ghost" className="text-xs" onClick={addApp}>
                        <Plus className="h-3.5 w-3.5" /> {tShared('focus.max.add')}
                      </Button>
                    </div>
                    {extraApps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {extraApps.map((a) => (
                          <span
                            key={a}
                            className="inline-flex items-center gap-1 rounded border border-(--glass-border) bg-neutral-100 dark:bg-(--hub-panel-2) px-2 py-0.5 text-xs text-secondary"
                          >
                            {a}
                            <IconButton
                              label={`Remove allowed app ${a}`}
                              onClick={() => setExtraApps(extraApps.filter((x) => x !== a))}
                              className="hover:text-danger-text"
                            >
                              <X className="h-3 w-3" />
                            </IconButton>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pre-session checklist (M2-16): permission audit + what
                      will be blocked + the explicit confirm. */}
                  <MaxFocusPrecheck
                    allowedDomains={precheckDomains}
                    allowedApps={precheckApps}
                    confirmed={precheckConfirmed}
                    onConfirmedChange={setPrecheckConfirmed}
                  />

                  {/* The phone protocol checklist lives here: Max Focus is the mode where the
                      phone is the point, so the pre-commit card is where it is agreed to. A
                      standard start does not send it at all. */}
                  <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) p-3">
                    <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-strong">
                      <Phone className="h-3.5 w-3.5" />
                      {tShared('focPhone.protocol.title')}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {phoneProtocolChecklist.map((item) => (
                        <label key={item.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="h-6 w-6 accent-(--ac-accent) [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                            checked={protocol[item.id] === true}
                            onChange={(e) =>
                              setProtocol((p) => ({ ...p, [item.id]: e.target.checked }))
                            }
                          />
                          <span>{tShared(`focPhone.protocol.${item.id}`)}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Start Button — gated on the explicit confirm, and on the allowlist read.
                      A Max session freezes an allowlist for hours, so starting one while that read
                      has failed would lock a person behind a list they were never shown: the
                      presets cannot be picked and the precheck above can only draw the defaults.
                      The read's own failure, with its retry, is the reason on screen. */}
                  <Button
                    variant="primary"
                    className="w-full py-2.5 text-sm font-bold shadow-lg"
                    disabled={
                      startMaxSessionMutation.isPending || !precheckConfirmed || allowlists.isError
                    }
                    onClick={() => startMaxSessionMutation.mutate()}
                  >
                    <Shield className="h-4 w-4 me-1.5" />
                    {tShared('focPhone.max.engage', { minutes: maxMinutes })}
                  </Button>
                </div>

                {/* Allowlist editor (M2-22): presets CRUD — a preset chosen
                    at start is frozen into the lock snapshot. */}
                {/* What Max Focus allows and what it blocks, behind one disclosure: two panels
                    a person configures once, not two things to read before every session. */}
                <details className="rounded-xl border border-neutral-200 px-4 py-3 dark:border-(--hub-border)">
                  <summary className="cursor-pointer text-xs font-semibold text-secondary">
                    {tShared('focus.max.allowlistSites')}
                  </summary>
                  <div className="mt-3 space-y-3">
                    <MaxFocusAllowlistEditor />

                    {/* Site block list (spec 37): what blocks outside a session. */}
                    <SiteBlockList />
                  </div>
                </details>

                {/* Companion Chrome Extension Bridge Card */}
                <div className="panel space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-strong flex items-center gap-2">
                      <Monitor className="h-4 w-4 text-indigo-400" />
                      {tShared('focus.extension.title')}
                    </div>
                    {bridge.data?.lastHeartbeatAt ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-status-success-text border border-emerald-500/30">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        {tShared('focus.extension.connected')}
                      </span>
                    ) : (
                      <span className="text-tertiary text-xs">
                        {tShared('focus.extension.awaiting')}
                      </span>
                    )}
                  </div>
                  {/* The pairing token below is this read. A failed read left the field showing
                      "loading token" for good, so the desktop lock was neither applied nor
                      released and nothing on screen said why. */}
                  {bridge.isError ? (
                    <LoadFailure
                      error={bridge.error}
                      what="failure.what.maxFocusLock"
                      onRetry={() => void bridge.refetch()}
                    />
                  ) : null}
                  <p className="text-tertiary text-xs leading-relaxed">
                    {tShared('focus.extension.installA')}{' '}
                    <code className="text-secondary bg-neutral-100 dark:bg-(--hub-panel-2) px-1 py-0.5 rounded">
                      apps/extension/dist
                    </code>{' '}
                    {tShared('focus.extension.installB')}
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      readOnly
                      className="input text-xs font-mono"
                      value={bridge.data?.pairingToken ?? tShared('focus.extension.loadingToken')}
                    />
                    <Button variant="ghost" className="shrink-0 text-xs" onClick={copyToken}>
                      <Copy className="h-3.5 w-3.5 me-1" />
                      {copiedToken
                        ? tShared('focus.extension.copied')
                        : tShared('focus.extension.copy')}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </MotionSurface>
      )}

      {/* Nothing to report on yet: on a first visit these panels are five ways of saying the
          same absence, so they wait until there is a block to show. */}
      {!firstVisit && (
        <>
          {/* The plan read feeds the strip above; when it failed the strip drew nothing and this
              panel used to be hidden as a "first visit", so nothing named the read. */}
          {planQuery.isError ? (
            <LoadFailure
              error={planQuery.error}
              what="failure.what.plannedBlock"
              onRetry={() => void planQuery.refetch()}
            />
          ) : null}
          {/* ─── SESSION HISTORY (Shared) ─────────────────────────────────────── */}
          <MotionSurface id="focus.page" when="view">
            <div className="panel space-y-3">
              <SectionHeader
                icon={Timer}
                title={tShared('focus.history.title')}
                count={history.data?.sessions.length}
              />
              {history.isLoading ? (
                <div className="space-y-2" aria-hidden>
                  <Skeleton className="h-12" />
                  <Skeleton className="h-12" />
                  <Skeleton className="h-12" />
                </div>
              ) : history.isError ? (
                <LoadFailure
                  error={history.error}
                  what="failure.what.history"
                  onRetry={() => void history.refetch()}
                />
              ) : sessions.length === 0 ? (
                <EmptyState
                  icon={<Timer className="h-6 w-6" aria-hidden />}
                  title={tShared('focus.history.empty')}
                >
                  {tShared('focus.history.emptyBody')}
                </EmptyState>
              ) : (
                <>
                  <KeyMetricRow
                    columns={4}
                    metrics={[
                      {
                        label: 'Focus minutes',
                        value: String(Math.round(totalMinutes)),
                        hint: 'across all logged sessions',
                      },
                      { label: 'Completed', value: `${completedSessions} of ${sessions.length}` },
                      { label: 'Avg session', value: `${avgMinutes}m` },
                      {
                        label: 'Tab switches',
                        value: String(totalLeaks),
                        hint: 'honest Page Visibility count',
                      },
                    ]}
                  />
                  <SessionHistoryRows
                    sessions={sessions}
                    hideTitles={sharedOn || hideTitleOn}
                    hiddenLabel={tShared('focus.shared.titleHidden')}
                  />
                  <FocusDayTotals
                    sessions={sessions.map((row) => ({
                      id: row.id,
                      startedAt: row.startedAt,
                      minutes: row.actualMinutes ?? row.plannedMinutes,
                    }))}
                  />
                </>
              )}
            </div>
          </MotionSurface>

          {/* ─── MAX FOCUS HISTORY (M2-25) ───────────────────────────────────── */}
          {mode === 'max' && (
            <MotionSurface id="focus.page" when="view">
              <MaxFocusSessionHistory />
            </MotionSurface>
          )}
        </>
      )}

      {/* ─── DETOX WIZARD (One-Time) ──────────────────────────────────────── */}
      {detox.data && !detox.data.done && (
        <MotionSurface id="focus.page" when="view">
          <div className="panel space-y-3">
            <p className="label">
              Dopamine detox wizard — one-time setup (
              {Object.values(detox.data.state).filter(Boolean).length}/10)
            </p>
            <ol className="space-y-2">
              {detox.data.steps.map((s, i) => {
                const done = detox.data.state[s.id] === true
                return (
                  <li
                    key={s.id}
                    className={`flex items-start gap-3 rounded-lg p-2 ${done ? 'opacity-50' : ''}`}
                  >
                    <span className="mt-0.5 text-xs text-tertiary">{i + 1}.</span>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
                        {s.label}
                      </p>
                      <p className="text-xs text-tertiary">{s.detail}</p>
                    </div>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-status-success-text" />
                    ) : (
                      <Button
                        variant="ghost"
                        className="text-xs"
                        onClick={() => detoxStep.mutate(s.id)}
                      >
                        {tShared('motivation.goal.done')}
                      </Button>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        </MotionSurface>
      )}
    </MotionSurface>
  )
}

/**
 * Session history rows (presentation only — the parent owns the data). Rows
 * reveal on scroll via {@link useGsapReveal} (motionOK-gated, stagger-capped;
 * the panel itself is owned by the framer `Reveal` at the call site — one
 * animation owner per element). Extracted as a component so the reveal hook
 * mounts exactly when rows exist.
 */
function SessionHistoryRows({
  sessions,
  hideTitles,
  hiddenLabel,
}: {
  sessions: FocusSession[]
  hideTitles: boolean
  hiddenLabel: string
}) {
  const listRef = useGsapReveal<HTMLUListElement>({ stagger: 0.04 })
  return (
    <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)" ref={listRef}>
      {sessions.map((s) => (
        <li key={s.id} className="flex items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-neutral-700 dark:text-neutral-200 flex items-center gap-2">
              {s.mode === 'max' && (
                <span className="rounded bg-hub-accent/10 px-1.5 py-0.5 text-xs font-bold text-ac-text border border-hub-accent/20">
                  MAX
                </span>
              )}
              {hideTitles ? hiddenLabel : (s.task ?? 'Focus session')}
            </p>
            <p className="text-xs text-tertiary">
              {formatMoment(new Date(s.startedAt), currentAppLocale(), 'date-time') ?? ''} · planned{' '}
              {s.plannedMinutes}m{s.actualMinutes != null ? ` · actual ${s.actualMinutes}m` : ''}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-xs">
            <span className={s.leaks > 0 ? 'text-status-warning-text' : 'text-tertiary'}>
              {s.leaks} leaks
            </span>
            <span className={s.completed ? 'text-status-success-text' : 'text-tertiary'}>
              {s.completed ? 'completed' : 'ended early'}
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** The route. `/focus/max` renders the same screen in its max mode (see `app/focus/max/page.tsx`). */
export default function FocusPage() {
  return <FocusScreen />
}
