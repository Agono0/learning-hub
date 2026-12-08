'use client'

/**
 * Breathing and grounding breaks UI (AMB-2100..2105).
 *
 * Setup screen: fixed lengths (1/2/3/5 min, no open-ended mode), the
 * three shipped patterns plus the user's custom pattern (validated by
 * the core rules), and the cue mode (silent / tones / voice, per
 * exercise). Running screen: a visual pacer whose every cue has a
 * visual counterpart, a phase label, time remaining and a one-action
 * stop. Grounding: the fixed local 5-4-3-2-1 prompts, self-paced.
 *
 * Boundaries (AMB-2105): no scores, streaks, badges, reminders or
 * sensors; the non-medical note shows the first time and stays in the
 * help line. Events breathing.started / breathing.stopped are
 * dispatched on window like the other hub client events.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Wind, Footprints, Play, Square } from 'lucide-react'
import {
  BREATHING_LENGTHS_MIN,
  BREATHING_PATTERNS,
  BreathingExercise,
  buildCustomPattern,
  groundingStepKey,
  shortenToRemaining,
  type BreathingPattern,
  type BreathingSnapshot,
} from '@learning-hub/core/ambient/breathing'
import { playChime } from '@/lib/audio-engine'
import { isSpeechAvailable, speak, stopSpeaking } from '@/lib/speech'
import { readDeviceStorage, removeDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

type CueMode = 'silent' | 'tones' | 'voice'

const CUSTOM_KEY = 'breathing.custom.v1'
const NOTE_SEEN_KEY = 'breathing.noteSeen.v1'

/** Soft cue tones, each under 200 ms (AMB-2102 rule 1). */
const CUE_FREQ: Record<string, number> = { in: 520, hold: 660, out: 392 }

function loadCustomPattern(): BreathingPattern | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(CUSTOM_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return buildCustomPattern(parsed)
  } catch {
    return null
  }
}

