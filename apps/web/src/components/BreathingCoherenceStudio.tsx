'use client'

import { formatAppElapsed, formatAppNumber, formatAppPercent } from '@/lib/format'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Activity,
  CheckCircle2,
  ChevronRight,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react'
import { IconButton } from '@/ui'
import { type BreathingProtocol } from '@learning-hub/core/coherence'
import { type CompletedPrimingSession } from '@learning-hub/core/coherence/priming'

import { hapticLight, hapticMedium } from '../platform/haptics'
import { getSharedAudioContext } from '../lib/audio-graph'
import { cx } from '../ui/cx'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/components/lane-catalogs/s61-coherence-studio'
import {
  BREATHING_PROTOCOLS,
  evaluateBreathCycle,
} from '@learning-hub/core/coherence/coherence.schema'

export interface BreathingCoherenceStudioProps {
  onNavigateToReview?: () => void
  initialProtocol?: BreathingProtocol
  targetDurationSeconds?: number
  /**
   * Called with whether the pacer is running, whenever that changes. The page draws the HUD's
   * "pacer active" state from it, so the HUD follows the session the studio actually runs instead of
   * the studio being on screen.
   */
  onRunningChange?: (running: boolean) => void
  /**
   * Called once, when the pacer reaches the planned end of a session, with the only facts the pacer
   * can vouch for: the protocol it ran, the plan it was set to, the seconds it actually ran, the
   * breath cycles it completed at that cadence, the taps the person entered, and when the session
   * started and ended. The host writes it down (`usePrimingRecord` posts it to
   * `/api/physio/priming`); nothing about the heart is in the payload, because the studio reads no
   * pulse signal. A paused, reset or abandoned session calls nothing: a record means a session that
   * finished.
   */
  onSessionComplete?: (session: CompletedPrimingSession) => void
  /**
   * What the host did with the session it was handed, so the completion banner can say it: `saving`
   * while the write is in flight, `saved` once it landed, `failed` when it did not. `idle` draws
   * nothing, and a host that records nothing leaves it out.
   */
  recordState?: 'idle' | 'saving' | 'saved' | 'failed'
  className?: string
}

