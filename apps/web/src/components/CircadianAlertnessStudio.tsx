'use client'

/**
 * Circadian Alertness Studio & Cognitive Peak Optimizer.
 *
 * Implements chronobiology-informed study scheduling and autonomic entrainment:
 * - 2-Process Sleep Regulation Model (Borbély 1982; Dijk & Czeisler 1994)
 * - Working memory & inhibitory control circadian peaks (Schmidt et al. 2007)
 * - The Inspiration Hour effect for creative association (Wieth & Zacks 2011)
 * - Pharmacokinetic caffeine clearance and adenosine preservation (Drake et al. 2013)
 * - Dual-channel procedural binaural beat entrainment (Herrmann 2001)
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle2,
  Coffee,
  Headphones,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import {
  simulateCircadianAlertness,
  simulateCaffeineDecay,
  type Chronotype,
  type CaffeineDose,
} from '@learning-hub/core/circadian/alertness'
import { getBinauralFrequencies, type BinauralMode } from '@learning-hub/core/circadian'
import { Badge, Button, Callout, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'

export interface CircadianAlertnessStudioProps {
  initialBedtime?: number
  onSyncWithPlanner?: (peakHours: { start: number; end: number }) => void
}

const CAFFEINE_PRESETS = [
  { label: 'Espresso', mg: 65, icon: '☕' },
  { label: 'Filter Coffee', mg: 120, icon: '☕' },
  { label: 'Matcha / Green Tea', mg: 40, icon: '🍵' },
  { label: 'Energy Drink', mg: 160, icon: '⚡' },
]

export function CircadianAlertnessStudio({
  initialBedtime = 23,
  onSyncWithPlanner,
}: CircadianAlertnessStudioProps) {
  const { t } = useAppTranslator()
  const [chronotype, setChronotype] = useState<Chronotype>('intermediate')
  const [wakeHour, setWakeHour] = useState(7)
  const [bedtimeHour, setBedtimeHour] = useState(initialBedtime)

  // Caffeine simulator state
  const [doses, setDoses] = useState<CaffeineDose[]>([
    { mg: 120, hour: 8 },
    { mg: 65, hour: 13 },
  ])
  const [newDoseMg, setNewDoseMg] = useState(100)
  const [newDoseHour, setNewDoseHour] = useState(14)

  // Binaural audio player state
  const [binauralMode, setBinauralMode] = useState<BinauralMode>('none')
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [audioVolume, setAudioVolume] = useState(0.3)
  const audioContextRef = useRef<AudioContext | null>(null)
  const oscLeftRef = useRef<OscillatorNode | null>(null)
  const oscRightRef = useRef<OscillatorNode | null>(null)
  const gainNodeRef = useRef<GainNode | null>(null)

  // Client-only clock: resolving the hour during prerender would stamp the
  // build machine's clock into the exported HTML, breaking the byte-identical
  // export the OTA content-addressed manifest relies on (docs/updates.md).
  // null until mounted → no live highlight in the static export; the real
  // hour appears on hydration.
  const [currentHour, setCurrentHour] = useState<number | null>(null)
  useEffect(() => {
    setCurrentHour(new Date().getHours())
  }, [])

  // Simulate circadian alertness curve
  const circadianResult = useMemo(
    () => simulateCircadianAlertness(chronotype, wakeHour, bedtimeHour),
    [chronotype, wakeHour, bedtimeHour],
  )

  // Simulate caffeine decay kinetics
  const caffeineResult = useMemo(
    () => simulateCaffeineDecay(doses, bedtimeHour),
    [doses, bedtimeHour],
  )

  // Current cognitive status point
  const currentStatusPoint = useMemo(
    () => circadianResult.hourlyCurve.find((p) => p.hour === currentHour),
    [circadianResult, currentHour],
  )

  // Audio cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio()
    }
  }, [])

  function stopAudio() {
    if (oscLeftRef.current) {
      try {
        oscLeftRef.current.stop()
        oscLeftRef.current.disconnect()
      } catch {
        /* noop */
      }
      oscLeftRef.current = null
    }
    if (oscRightRef.current) {
      try {
        oscRightRef.current.stop()
        oscRightRef.current.disconnect()
      } catch {
        /* noop */
      }
      oscRightRef.current = null
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      void audioContextRef.current.close()
      audioContextRef.current = null
    }
    setIsPlayingAudio(false)
  }

  function startBinauralAudio(mode: BinauralMode) {
    stopAudio()
    if (mode === 'none') {
      setBinauralMode('none')
      return
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new AudioCtx()
      audioContextRef.current = ctx

      const freqs = getBinauralFrequencies(mode)
      if (freqs.carrierLeft === 0) return

      // Create stereo panner / merger
      const merger = ctx.createChannelMerger(2)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(audioVolume, ctx.currentTime)
      gainNodeRef.current = gain

      // Left ear carrier
      const oscL = ctx.createOscillator()
      oscL.type = 'sine'
      oscL.frequency.setValueAtTime(freqs.carrierLeft, ctx.currentTime)
      oscL.connect(merger, 0, 0)
      oscLeftRef.current = oscL

      // Right ear carrier
      const oscR = ctx.createOscillator()
      oscR.type = 'sine'
      oscR.frequency.setValueAtTime(freqs.carrierRight, ctx.currentTime)
      oscR.connect(merger, 0, 1)
      oscRightRef.current = oscR

      merger.connect(gain)
      gain.connect(ctx.destination)

      oscL.start()
      oscR.start()

      setBinauralMode(mode)
      setIsPlayingAudio(true)
    } catch {
      // Audio playback unavailable in current environment
      setIsPlayingAudio(false)
    }
  }

  function handleVolumeChange(val: number) {
    setAudioVolume(val)
    if (gainNodeRef.current && audioContextRef.current) {
      gainNodeRef.current.gain.setValueAtTime(val, audioContextRef.current.currentTime)
    }
  }

  function addDose(mg: number, hour: number) {
    setDoses((prev) => [...prev, { mg, hour }].sort((a, b) => a.hour - b.hour))
  }

  function removeDose(index: number) {
    setDoses((prev) => prev.filter((_, i) => i !== index))
  }

  const customDoseHourId = useId()
  const customDoseMgId = useId()
  const binauralVolumeId = useId()

  return (
    <MotionSurface id="studio.circadian-alertness" className="space-y-6">
      {/* Real-time Physiological State Banner */}
      <div className="rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-100 via-indigo-50 to-white dark:from-indigo-950/40 dark:via-indigo-950/20 dark:to-neutral-900/60 p-5 shadow-lg backdrop-blur-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </span>
              <span className="text-xs font-semibold tracking-wide uppercase text-indigo-400">
                {t('s4m.circadian.liveTracking', {
                  suffix: currentHour !== null ? ` · ${currentHour}:00` : '',
                })}
              </span>
            </div>
            <h3 className="text-lg font-bold text-strong flex items-center gap-2">
              {currentStatusPoint?.zone === 'peak' && (
                <Zap className="h-5 w-5 text-status-warning-text" />
              )}
              {currentStatusPoint?.zone === 'dip' && (
                <Coffee className="h-5 w-5 text-status-warning-text" />
              )}
              {currentStatusPoint?.zone === 'optimal' && (
                <Brain className="h-5 w-5 text-indigo-400" />
              )}
              {currentStatusPoint?.zone === 'wind_down' && (
                <Moon className="h-5 w-5 text-indigo-400" />
              )}
              {currentStatusPoint?.zone === 'sleep' && <Moon className="h-5 w-5 text-status-info-text" />}
              {currentStatusPoint &&
                t('s4m.circadian.currentState', {
                  zone: currentStatusPoint.zone.toUpperCase(),
                  alertness: currentStatusPoint.alertness,
                })}
            </h3>
            <p className="text-xs text-secondary max-w-xl">
              {currentStatusPoint?.recommendedActivity}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onSyncWithPlanner && (
              <Button
                variant="primary"
                onClick={() =>
                  onSyncWithPlanner({
                    start: circadianResult.windows.workingMemoryPeak.startHour,
                    end: circadianResult.windows.workingMemoryPeak.endHour,
                  })
                }
              >
                <Sparkles className="h-4 w-4 me-1.5" />
                {t('s4m.circadian.planner')}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Chronotype & Wake Schedule Tuning */}
      <Panel
        title={
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-status-warning-text" />
            <span>{t('s4m.circadian.chronotype.title')}</span>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setChronotype('morning_lark')}
              className={`rounded-xl border p-3.5 text-start transition ${
                chronotype === 'morning_lark'
                  ? 'border-amber-400 bg-amber-500/10 text-strong shadow-sm ring-1 ring-amber-400'
                  : 'border-neutral-200 bg-white text-faint dark:border-white/10 dark:bg-white/5 hover:bg-neutral-900/5 hover:text-strong dark:hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold flex items-center gap-1.5">
                  {t('s4m.circadian.chronotype.lark')}
                </span>
                {chronotype === 'morning_lark' && (
                  <CheckCircle2 className="h-4 w-4 text-status-warning-text" />
                )}
              </div>
              <p className="text-xs opacity-80">{t('s4m.circadian.chronotype.larkBody')}</p>
            </button>

            <button
              type="button"
              onClick={() => setChronotype('intermediate')}
              className={`rounded-xl border p-3.5 text-start transition ${
                chronotype === 'intermediate'
                  ? 'border-indigo-400 bg-indigo-500/10 text-strong shadow-sm ring-1 ring-indigo-400'
                  : 'border-neutral-200 bg-white text-faint dark:border-white/10 dark:bg-white/5 hover:bg-neutral-900/5 hover:text-strong dark:hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold flex items-center gap-1.5">
                  {t('s4m.circadian.chronotype.intermediate')}
                </span>
                {chronotype === 'intermediate' && (
                  <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                )}
              </div>
              <p className="text-xs opacity-80">{t('s4m.circadian.chronotype.intermediateBody')}</p>
            </button>

            <button
              type="button"
              onClick={() => setChronotype('night_owl')}
              className={`rounded-xl border p-3.5 text-start transition ${
                chronotype === 'night_owl'
                  ? 'border-indigo-400 bg-indigo-500/10 text-strong shadow-sm ring-1 ring-indigo-400'
                  : 'border-neutral-200 bg-white text-faint dark:border-white/10 dark:bg-white/5 hover:bg-neutral-900/5 hover:text-strong dark:hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold flex items-center gap-1.5">
                  {t('s4m.circadian.chronotype.owl')}
                </span>
                {chronotype === 'night_owl' && <CheckCircle2 className="h-4 w-4 text-indigo-400" />}
              </div>
              <p className="text-xs opacity-80">{t('s4m.circadian.chronotype.owlBody')}</p>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2 border-t border-neutral-200 dark:border-white/5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-secondary flex items-center gap-1">
                  <Sun className="h-3.5 w-3.5 text-status-warning-text" />{' '}
                  {t('s4m.circadian.wakeHour')}
                </label>
                <span className="text-xs font-mono font-bold text-status-warning-text">
                  {wakeHour}:00
                </span>
              </div>
              <input
                type="range"
                min="4"
                max="12"
                step="1"
                value={wakeHour}
                onChange={(e) => setWakeHour(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-secondary flex items-center gap-1">
                  <Moon className="h-3.5 w-3.5 text-indigo-400" /> {t('s4m.circadian.bedtime')}
                </label>
                <span className="text-xs font-mono font-bold text-indigo-400">
                  {bedtimeHour}:00
                </span>
              </div>
              <input
                type="range"
                min="20"
                max="28"
                step="1"
                value={bedtimeHour > 12 ? bedtimeHour : bedtimeHour + 24}
                onChange={(e) => {
                  const val = Number(e.target.value)
                  setBedtimeHour(val >= 24 ? val - 24 : val)
                }}
                className="w-full accent-indigo-400"
              />
            </div>
          </div>
        </div>
      </Panel>

      {/* 24-Hour Visual Alertness Matrix */}
      <Panel
        title={
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-status-success-text" />
            <span>24-Hour Circadian Alertness & Cognitive Windows</span>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="overflow-x-auto pb-2">
            <div className="min-w-[650px] space-y-2">
              <div className="grid grid-cols-24 gap-1 items-end h-32 px-1 bg-neutral-100 dark:bg-black/20 rounded-xl p-2 border border-neutral-200 dark:border-white/5">
                {circadianResult.hourlyCurve.map((point) => {
                  const isCurrent = point.hour === currentHour
                  const heightPct = Math.max(12, point.alertness)
                  const barColor =
                    point.zone === 'peak'
                      ? 'bg-amber-400'
                      : point.zone === 'optimal'
                        ? 'bg-emerald-400'
                        : point.zone === 'dip'
                          ? 'bg-rose-400'
                          : point.zone === 'wind_down'
                            ? 'bg-indigo-400'
                            : 'bg-indigo-900/60'

                  return (
                    <div
                      key={point.hour}
                      className="flex flex-col items-center justify-end h-full group relative"
                    >
                      {/* Tooltip */}
                      <div className="absolute -top-12 z-20 hidden group-hover:flex group-focus-within:flex flex-col items-center bg-neutral-900 border border-white/20 text-10 text-white px-2 py-1 rounded shadow-xl pointer-events-none whitespace-nowrap">
                        <span className="font-bold">
                          {point.hour}:00 · {point.alertness}%
                        </span>
                        <span className="text-faint">{point.zone}</span>
                      </div>

                      {isCurrent && (
                        <div className="absolute -top-3.5 flex flex-col items-center">
                          <span className="h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-emerald-300 animate-pulse" />
                        </div>
                      )}

                      <div
                        role="img"
                        tabIndex={0}
                        aria-label={t('physiology.circadian.barLabel', {
                          hour: point.hour,
                          alertness: point.alertness,
                          zone: point.zone,
                        })}
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${barColor} ${
                          isCurrent
                            ? 'ring-2 ring-neutral-400 ring-offset-1 ring-offset-white dark:ring-white dark:ring-offset-black'
                            : 'opacity-85'
                        }`}
                      />
                      <span
                        className={`text-9 mt-1 font-mono ${
                          isCurrent ? 'font-bold text-strong' : 'text-tertiary'
                        }`}
                      >
                        {point.hour}
                      </span>
                    </div>
                  )
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-faint pt-1">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />{' '}
                  {t('s4m.circadian.legend.memory')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />{' '}
                  {t('s4m.circadian.legend.flow')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />{' '}
                  {t('s4m.circadian.legend.dip')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-indigo-400" />{' '}
                  {t('s4m.circadian.legend.windDown')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-indigo-900/60" />{' '}
                  {t('s4m.circadian.legend.replay')}
                </span>
              </div>
            </div>
          </div>

          {/* Cognitive Windows Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-status-warning-text flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-status-warning-text" />{' '}
                  {t('s4m.circadian.window.deepFocus')}
                </span>
                <Badge tone="warning">
                  {circadianResult.windows.workingMemoryPeak.startHour}:00–
                  {circadianResult.windows.workingMemoryPeak.endHour}:00
                </Badge>
              </div>
              <p className="text-xs text-secondary">
                {circadianResult.windows.workingMemoryPeak.description}
              </p>
            </div>

            <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-danger-text flex items-center gap-1">
                  <Coffee className="h-3.5 w-3.5 text-danger-text" />{' '}
                  {t('s4m.circadian.window.dip')}
                </span>
                <Badge tone="danger">
                  {circadianResult.windows.postLunchDip.startHour}:00–
                  {circadianResult.windows.postLunchDip.endHour}:00
                </Badge>
              </div>
              <p className="text-xs text-secondary">
                {circadianResult.windows.postLunchDip.description}
              </p>
            </div>

            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-300 flex items-center gap-1">
                  <Brain className="h-3.5 w-3.5 text-indigo-400" />{' '}
                  {t('s4m.circadian.window.creative')}
                </span>
                <Badge tone="violet">
                  {circadianResult.windows.creativeIncubation.startHour}:00–
                  {circadianResult.windows.creativeIncubation.endHour}:00
                </Badge>
              </div>
              <p className="text-xs text-secondary">
                {circadianResult.windows.creativeIncubation.description}
              </p>
            </div>

            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-300 flex items-center gap-1">
                  <Moon className="h-3.5 w-3.5 text-indigo-400" /> {t('s4m.circadian.window.sws')}
                </span>
                <Badge tone="neutral">
                  {circadianResult.windows.nocturnalConsolidation.startHour}:00–
                  {circadianResult.windows.nocturnalConsolidation.endHour}:00
                </Badge>
              </div>
              <p className="text-xs text-secondary">
                {circadianResult.windows.nocturnalConsolidation.description}
              </p>
            </div>
          </div>
        </div>
      </Panel>

      {/* Pharmacokinetic Caffeine Decay Simulator */}
      <Panel
        title={
          <div className="flex items-center gap-2">
            <Coffee className="h-4 w-4 text-status-warning-text" />
            <span>{t('s4m.circadian.caffeine.title')}</span>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Left 2 Cols: Decay status and log */}
            <div className="lg:col-span-2 space-y-3">
              <div className="panel-inset flex flex-wrap items-center justify-between gap-2 p-3">
                <div>
                  <span className="text-xs text-faint">
                    {t('s4m.circadian.caffeine.remaining')}
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xl font-bold font-mono text-strong">
                      {caffeineResult.bedtimeRemainingMg} mg
                    </span>
                    <Badge
                      tone={
                        caffeineResult.sleepDisruptionRisk === 'minimal'
                          ? 'success'
                          : caffeineResult.sleepDisruptionRisk === 'moderate'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {t('s4m.circadian.caffeine.risk', {
                        risk:
                          caffeineResult.sleepDisruptionRisk === 'minimal'
                            ? t('s4m.circadian.caffeine.riskMinimal')
                            : caffeineResult.sleepDisruptionRisk === 'moderate'
                              ? t('s4m.circadian.caffeine.riskModerate')
                              : t('s4m.circadian.caffeine.riskHigh'),
                      })}
                    </Badge>
                  </div>
                </div>

                <div className="text-end">
                  <span className="text-xs text-faint">{t('s4m.circadian.caffeine.cutoff')}</span>
                  <div className="text-lg font-bold font-mono text-status-warning-text">
                    {caffeineResult.recommendedCutoffHour}:00
                  </div>
                </div>
              </div>

              {caffeineResult.sleepDisruptionRisk !== 'minimal' ? (
                <Callout
                  tone={caffeineResult.sleepDisruptionRisk === 'high' ? 'danger' : 'warning'}
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{caffeineResult.disruptionExplanation}</span>
                  </div>
                </Callout>
              ) : (
                <Callout tone="success">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{caffeineResult.disruptionExplanation}</span>
                  </div>
                </Callout>
              )}

              {/* Logged Doses List */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-secondary">
                  {t('s4m.circadian.caffeine.logged')}
                </span>
                <div className="flex flex-wrap gap-2">
                  {doses.map((dose, idx) => (
                    <div
                      key={idx}
                      className="panel-inset flex items-center gap-2 px-2.5 py-1 text-xs"
                    >
                      <Coffee className="h-3 w-3 text-status-warning-text" />
                      <span className="font-mono font-semibold">{dose.mg}mg</span>
                      <span className="text-tertiary">
                        {t('s4m.circadian.caffeine.at', { hour: dose.hour })}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeDose(idx)}
                        className="text-tertiary hover:text-danger-text ms-1 font-bold"
                        title={t('s4m.circadian.caffeine.remove')}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {doses.length === 0 && (
                    <span className="text-xs text-tertiary italic">
                      {t('s4m.circadian.caffeine.empty')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right Col: Add Dose */}
            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/20 p-3.5 space-y-3">
              {/* neutral-200 is an on-dark step: on this card's light background it measured
                  1.07:1, which is text that is there and cannot be seen. */}
              <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                {t('s4m.circadian.caffeine.logDose')}
              </span>

              <div className="grid grid-cols-2 gap-1.5">
                {CAFFEINE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => addDose(p.mg, currentHour ?? new Date().getHours())}
                    className="flex items-center justify-between rounded-lg border border-neutral-200 bg-(--glass-bg) dark:border-white/10 dark:bg-white/5 p-2 text-start hover:bg-neutral-50 dark:hover:bg-white/10 transition text-xs"
                  >
                    <span>
                      {p.icon} {p.label}
                    </span>
                    <span className="text-10 font-mono text-faint">{p.mg}mg</span>
                  </button>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-white/5">
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label htmlFor={customDoseMgId} className="text-10 text-faint block mb-1">
                      {t('s4m.circadian.caffeine.customMg')}
                    </label>
                    <input
                      id={customDoseMgId}
                      type="number"
                      min="10"
                      max="500"
                      value={newDoseMg}
                      onChange={(e) => setNewDoseMg(Number(e.target.value))}
                      className="input text-xs w-full"
                    />
                  </div>
                  <div className="flex-1">
                    <label htmlFor={customDoseHourId} className="text-10 text-faint block mb-1">
                      {t('s4m.circadian.caffeine.customHour')}
                    </label>
                    <input
                      id={customDoseHourId}
                      type="number"
                      min="0"
                      max="23"
                      value={newDoseHour}
                      onChange={(e) => setNewDoseHour(Number(e.target.value))}
                      className="input text-xs w-full"
                    />
                  </div>
                </div>
                <Button className="w-full text-xs" onClick={() => addDose(newDoseMg, newDoseHour)}>
                  {t('s4m.circadian.caffeine.addDose')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Panel>

      {/* Dual-Channel Procedural Binaural Beat Entrainment */}
      <Panel
        title={
          <div className="flex items-center gap-2">
            <Headphones className="h-4 w-4 text-indigo-400" />
            <span>{t('s4m.circadian.binaural.title')}</span>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-secondary">{t('s4m.circadian.binaural.body')}</p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => startBinauralAudio('gamma_40hz')}
              className={`rounded-xl border p-3.5 text-start transition ${
                binauralMode === 'gamma_40hz' && isPlayingAudio
                  ? 'border-amber-400 bg-amber-500/10 text-strong shadow-sm ring-1 ring-amber-400'
                  : 'border-neutral-200 bg-white text-faint dark:border-white/10 dark:bg-white/5 hover:bg-neutral-900/5 hover:text-strong dark:hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold flex items-center gap-1.5">
                  {t('s4m.circadian.binaural.gamma')}
                </span>
                {binauralMode === 'gamma_40hz' && isPlayingAudio && (
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
                )}
              </div>
              <p className="text-xs opacity-80">{t('s4m.circadian.binaural.gammaBody')}</p>
            </button>

            <button
              type="button"
              onClick={() => startBinauralAudio('alpha_10hz')}
              className={`rounded-xl border p-3.5 text-start transition ${
                binauralMode === 'alpha_10hz' && isPlayingAudio
                  ? 'border-indigo-400 bg-indigo-500/10 text-strong shadow-sm ring-1 ring-indigo-400'
                  : 'border-neutral-200 bg-white text-faint dark:border-white/10 dark:bg-white/5 hover:bg-neutral-900/5 hover:text-strong dark:hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold flex items-center gap-1.5">
                  {t('s4m.circadian.binaural.alpha')}
                </span>
                {binauralMode === 'alpha_10hz' && isPlayingAudio && (
                  <span className="h-2 w-2 rounded-full bg-indigo-400 animate-ping" />
                )}
              </div>
              <p className="text-xs opacity-80">{t('s4m.circadian.binaural.alphaBody')}</p>
            </button>

            <button
              type="button"
              onClick={() => startBinauralAudio('delta_2hz')}
              className={`rounded-xl border p-3.5 text-start transition ${
                binauralMode === 'delta_2hz' && isPlayingAudio
                  ? 'border-indigo-400 bg-indigo-500/10 text-strong shadow-sm ring-1 ring-indigo-400'
                  : 'border-neutral-200 bg-white text-faint dark:border-white/10 dark:bg-white/5 hover:bg-neutral-900/5 hover:text-strong dark:hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold flex items-center gap-1.5">
                  {t('s4m.circadian.binaural.delta')}
                </span>
                {binauralMode === 'delta_2hz' && isPlayingAudio && (
                  <span className="h-2 w-2 rounded-full bg-indigo-400 animate-ping" />
                )}
              </div>
              <p className="text-xs opacity-80">{t('s4m.circadian.binaural.deltaBody')}</p>
            </button>
          </div>

          {isPlayingAudio && (
            <div className="panel-inset flex items-center justify-between p-3">
              <div className="flex items-center gap-3">
                {/* Stopping the audio is a quiet control, not a destructive act: restarting the
                    session is one click back. */}
                <Button variant="secondary" onClick={stopAudio}>
                  <VolumeX className="h-4 w-4 me-1.5" />
                  {t('s4m.circadian.binaural.stop')}
                </Button>
                <span className="text-xs text-faint">
                  {t('s4m.circadian.binaural.carrier', { mode: binauralMode })}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor={binauralVolumeId} className="sr-only">
                  {t('s4m.circadian.binaural.volume')}
                </label>
                <Volume2 className="h-4 w-4 text-faint" />
                <input
                  id={binauralVolumeId}
                  type="range"
                  min="0.05"
                  max="0.8"
                  step="0.05"
                  value={audioVolume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="w-24 accent-indigo-400"
                />
              </div>
            </div>
          )}
        </div>
      </Panel>
    </MotionSurface>
  )
}
