'use client'

/**
 * LongSessionStudio — unit C4 lane B: a focus block long enough to need the
 * rules the short ones never reach.
 *
 * What a person does here:
 *  - picks a length from the presets or types a custom one (AMB-1700), and the
 *    last used length is what the next session starts with;
 *  - runs the block with a clock that counts down, then counts overtime up and
 *    never ends the session by itself (AMB-1701);
 *  - extends it in place, at most three times, without restarting the timer
 *    (AMB-1702);
 *  - pauses, and comes back to a single question after half an hour (AMB-1705);
 *  - sees a neutral prompt at fifty and at a hundred minutes of continuous
 *    focus, gone in twenty seconds if ignored (AMB-1703);
 *  - ends it into an honest report: real minutes floored, planned and actual
 *    apart, the extension times listed, and the minutes split across the days
 *    the session actually touched (AMB-1704, AMB-1706).
 *
 * The shared display rules (spec 08 file 30, AMB-3004 and AMB-3006) live in the
 * same card: the room's clock is the host's clock, the timer is shared and the
 * wall clock is not, and nothing here advises a time of day.
 *
 * The session itself is the app's existing focus session (POST /api/focus, PATCH
 * /api/focus/:id). This panel owns the clock; the server owns the record.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Monitor, Pause, Play, Plus, Square, Timer } from 'lucide-react'
import {
  MAX_CUSTOM_MINUTES,
  MIN_CUSTOM_MINUTES,
  LENGTH_PRESETS_MIN,
  breakNote,
  clampLength,
  initialLength,
  lengthText,
  lengthValid,
} from '@learning-hub/core/focus/long/length'
import {
  EXTENSION_OPTIONS_MIN,
  MAX_EXTENSIONS,
  type Extension,
  extend,
  extensionList,
} from '@learning-hub/core/focus/long/extension'
import { plannedAndActual, timerDisplay } from '@learning-hub/core/focus/long/overtime'
import {
  PROMPT_TEXT,
  type PromptState,
  duePrompt,
  promptCopyHasClaim,
  promptsDefaultOn,
  turnOffPermanently,
} from '@learning-hub/core/focus/long/health-prompts'
import { pauseInterval, pausePrompt } from '@learning-hub/core/focus/long/long-pause'
import { COUNTING_STATEMENT, focusedMinutes } from '@learning-hub/core/focus/long/honest-reporting'
import {
  crossedMidnight,
  splitAcrossDays,
  unusualLengthNote,
} from '@learning-hub/core/focus/long/day-boundary'
import {
  roomClock,
  sharedDisplayClock,
  wallClockSynchronised,
} from '@learning-hub/core/focus/clock/room-clock'
import {
  sceneNameClaimsBenefit,
  timeCopyViolations,
  usageTimesRecorded,
} from '@learning-hub/core/focus/clock/time-claims'
import { en as C4_EN } from '@learning-hub/core/i18n/catalogs/lanes/c4-focus-scene'
import { ar as C4_AR } from '@learning-hub/core/i18n/catalogs/lanes/c4-focus-scene.ar'
import { en as LANE_EN } from '@learning-hub/core/i18n/catalogs/lanes/c4b-focus-long'
import { ar as LANE_AR } from '@learning-hub/core/i18n/catalogs/lanes/c4b-focus-long.ar'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { apiSend } from '@/lib/transport'
import { Button, Callout, TextField, Toggle } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { createAppTranslator } from '@/lib/app-translator'
import './focus-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

/**
 * This lane's keys live in its own catalog file, in both locales. The index that spreads a lane
 * catalog into the app catalog (`i18n/catalogs/lanes/index.ts`) belongs to lane A of this unit, so
 * this panel reads its own two locales directly until that line lands; every key it uses is in the
 * file beside this one.
 */
const LANE_CATALOGS = { en: { ...C4_EN, ...LANE_EN }, ar: { ...C4_AR, ...LANE_AR } }