export function BreathingCoherenceStudio({
  onNavigateToReview,
  initialProtocol = 'resonance_0_1hz',
  targetDurationSeconds = 120, // 2 minutes default pre-study priming
  onRunningChange,
  onSessionComplete,
  recordState = 'idle',
  className,
}: BreathingCoherenceStudioProps) {
  const { t } = useAppTranslator()
  const [protocol, setProtocol] = useState<BreathingProtocol>(initialProtocol)
  const [isRunning, setIsRunning] = useState(false)
  // One report per change, wherever the change came from (start, pause, reset, completion).
  useEffect(() => {
    onRunningChange?.(isRunning)
  }, [isRunning, onRunningChange])
  const [isCompleted, setIsCompleted] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [isFullScreen, setIsFullScreen] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)
  // The animation loop reads and writes the elapsed time every frame. It lives in a ref as well as
  // in state so the effect can start from it without depending on it: with `elapsedMs` in the
  // dependency array, each frame's `setElapsedMs` re-rendered the studio, the effect tore down and
  // re-armed `requestAnimationFrame`, and the loop was rebuilt on every frame instead of being
  // armed once when the session starts (#2205).
  const elapsedMsRef = useRef(0)
  const setElapsed = useCallback((ms: number) => {
    elapsedMsRef.current = ms
    setElapsedMs(ms)
  }, [])

  // Taps are the only input a person gives beyond following the pacer, so they are counted and
  // kept as intervals — never converted into a figure about the heart.
  const [pulseIbis, setPulseIbis] = useState<number[]>([])
  const [lastTapTime, setLastTapTime] = useState<number | null>(null)
  // The animation loop's closure cannot read the tap state (it does not depend on it), and a
  // completion report needs the count at the instant the session ended. The ref is the same number
  // the tiles read, kept where the loop can see it.
  const tapsRef = useRef(0)

  const containerRef = useRef<HTMLDivElement>(null)
  const animationFrameRef = useRef<number | null>(null)
  const startTimeRef = useRef<number | null>(null)
  const previousPhaseRef = useRef<string | null>(null)
  // When this session began (wall clock, first start from zero). A pause and resume keeps it; a
  // reset or a repeat clears it, because that is a new session.
  const sessionStartedAtRef = useRef<number | null>(null)
  // The completion handler lives in a ref: the frame loop must not be re-armed when the host
  // re-renders with a new callback identity (#2205 is the same trap for `elapsedMs`).
  const onSessionCompleteRef = useRef(onSessionComplete)
  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete
  }, [onSessionComplete])
  // The start instant already reported, so a session writes one row even if the loop and a re-render
  // both reach the completion branch.
  const reportedStartRef = useRef<number | null>(null)

  const cycleState = evaluateBreathCycle(protocol, elapsedMs)

  // Play gentle singing bowl bell tone on phase transition
  const playPhaseChime = useCallback(
    async (phase: string) => {
      if (!soundEnabled) return
      try {
        const ctx = await getSharedAudioContext()
        const now = ctx.currentTime

        // Gentle bowl frequencies: Inhale = 432 Hz, Hold = 528 Hz, Exhale = 360 Hz, Pause = 288 Hz
        const freqMap: Record<string, number> = {
          inhale: 432,
          hold: 528,
          exhale: 360,
          pause: 288,
        }
        const freq = freqMap[phase] ?? 432

        const osc = ctx.createOscillator()
        const gain = ctx.createGain()

        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now)

        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2)

        osc.connect(gain)
        gain.connect(ctx.destination)

        osc.start(now)
        osc.stop(now + 1.25)
      } catch {
        // Fallback or audio not allowed yet
      }
    },
    [soundEnabled],
  )

  // Animation frame loop
  useEffect(() => {
    if (!isRunning) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = null
      }
      return
    }

    startTimeRef.current = Date.now() - elapsedMsRef.current
    // The protocol's own cycle length, read here because the loop's closure must not depend on the
    // render-time value: the effect re-runs when the protocol changes, which is the only time it moves.
    const loopConfig = BREATHING_PROTOCOLS[protocol]
    const cycleMs =
      loopConfig.inhaleMs + loopConfig.holdMs + loopConfig.exhaleMs + loopConfig.pauseMs
    // The first start of a session fixes its start instant; a resume keeps the one it had.
    if (sessionStartedAtRef.current === null)
      sessionStartedAtRef.current = Date.now() - elapsedMsRef.current

    const tick = () => {
      const now = Date.now()
      const currentElapsed = now - (startTimeRef.current ?? now)
      elapsedMsRef.current = currentElapsed
      setElapsedMs(currentElapsed)

      const state = evaluateBreathCycle(protocol, currentElapsed)
      if (state.phase !== previousPhaseRef.current) {
        previousPhaseRef.current = state.phase
        void playPhaseChime(state.phase)
        void hapticLight()
      }

      // Check session completion
      if (currentElapsed >= targetDurationSeconds * 1000) {
        setIsRunning(false)
        setIsCompleted(true)
        void hapticMedium()
        // Hand the host what the session can vouch for, once. The loop has already stopped (it
        // returns without arming another frame), and `reportedStartRef` keeps a re-render from
        // reporting the same session twice.
        const startedAt = sessionStartedAtRef.current ?? Date.now() - currentElapsed
        if (onSessionCompleteRef.current && reportedStartRef.current !== startedAt) {
          reportedStartRef.current = startedAt
          onSessionCompleteRef.current({
            protocol,
            plannedSeconds: targetDurationSeconds,
            practicedSeconds: Math.round(currentElapsed / 1000),
            completedCycles: Math.floor(currentElapsed / cycleMs),
            taps: tapsRef.current,
            startedAt: new Date(startedAt).toISOString(),
            endedAt: new Date(startedAt + currentElapsed).toISOString(),
          })
        }
        return
      }

      animationFrameRef.current = requestAnimationFrame(tick)
    }

    animationFrameRef.current = requestAnimationFrame(tick)
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
        // Cleared so the branch above does not cancel the same frame a second time when the
        // effect re-runs for `isRunning === false`.
        animationFrameRef.current = null
      }
    }
  }, [isRunning, protocol, targetDurationSeconds, playPhaseChime])

  // Tap Pulse Handler (manual beat input to calibrate live coherence)
  const handlePulseTap = () => {
    const now = Date.now()
    void hapticLight()

    if (lastTapTime !== null) {
      const ibi = now - lastTapTime
      if (ibi >= 350 && ibi <= 1800) {
        setPulseIbis((prev) => [...prev.slice(-49), ibi])
        tapsRef.current += 1
      }
    }
    setLastTapTime(now)
  }

  const toggleRun = () => {
    if (isCompleted) {
      // A repeat is a new session: it starts at zero with a fresh start instant and no taps.
      setElapsed(0)
      setIsCompleted(false)
      setIsRunning(true)
      sessionStartedAtRef.current = null
      reportedStartRef.current = null
      tapsRef.current = 0
      setPulseIbis([])
      setLastTapTime(null)
    } else {
      setIsRunning((prev) => !prev)
    }
  }

  const resetSession = () => {
    setIsRunning(false)
    setIsCompleted(false)
    setElapsed(0)
    previousPhaseRef.current = null
    sessionStartedAtRef.current = null
    reportedStartRef.current = null
  }

  // Leaving the browser's own fullscreen with Esc or the system gesture has to
  // take the overlay with it.
  useEffect(() => {
    const onFullscreenChange = () =>
      setIsFullScreen(document.fullscreenElement === containerRef.current)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  const toggleFullScreen = () => {
    const el = containerRef.current
    if (!el) return
    if (isFullScreen) {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
      setIsFullScreen(false)
      return
    }
    // The overlay classes are what fill the screen; the browser's fullscreen is
    // the bonus where it exists. iPhone Safari has none, and the old code only
    // flipped the state on success, so the button did nothing there at all.
    setIsFullScreen(true)
    if (typeof el.requestFullscreen === 'function') {
      void el.requestFullscreen().catch(() => undefined)
    }
  }

  const totalProgress = Math.min(1.0, elapsedMs / (targetDurationSeconds * 1000))
  const protocolConfig = BREATHING_PROTOCOLS[protocol]
  const cycleMs =
    protocolConfig.inhaleMs +
    protocolConfig.holdMs +
    protocolConfig.exhaleMs +
    protocolConfig.pauseMs
  /** Breath cycles the pacer itself has run: counted, not inferred. */
  const completedCycles = Math.floor(elapsedMs / cycleMs)
  const remainingSeconds = Math.max(0, targetDurationSeconds - Math.floor(elapsedMs / 1000))

  // Visual phase theme colors
  const phaseColors = {
    inhale: {
      text: 'text-status-info-text',
      border: 'border-sky-500/40',
      glow: 'shadow-cyan-500/30',
      gradient: 'from-sky-500/30 via-sky-500/10 to-transparent',
      orbBg: 'bg-gradient-to-tr from-sky-600 via-sky-500 to-emerald-400',
    },
    hold: {
      text: 'text-status-success-text',
      border: 'border-emerald-500/40',
      glow: 'shadow-emerald-500/30',
      gradient: 'from-emerald-500/30 via-emerald-500/10 to-transparent',
      orbBg: 'bg-gradient-to-tr from-emerald-600 via-emerald-500 to-green-400',
    },
    exhale: {
      text: 'text-indigo-400',
      border: 'border-indigo-500/40',
      glow: 'shadow-indigo-500/30',
      gradient: 'from-indigo-500/30 via-indigo-500/10 to-transparent',
      orbBg: 'bg-gradient-to-tr from-indigo-600 via-indigo-500 to-indigo-400',
    },
    pause: {
      text: 'text-slate-300',
      border: 'border-slate-500/40',
      glow: 'shadow-slate-500/20',
      gradient: 'from-slate-500/20 via-slate-600/10 to-transparent',
      orbBg: 'bg-gradient-to-tr from-slate-600 via-slate-500 to-slate-400',
    },
  }[cycleState.phase]

  return (
    <div
      ref={containerRef}
      className={cx(
        // `relative` lives in the branch, not here: it and `fixed` both set
        // position and the stylesheet order decides, so the overlay has to be the
        // only one of the two in the class list.
        //
        // `dark` is not a theme switch: this panel is a near-black surface in both themes, so the
        // status tokens inside it must be the dark ones. Without it the light theme's tokens are
        // used on a black panel - emerald-800 on #090601 measured 2.63:1, and the guidance line
        // under the orb 3.41:1 - which is the light-mode "secondary text vanishes" report.
        'dark flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 p-6 text-white shadow-2xl backdrop-blur-2xl transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',
        isFullScreen
          ? 'fixed inset-0 z-50 h-[100dvh] w-full rounded-none bg-[#0a0a0b] p-10 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]'
          : 'relative min-h-[640px] bg-slate-950',
        className,
      )}
    >
      <MotionSurface
        id="studio.breathing-coherence"
        className="flex flex-1 flex-col justify-between"
      >
        {/* Top Header / Protocol Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 shadow-inner">
              <Wind className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                {t('s61.coherence.title')}
                <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-10 font-semibold text-status-success-text">
                  {/* The rate is a literal digit run in the catalog value, not a slot, so the
                      translator's per-value isolation does not reach it. Isolated LTR the way the
                      remaining clock is at the bottom of the panel. */}
                  <bdi dir="ltr">{t('s61.coherence.badge')}</bdi>
                </span>
              </h2>
              <p className="text-xs text-slate-300">{t('s61.coherence.subtitle')}</p>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-2">
            <IconButton
              label={soundEnabled ? t('s61.coherence.sound.mute') : t('s61.coherence.sound.enable')}
              onClick={() => setSoundEnabled((v) => !v)}
              className="rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </IconButton>
            <IconButton
              label={
                isFullScreen
                  ? t('s61.coherence.fullscreen.exit')
                  : t('s61.coherence.fullscreen.enter')
              }
              onClick={toggleFullScreen}
              className="rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {isFullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </IconButton>
          </div>
        </div>

        {/* Protocol Selection Tabs */}
        <div className="relative z-10 my-4 flex flex-wrap gap-2">
          {(Object.keys(BREATHING_PROTOCOLS) as BreathingProtocol[]).map((key) => {
            const p = BREATHING_PROTOCOLS[key]
            const isSelected = protocol === key
            return (
              <button
                key={key}
                type="button"
                disabled={isRunning}
                onClick={() => {
                  setProtocol(key)
                  setElapsed(0)
                }}
                className={cx(
                  'flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',
                  isSelected
                    ? 'bg-ac-fill text-white shadow-lg shadow-indigo-600/30'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-50',
                )}
              >
                {/* The resonance protocol names its rate as a literal digit run in the catalog
                    value, so the same isolation the badge and the remaining clock carry. */}
                <span>
                  <bdi dir="ltr">{t(`s61.coherence.protocol.${key}`)}</bdi>
                </span>
                <span className="text-10 opacity-75">
                  {t('s61.coherence.breaths-per-minute', { n: p.breathsPerMinute ?? 0 })}
                </span>
              </button>
            )
          })}
        </div>

        {/* Center Breathing Orb Canvas */}
        <div className="relative z-10 my-auto flex flex-col items-center justify-center py-8">
          {/* Luminous Pulsing Glow Rings */}
          <div className="relative flex h-72 w-72 items-center justify-center">
            <div
              className={cx(
                'absolute inset-0 rounded-full transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-500 ease-out',
                phaseColors.orbBg,
                'opacity-20 blur-2xl',
                phaseColors.glow,
              )}
              style={{
                transform: `scale(${cycleState.orbScale * 1.3})`,
              }}
            />

            <div
              className={cx(
                'absolute rounded-full border border-white/20 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300 ease-out',
                phaseColors.gradient,
              )}
              style={{
                width: `${cycleState.orbScale * 180}px`,
                height: `${cycleState.orbScale * 180}px`,
              }}
            />

            {/* Central Orb Core */}
            <div
              className={cx(
                'relative flex flex-col items-center justify-center rounded-full shadow-2xl transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300 ease-out',
                phaseColors.orbBg,
              )}
              style={{
                width: `${cycleState.orbScale * 120}px`,
                height: `${cycleState.orbScale * 120}px`,
              }}
            >
              <span className="text-xl font-black uppercase tracking-wider text-white drop-shadow-md">
                {t(`s61.coherence.phase.${cycleState.phase}`)}
              </span>
              <span className="text-xs font-bold text-white/90">
                {Math.ceil(cycleState.phaseTimeRemainingMs / 1000)}s
              </span>
            </div>
          </div>

          {/* Guidance Prompt */}
          <p
            className={cx(
              'mt-6 text-center text-sm font-semibold tracking-wide transition-colors',
              phaseColors.text,
            )}
          >
            {t(`s61.coherence.guidance.${cycleState.phase}`)}
          </p>
        </div>

        {/* Feedback the session can actually vouch for: the pacer's own count, the time it ran,
            and what the person tapped. Nothing here is inferred about the heart — there is no
            signal for that, so there is no tile for it. */}
        <div className="relative z-10 mb-2 text-10 leading-relaxed text-slate-300">
          {t('s61.coherence.honesty')}
        </div>
        <div className="relative z-10 grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:grid-cols-4">
          <div className="space-y-1">
            <span className="text-11 font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1">
              <Wind className="h-3.5 w-3.5 text-status-info-text" />{' '}
              {t('s61.coherence.stat.cycles')}
            </span>
            <p className="text-lg font-bold text-white">
              {formatAppNumber(completedCycles)}{' '}
              <span className="text-xs font-normal text-slate-300">
                {t('s61.coherence.stat.cycles.hint')}
              </span>
            </p>
            <p className="text-10 text-slate-300">
              {t('s61.coherence.stat.cycles.rate', {
                n: protocolConfig.breathsPerMinute,
              })}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-11 font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1">
              <Activity className="h-3.5 w-3.5 text-status-info-text" />{' '}
              {t('s61.coherence.stat.time')}
            </span>
            <p className="text-lg font-bold text-white">
              {formatAppElapsed(Math.floor(elapsedMs / 1000), { padMinutes: false })}
            </p>
            <p className="text-10 text-slate-300">
              {t('s61.coherence.stat.time.hint', { n: Math.round(targetDurationSeconds / 60) })}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-11 font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-status-success-text" />{' '}
              {t('s61.coherence.stat.elapsed')}
            </span>
            <p className="text-lg font-bold text-status-success-text">
              {formatAppPercent(totalProgress)}
            </p>
            <p className="text-10 text-slate-300">
              {isCompleted
                ? t('s61.coherence.stat.elapsed.finished')
                : isRunning
                  ? t('s61.coherence.stat.elapsed.running')
                  : t('s61.coherence.stat.elapsed.paused')}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-11 font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-indigo-400" /> {t('s61.coherence.stat.taps')}
            </span>
            <p className="text-lg font-bold text-indigo-300">{pulseIbis.length}</p>
            <button
              type="button"
              onClick={handlePulseTap}
              className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-10 font-medium text-slate-200 hover:bg-white/20 active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
            >
              <span>{t('s61.coherence.tap')}</span>
            </button>
          </div>
        </div>

        {/* Completion Modal / Banner */}
        {isCompleted && (
          <div className="relative z-20 mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/80 p-5 shadow-2xl backdrop-blur-md animate-fade-in-up">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-8 w-8 text-status-success-text shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {t('s61.coherence.complete.title')}
                  </h3>
                  <p className="text-xs text-status-success-text/90 leading-relaxed">
                    {t('s61.coherence.complete.body', {
                      min: Math.round(targetDurationSeconds / 60),
                      rate: BREATHING_PROTOCOLS[protocol].breathsPerMinute.toFixed(1),
                    })}
                  </p>
                  {/* What the host did with the session it was handed. A host that records nothing
                      leaves `recordState` out and this draws nothing. */}
                  {recordState === 'saving' && (
                    <p role="status" className="mt-1 text-10 text-slate-300">
                      {t('s61.coherence.record.saving')}
                    </p>
                  )}
                  {recordState === 'saved' && (
                    <p role="status" className="mt-1 text-10 text-status-success-text">
                      {t('s61.coherence.record.saved')}
                    </p>
                  )}
                  {recordState === 'failed' && (
                    <p role="alert" className="mt-1 text-10 text-rose-300">
                      {t('s61.coherence.record.failed')}
                    </p>
                  )}
                </div>
              </div>

              {onNavigateToReview && (
                <button
                  type="button"
                  onClick={onNavigateToReview}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] active:scale-95 shadow-lg shadow-emerald-500/20"
                >
                  <span>{t('s61.coherence.complete.review')}</span>
                  <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bottom Session Progress & Primary CTA */}
        <div className="relative z-10 mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-t border-white/10 pt-4">
          {/* Progress Bar & Countdown */}
          <div className="space-y-1.5 sm:w-1/2">
            <div className="flex justify-between text-xs text-slate-300">
              <span>{t('s61.coherence.progress')}</span>
              <span className="font-semibold text-white">
                {/* The clock is isolated LTR: inside an Arabic sentence bidi reads "1:59" as
                    "59:1", because the colon between two digit runs is a neutral character. */}
                <bdi dir="ltr">
                  {t('s61.coherence.remaining', {
                    m: Math.floor(remainingSeconds / 60),
                    s: formatAppNumber(remainingSeconds % 60, {
                      minimumIntegerDigits: 2,
                      useGrouping: false,
                    }),
                  })}
                </bdi>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300 ease-out"
                style={{ width: `${totalProgress * 100}%` }}
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetSession}
              title={t('s61.coherence.reset.title')}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t('s61.coherence.reset')}</span>
            </button>

            <button
              type="button"
              onClick={toggleRun}
              className={cx(
                'flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] active:scale-95 shadow-lg',
                isRunning
                  ? 'bg-amber-700 text-white shadow-amber-600/30 hover:bg-amber-800'
                  : 'bg-ac-fill text-white shadow-indigo-600/30 hover:bg-ac-fill-hover',
              )}
            >
              {isRunning ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>{t('s61.coherence.pause')}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{isCompleted ? t('s61.coherence.repeat') : t('s61.coherence.begin')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </MotionSurface>
    </div>
  )
}