export function BreathingBreak({
  locale,
  remainingBreakSeconds,
  onClose,
}: {
  locale: string
  /** Set when launched inside a session break: enables shortening (AMB-2103). */
  remainingBreakSeconds?: number
  onClose(): void
}) {
  const { t } = useAppTranslator(locale)
  const [mode, setMode] = useState<'setup' | 'running' | 'done' | 'grounding'>('setup')
  const [lengthMin, setLengthMin] = useState<number>(1)
  const [patternId, setPatternId] = useState('even')
  const [cue, setCue] = useState<CueMode>('silent')
  const [custom, setCustom] = useState<BreathingPattern | null>(null)
  const [customOpen, setCustomOpen] = useState(false)
  const [customError, setCustomError] = useState(false)
  const [snap, setSnap] = useState<BreathingSnapshot | null>(null)
  const [voiceFallback, setVoiceFallback] = useState(false)
  const [noteSeen, setNoteSeen] = useState(true)
  const [groundingStep, setGroundingStep] = useState(0)
  const exerciseRef = useRef<BreathingExercise | null>(null)
  const lastPhaseRef = useRef<string>('')
  const startedAtRef = useRef(0)

  // Mount-time restores (localStorage), never at render (hydration).
  useEffect(() => {
    setCustom(loadCustomPattern())
    setNoteSeen(readDeviceStorage(NOTE_SEEN_KEY) === '1')
  }, [])

  const patterns: BreathingPattern[] = [...BREATHING_PATTERNS, ...(custom ? [custom] : [])]
  const selected = patterns.find((p) => p.id === patternId) ?? patterns[0]

  const effectiveCue: CueMode = cue === 'voice' && !isSpeechAvailable() ? 'tones' : cue

  const fireCue = useCallback(
    (phase: string) => {
      if (effectiveCue === 'tones') playChime(CUE_FREQ[phase] ?? 520, 180)
      else if (effectiveCue === 'voice') speak(t(`breathing.phase.${phase}`), locale)
    },
    [effectiveCue, t, locale],
  )

  const start = () => {
    // AMB-2103 rule 3: an exercise longer than the remaining break is
    // shortened and says so before starting.
    let minutes = lengthMin
    if (remainingBreakSeconds !== undefined) {
      const fit = shortenToRemaining(lengthMin * 60, remainingBreakSeconds)
      if (fit.shortened && fit.seconds >= 60) minutes = fit.seconds / 60
    }
    if (cue === 'voice' && !isSpeechAvailable()) setVoiceFallback(true)
    const ex = new BreathingExercise(selected, minutes, () => Date.now())
    exerciseRef.current = ex
    startedAtRef.current = Date.now()
    lastPhaseRef.current = ''
    window.dispatchEvent(
      new CustomEvent('breathing.started', {
        detail: { lengthMinutes: minutes, patternId: selected.id },
      }),
    )
    setSnap(ex.tick())
    setMode('running')
    if (noteSeen === false) {
      writeDeviceStorage(NOTE_SEEN_KEY, '1')
      setNoteSeen(true)
    }
  }

  const stop = useCallback(() => {
    exerciseRef.current?.stop()
    stopSpeaking()
    window.dispatchEvent(
      new CustomEvent('breathing.stopped', {
        detail: {
          elapsedSeconds: Math.round((Date.now() - startedAtRef.current) / 1000),
          completed: false,
        },
      }),
    )
    setMode('setup')
  }, [])

  // Pacer loop: 100 ms ticks keep the shape animation smooth; cues fire
  // once per phase change.
  useEffect(() => {
    if (mode !== 'running') return
    const id = setInterval(() => {
      const ex = exerciseRef.current
      if (!ex) return
      const s = ex.tick()
      setSnap(s)
      if (s.stopped) return
      if (s.done) {
        window.dispatchEvent(
          new CustomEvent('breathing.stopped', {
            detail: {
              elapsedSeconds: Math.round((Date.now() - startedAtRef.current) / 1000),
              completed: true,
            },
          }),
        )
        setMode('done')
        return
      }
      const phaseKey = `${s.cycleIndex}:${s.phase}`
      if (phaseKey !== lastPhaseRef.current) {
        lastPhaseRef.current = phaseKey
        fireCue(s.phase)
      }
    }, 100)
    return () => clearInterval(id)
  }, [mode, fireCue])

  // ── Grounding (AMB-2104): one prompt at a time, self-paced. ──
  if (mode === 'grounding') {
    const key = groundingStepKey(groundingStep)
    return (
      <section
        className="panel space-y-4 p-6 text-center"
        aria-label={t('breathing.grounding.title')}
      >
        <h3 className="text-sm font-semibold text-strong">{t('breathing.grounding.title')}</h3>
        {key === null ? (
          <p className="text-lg">{t('breathing.grounding.done')}</p>
        ) : (
          <p className="text-lg" aria-live="polite">
            {t(key)}
          </p>
        )}
        <div className="flex items-center justify-center gap-2">
          {groundingStep > 0 && key !== null && (
            <button
              type="button"
              onClick={() => setGroundingStep((s) => s - 1)}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700"
            >
              {t('breathing.grounding.back')}
            </button>
          )}
          {key !== null ? (
            <button
              type="button"
              onClick={() => setGroundingStep((s) => s + 1)}
              className="rounded-lg bg-hub-accent px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
            >
              {t('breathing.grounding.next')}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-hub-accent px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
            >
              {t('breathing.close')}
            </button>
          )}
          {/* Stoppable at any step; stopping is not "incomplete" (rule 5). */}
          <button
            type="button"
            onClick={() => {
              setGroundingStep(0)
              setMode('setup')
            }}
            className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700"
          >
            {t('breathing.stop')}
          </button>
        </div>
        <p className="text-xs text-tertiary">{t('breathing.note')}</p>
      </section>
    )
  }

  // ── Running pacer ──
  if (mode === 'running' && snap) {
    // The pacer scale follows the phase: expand on in, hold steady,
    // contract on out. Transition time tracks the phase remainder.
    const progress = Math.min(1, snap.phaseElapsedSeconds / snap.phaseSeconds)
    const scale =
      snap.phase === 'in' ? 1 + 0.4 * progress : snap.phase === 'out' ? 1.4 - 0.4 * progress : 1.4
    return (
      <section
        className="panel flex flex-col items-center gap-4 p-8"
        aria-label={t('breathing.title')}
      >
        <div
          className="grid h-32 w-32 place-items-center rounded-full bg-hub-accent/20 transition-transform duration-200"
          style={{ transform: `scale(${scale.toFixed(3)})` }}
          aria-hidden="true"
        />
        {/* Every cue has a visual counterpart (AMB-2102 rule 7). */}
        <p className="text-xl font-medium" role="status" aria-live="polite">
          {t(`breathing.phase.${snap.phase}`)}
        </p>
        <p className="text-sm tabular-nums text-tertiary">
          {t('breathing.secondsLeft', { n: snap.secondsLeft })}
        </p>
        {voiceFallback && (
          <p className="text-xs text-tertiary" role="status">
            {t('breathing.cue.voiceUnavailable')}
          </p>
        )}
        <button
          type="button"
          onClick={stop}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-sm dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11"
        >
          <Square className="h-4 w-4" aria-hidden="true" />
          {t('breathing.stop')}
        </button>
      </section>
    )
  }

  if (mode === 'done') {
    return (
      <GlassPanel
        as="section"
        radius={18}
        className="space-y-3 p-6 text-center"
        aria-label={t('breathing.title')}
      >
        <p className="text-lg">{t('breathing.done')}</p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg bg-hub-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          {t('breathing.close')}
        </button>
      </GlassPanel>
    )
  }

  // ── Setup ──
  const shortened =
    remainingBreakSeconds !== undefined &&
    shortenToRemaining(lengthMin * 60, remainingBreakSeconds).shortened
  return (
    <GlassPanel
      as="section"
      radius={18}
      className="space-y-4 p-4"
      aria-label={t('breathing.title')}
    >
      <h3 className="text-sm font-semibold text-strong">{t('breathing.title')}</h3>

      {/* Length: four fixed choices, no open-ended mode (rule 1). */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-tertiary">{t('breathing.length')}</span>
        {BREATHING_LENGTHS_MIN.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setLengthMin(m)}
            className={`rounded-lg px-3 py-1 text-sm ${
              lengthMin === m
                ? 'bg-hub-accent text-white'
                : 'border border-neutral-300 dark:border-neutral-700'
            }`}
          >
            {t('breathing.minutesValue', { n: m })}
          </button>
        ))}
      </div>
      {shortened && <p className="text-xs text-status-warning-text">{t('breathing.shortened')}</p>}

      {/* Patterns: three cards plus the custom one (AMB-2101). */}
      <div className="grid gap-2 sm:grid-cols-2">
        {patterns.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPatternId(p.id)}
            className={`rounded-lg border p-3 text-start text-sm ${
              patternId === p.id
                ? 'border-hub-accent bg-hub-accent/10'
                : 'border-neutral-300 dark:border-neutral-700'
            }`}
          >
            <span className="font-medium">{t(p.nameKey)}</span>
            <span className="block text-xs text-tertiary">
              {p.phases
                .map((ph) => `${t(`breathing.phase.${ph.kind}`)} ${ph.seconds}s`)
                .join(' · ')}
              {p.longHold ? ` · ${t('breathing.pattern.longHold')}` : ''}
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setCustomOpen((v) => !v)}
          className="rounded-lg border border-dashed border-neutral-300 p-3 text-start text-sm text-tertiary dark:border-neutral-700"
        >
          {t('breathing.custom.title')}
        </button>
      </div>

      {customOpen && (
        <CustomEditor
          locale={locale}
          error={customError}
          hasCustom={custom !== null}
          onSave={(input) => {
            const built = buildCustomPattern(input)
            if (!built) {
              setCustomError(true)
              return
            }
            setCustomError(false)
            setCustom(built)
            writeDeviceStorage(CUSTOM_KEY, JSON.stringify(input))
            setPatternId('custom')
            setCustomOpen(false)
          }}
          onDelete={() => {
            setCustom(null)
            if (patternId === 'custom') setPatternId('even')
            removeDeviceStorage(CUSTOM_KEY)
            setCustomOpen(false)
          }}
        />
      )}

      {/* Cue mode: silent is first class; voice falls back to tones and
          says so once (AMB-2102 rules 3-4). */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-tertiary">{t('breathing.cue')}</span>
        {(['silent', 'tones', 'voice'] as const).map((modeOption) => (
          <button
            key={modeOption}
            type="button"
            onClick={() => setCue(modeOption)}
            className={`rounded-lg px-3 py-1 text-sm ${
              cue === modeOption
                ? 'bg-hub-accent text-white'
                : 'border border-neutral-300 dark:border-neutral-700'
            }`}
          >
            {t(`breathing.cue.${modeOption}`)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => fireCue('in')}
          className="rounded-lg border border-neutral-300 px-3 py-1 text-sm dark:border-neutral-700"
        >
          {t('breathing.cue.test')}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={start}
          className="inline-flex items-center gap-2 rounded-lg bg-hub-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 [@media(pointer:coarse)]:min-h-11"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {t('breathing.start')}
        </button>
        <button
          type="button"
          onClick={() => {
            setGroundingStep(0)
            setMode('grounding')
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-sm dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11"
        >
          <Footprints className="h-4 w-4" aria-hidden="true" />
          {t('breathing.grounding.title')}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="ms-auto rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700"
        >
          {t('breathing.close')}
        </button>
      </div>

      {/* Non-medical note: first time prominent, then a quiet help line
          (AMB-2100 rule 6). */}
      <p className={`text-xs ${noteSeen ? 'text-tertiary' : 'text-status-warning-text'}`}>
        <Wind className="me-1 inline h-3 w-3" aria-hidden="true" />
        {t('breathing.note')}
      </p>
    </GlassPanel>
  )
}

/** Custom pattern editor with the core limits (AMB-2101 rules 2-3). */
function CustomEditor({
  locale,
  error,
  hasCustom,
  onSave,
  onDelete,
}: {
  locale: string
  error: boolean
  hasCustom: boolean
  onSave(input: {
    inSeconds: number
    outSeconds: number
    holdAfterInSeconds?: number
    holdAfterOutSeconds?: number
  }): void
  onDelete(): void
}) {
  const { t } = useAppTranslator(locale)
  const [inS, setInS] = useState(4)
  const [outS, setOutS] = useState(6)
  const [holdIn, setHoldIn] = useState(0)
  const [holdOut, setHoldOut] = useState(0)
  return (
    <div className="space-y-2 rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)">
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            [t('breathing.custom.in'), inS, setInS],
            [t('breathing.custom.out'), outS, setOutS],
            [t('breathing.custom.holdIn'), holdIn, setHoldIn],
            [t('breathing.custom.holdOut'), holdOut, setHoldOut],
          ] as const
        ).map(([label, value, setter], i) => (
          <label key={i} className="flex items-center justify-between gap-2 text-xs text-tertiary">
            {label}
            <input
              type="number"
              min={0}
              max={8}
              className="input w-16"
              value={value}
              onChange={(e) => setter(Math.max(0, Math.min(8, Number(e.target.value) || 0)))}
            />
          </label>
        ))}
      </div>
      {error && <p className="text-xs text-status-warning-text">{t('breathing.custom.invalid')}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() =>
            onSave({
              inSeconds: inS,
              outSeconds: outS,
              holdAfterInSeconds: holdIn > 0 ? holdIn : undefined,
              holdAfterOutSeconds: holdOut > 0 ? holdOut : undefined,
            })
          }
          className="rounded-lg bg-hub-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
        >
          {t('breathing.custom.save')}
        </button>
        {hasCustom && (
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700"
          >
            {t('breathing.custom.delete')}
          </button>
        )}
      </div>
    </div>
  )
}