type Phase = 'draft' | 'running' | 'paused' | 'ended'

interface EndedSession {
  plannedMinutes: number
  actualMinutes: number
  startedAtMs: number
  endedAtMs: number
  extensions: Extension[]
}

/** mm:ss, used only for the clock face. */
function clockText(totalSeconds: number): string {
  const total = Math.max(0, Math.ceil(totalSeconds))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function LongSessionStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const { t, dir } = useMemo(
    () => createAppTranslator(locale, numerals, { catalogs: LANE_CATALOGS, grouping: true }),
    [locale, numerals],
  )
  const fmt = useAppFormatters()
  const qc = useQueryClient()

  const [phase, setPhase] = useState<Phase>('draft')
  const [minutes, setMinutes] = useState(() => initialLength(null))
  const [custom, setCustom] = useState('')
  const [plannedMinutes, setPlannedMinutes] = useState(minutes)
  const [extensions, setExtensions] = useState<Extension[]>([])
  const [refused, setRefused] = useState<string | null>(null)
  const [promptsEnabled, setPromptsEnabled] = useState(() => promptsDefaultOn(minutes))
  const [promptState, setPromptState] = useState<PromptState>({ shown: [], dismissed: [] })
  const [promptText, setPromptText] = useState<string | null>(null)
  const [pauseQuestion, setPauseQuestion] = useState<string | null>(null)
  const [pauseQuestionShown, setPauseQuestionShown] = useState(false)
  const [roomClockOn, setRoomClockOn] = useState(false)
  const [label, setLabel] = useState('')
  const [sessionId, setSessionId] = useState<number | null>(null)
  const [ended, setEnded] = useState<EndedSession | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const startedAtMs = useRef<number | null>(null)
  const pausedMs = useRef(0)
  const pauseStartedMs = useRef<number | null>(null)

  // One tick a second while a session is live. Elapsed comes from the wall clock, not from a
  // count of ticks, so a throttled tab cannot lose or invent time.
  useEffect(() => {
    if (phase !== 'running' && phase !== 'paused') return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [phase])

  const elapsedSeconds = useMemo(() => {
    const start = startedAtMs.current
    if (start === null) return 0
    const end = phase === 'paused' && pauseStartedMs.current !== null ? pauseStartedMs.current : now
    return Math.max(0, Math.floor((end - start - pausedMs.current) / 1000))
  }, [now, phase])

  const continuousMinutes = Math.floor(elapsedSeconds / 60)
  const display = timerDisplay(plannedMinutes, continuousMinutes)
  const clock = roomClock(roomClockOn)
  const displayMode = roomClockOn ? clock : sharedDisplayClock()
  const violations = timeCopyViolations(label)
  const claimsBenefit = sceneNameClaimsBenefit(label) || promptCopyHasClaim(label)
  const wrap = ended === null ? null : plannedAndActual(ended.plannedMinutes, ended.actualMinutes)
  const slices =
    ended === null
      ? []
      : splitAcrossDays(ended.startedAtMs, ended.endedAtMs, -new Date().getTimezoneOffset())

  // A prompt at fifty and at a hundred minutes of continuous focus, one line, gone in twenty
  // seconds, and the timer is never paused for it.
  useEffect(() => {
    if (phase !== 'running') return
    const due = duePrompt(promptState, continuousMinutes, promptsEnabled)
    if (due === null) return
    setPromptState((state) => ({ ...state, shown: [...state.shown, due] }))
    setPromptText(PROMPT_TEXT)
    const id = window.setTimeout(() => setPromptText(null), 20_000)
    return () => window.clearTimeout(id)
  }, [continuousMinutes, promptsEnabled, promptState, phase])

  // Half an hour paused earns one question. Ignoring it changes nothing.
  useEffect(() => {
    if (phase !== 'paused' || pauseStartedMs.current === null) return
    const pausedMinutes = Math.floor((now - pauseStartedMs.current) / 60_000)
    const question = pausePrompt(pausedMinutes, pauseQuestionShown)
    if (question === null) return
    setPauseQuestionShown(true)
    setPauseQuestion(question)
  }, [now, phase, pauseQuestionShown])

  const start = useCallback(async () => {
    const planned = lengthValid(minutes) ? minutes : clampLength(minutes)
    setError(null)
    try {
      const res = await apiSend<{ session: { id: number } }>('/api/focus', 'POST', {
        plannedMinutes: planned,
        type: planned <= 25 ? 'pomodoro' : planned <= 50 ? 'deep' : 'custom',
        task: label.trim() === '' ? undefined : label.trim(),
      })
      setSessionId(res.session.id)
      setPlannedMinutes(planned)
      setExtensions([])
      setPromptState({ shown: [], dismissed: [] })
      setPromptsEnabled(promptsDefaultOn(planned))
      setPauseQuestion(null)
      setPauseQuestionShown(false)
      setEnded(null)
      pausedMs.current = 0
      pauseStartedMs.current = null
      startedAtMs.current = Date.now()
      setNow(Date.now())
      setPhase('running')
    } catch {
      setError('The session could not be started. Nothing was recorded.')
    }
  }, [minutes, label])

  const pause = useCallback(() => {
    if (phase !== 'running') return
    pauseStartedMs.current = Date.now()
    setNow(Date.now())
    setPhase('paused')
  }, [phase])

  const resume = useCallback(() => {
    if (phase !== 'paused' || pauseStartedMs.current === null) return
    // Paused time is never focus time (rule 1), and the remaining time comes back exactly as it
    // was (rule 5): only the pause interval is subtracted.
    const interval = pauseInterval(pauseStartedMs.current, Date.now())
    pausedMs.current += interval.seconds * 1000
    pauseStartedMs.current = null
    setPauseQuestion(null)
    setNow(Date.now())
    setPhase('running')
  }, [phase])

  const addExtension = useCallback(
    (extra: number) => {
      const result = extend({
        extensions,
        plannedMinutes,
        elapsedSeconds,
        minutes: extra,
      })
      if ('refused' in result) {
        setRefused(t('c4b.long.refused'))
        return
      }
      setRefused(null)
      setExtensions(result.extensions)
      setPlannedMinutes(result.plannedMinutes)
    },
    [elapsedSeconds, extensions, plannedMinutes, t],
  )

  const finish = useCallback(
    async (completed: boolean) => {
      const start = startedAtMs.current
      if (sessionId === null || start === null) return
      const endedAtMs = Date.now()
      // Real minutes, floored once (AMB-1706 rule 1). Paused time is not in the sum.
      const actualMinutes = focusedMinutes(elapsedSeconds)
      setError(null)
      try {
        await apiSend(`/api/focus/${sessionId}`, 'PATCH', {
          actualMinutes,
          leaks: 0,
          completed,
          notes: label.trim() === '' ? undefined : label.trim(),
        })
      } catch {
        setError('The session ended here but could not be saved. It is not in your history.')
      } finally {
        setEnded({
          plannedMinutes,
          actualMinutes,
          startedAtMs: start,
          endedAtMs,
          extensions,
        })
        startedAtMs.current = null
        pauseStartedMs.current = null
        setSessionId(null)
        setPromptText(null)
        setPauseQuestion(null)
        setPhase('ended')
        void qc.invalidateQueries({ queryKey: ['focus'] })
      }
    },
    [elapsedSeconds, extensions, label, plannedMinutes, qc, sessionId],
  )

  const customValid = custom.trim() === '' ? null : lengthValid(Number(custom))
  const longNote = breakNote(minutes, false)
  const longSessionNote = ended === null ? null : unusualLengthNote(ended.actualMinutes, false)

  return (
    <GlassPanel radius={18} dir={dir} className="space-y-4 p-4">
      <SectionHeader icon={Timer} title={t('c4b.long.title')} />
      <p className="text-sm text-secondary">{t('c4b.long.subtitle')}</p>

      {error !== null && (
        <Callout tone="danger" title={error}>
          {t('c4b.long.recorded')}
        </Callout>
      )}

      {/* ── Plan ─────────────────────────────────────────────────────────── */}
      {phase === 'draft' && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t('c4b.long.length')}
          </p>
          <div className="flex flex-wrap gap-2">
            {LENGTH_PRESETS_MIN.map((preset) => (
              <Button
                key={preset}
                type="button"
                variant={minutes === preset ? 'primary' : 'ghost'}
                onClick={() => {
                  setMinutes(preset)
                  setPromptsEnabled(promptsDefaultOn(preset))
                }}
              >
                {lengthText(preset)}
              </Button>
            ))}
          </div>
          <TextField
            label={t('c4b.long.custom')}
            type="number"
            inputMode="numeric"
            min={MIN_CUSTOM_MINUTES}
            max={MAX_CUSTOM_MINUTES}
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value)
              const typed = Number(e.target.value)
              if (Number.isFinite(typed) && e.target.value.trim() !== '') {
                setMinutes(clampLength(typed))
                setPromptsEnabled(promptsDefaultOn(clampLength(typed)))
              }
            }}
            hint={`${MIN_CUSTOM_MINUTES}–${MAX_CUSTOM_MINUTES}`}
          />
          {customValid === false && <Callout tone="warning">{t('c4b.long.refused')}</Callout>}
          {longNote !== null && <p className="text-xs text-secondary">{longNote}</p>}
          <Button type="button" onClick={() => void start()}>
            <Play className="h-4 w-4" aria-hidden /> {t('c4b.long.start')}
          </Button>
        </div>
      )}

      {/* ── Run ──────────────────────────────────────────────────────────── */}
      {(phase === 'running' || phase === 'paused') && (
        <div className="space-y-3">
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold tabular-nums text-strong">
              {clockText(display.kind === 'countdown' ? display.minutesLeft * 60 : 0)}
            </span>
            <span className="text-xs uppercase tracking-wide text-tertiary">
              {display.kind === 'countdown' ? t('c4b.long.left') : t('c4b.long.overtime')}
            </span>
          </div>
          <p className="text-sm text-secondary">
            {display.kind === 'countdown' &&
              `${t('c4b.long.left')}: ${lengthText(display.minutesLeft)}`}
            {display.kind === 'overtime' && t('c4b.long.overtimeValue', { n: display.minutes })}
            {display.kind === 'capped' && t('c4b.long.capped')}
          </p>
          <p className="text-xs text-tertiary">
            {t('c4b.long.elapsed')}: {t('c4b.long.minutes', { n: continuousMinutes })}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {phase === 'running' ? (
              <Button type="button" variant="ghost" onClick={pause}>
                <Pause className="h-4 w-4" aria-hidden /> {t('c4b.long.pause')}
              </Button>
            ) : (
              <Button type="button" onClick={resume}>
                <Play className="h-4 w-4" aria-hidden /> {t('c4b.long.resume')}
              </Button>
            )}
            {EXTENSION_OPTIONS_MIN.map((extra) => (
              <Button
                key={extra}
                type="button"
                variant="ghost"
                disabled={extensions.length >= MAX_EXTENSIONS}
                onClick={() => addExtension(extra)}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden /> {t('c4b.long.minutes', { n: extra })}
              </Button>
            ))}
            <Button
              type="button"
              variant="ghost"
              onClick={() => void finish(elapsedSeconds >= plannedMinutes * 60)}
            >
              <Square className="h-4 w-4" aria-hidden /> {t('c4b.long.end')}
            </Button>
          </div>

          {refused !== null && <Callout tone="warning">{refused}</Callout>}
          {promptText !== null && (
            <div className="flex items-center gap-2 rounded-xl border border-neutral-200/60 p-3 text-sm text-secondary dark:border-(--hub-border)/60">
              <span>{promptText}</span>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  turnOffPermanently()
                  setPromptsEnabled(false)
                  setPromptText(null)
                }}
              >
                {t('c4b.long.promptOff')}
              </Button>
            </div>
          )}
          {pauseQuestion !== null && phase === 'paused' && (
            <Callout tone="accent" title={pauseQuestion}>
              {t('c4b.long.pause')} / {t('c4b.long.end')}
            </Callout>
          )}
          {extensions.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-tertiary">
                {t('c4b.long.extensions')}
              </p>
              <ul className="text-xs text-secondary">
                {extensionList(extensions).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ── Wrap up ──────────────────────────────────────────────────────── */}
      {phase === 'ended' && ended !== null && wrap !== null && (
        <div className="space-y-3">
          <SectionHeader title={t('c4b.long.report')} />
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-tertiary">
                {t('c4b.long.planned')}
              </dt>
              <dd className="font-semibold text-strong">
                {t('c4b.long.minutes', { n: wrap.plannedMinutes })}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-tertiary">
                {t('c4b.long.actual')}
              </dt>
              <dd className="font-semibold text-strong">
                {t('c4b.long.minutes', { n: wrap.actualMinutes })}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-tertiary">
                {t('c4b.long.overtime')}
              </dt>
              <dd className="font-semibold text-strong">
                {t('c4b.long.minutes', { n: wrap.overtimeMinutes })}
              </dd>
            </div>
          </dl>
          {crossedMidnight(slices) && (
            <div className="space-y-1">
              <p className="text-sm text-secondary">{t('c4b.long.crossed')}</p>
              <ul className="text-xs text-secondary">
                {slices.map((slice) => (
                  <li key={slice.day}>
                    {t('c4b.long.dayRow', {
                      day: fmt.date(new Date(`${slice.day}T00:00:00`)),
                      minutes: slice.minutes,
                    })}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {longSessionNote !== null && <p className="text-xs text-secondary">{longSessionNote}</p>}
          {ended.extensions.length > 0 && (
            <ul className="text-xs text-secondary">
              {extensionList(ended.extensions).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <p className="text-xs text-tertiary">{COUNTING_STATEMENT}</p>
          <Button
            type="button"
            onClick={() => {
              setEnded(null)
              setExtensions([])
              setCustom('')
              setPhase('draft')
            }}
          >
            {t('c4b.long.start')}
          </Button>
        </div>
      )}

      {/* ── Shared display (AMB-3004, AMB-3006) ──────────────────────────── */}
      <div className="space-y-2 border-t border-neutral-200/60 pt-3 dark:border-(--hub-border)/60">
        <SectionHeader icon={Monitor} title={t('c4b.long.display')} />
        <Toggle
          label={t('c4b.long.roomTime')}
          checked={roomClockOn}
          onChange={(next) => setRoomClockOn(next)}
        />
        <p className="text-xs text-tertiary">
          {displayMode.label === 'room-time' ? t('c4b.long.roomTime') : t('c4.scene.window.label')}
        </p>
        <TextField
          label={t('c4b.long.displayLabel')}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        {violations.length > 0 && (
          <p className="text-xs text-secondary">{t('c4b.long.noAdvice')}</p>
        )}
        {claimsBenefit && <p className="text-xs text-secondary">{t('c4b.long.labelClaim')}</p>}
        <p className="text-xs text-tertiary">
          {wallClockSynchronised() === false ? t('c4b.long.noSync') : null}
        </p>
        <p className="text-xs text-tertiary">
          {usageTimesRecorded() === 'session-start-and-end' ? t('c4b.long.recorded') : null}
        </p>
      </div>
    </GlassPanel>
  )
}
