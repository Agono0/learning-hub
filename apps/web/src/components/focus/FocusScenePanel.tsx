'use client'

/**
 * The focus scene panel (spec 08 file 30, AMB-3000 to AMB-3006; spec 08 file 17,
 * AMB-1702 and AMB-1704). It is the screen a person looks at while a session
 * runs: the clock of the day, the scene dimming down to a readable floor, the
 * time-of-day window, the room clock on a shared screen, the clock-change note,
 * and the extensions that move the end of the session.
 *
 * The panel decides nothing. `@learning-hub/core/focus/scene` answers what to
 * show, `focus/long/extension` answers whether an extension is allowed, and
 * `focus/long/day-boundary` answers how a session that crosses midnight lands
 * on two days. The panel renders those answers and writes the settings the
 * person picks.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { CLOCK_FORMATS, type ClockFormat } from '@learning-hub/core/focus/clock/clock-display'
import { DIM_FLOOR, RESTORE_SECONDS, type DimRate } from '@learning-hub/core/focus/clock/dimming'
import {
  EXTENSION_OPTIONS_MIN,
  MAX_EXTENSIONS,
  MAX_TOTAL_MINUTES,
  extensionList,
  type Extension,
} from '@learning-hub/core/focus/long/extension'
import { crossedMidnight, splitAcrossDays } from '@learning-hub/core/focus/long/day-boundary'
import { contrastRatio, focusScene } from '@learning-hub/core/focus/scene'
import { currentNumerals, formatAppNumber } from '@/lib/format'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { Callout } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'

/** The panel's own colours, measured once here so the clock's contrast is a fact, not a hope. */
const SCENE_BG = '#0b1220'
const CLOCK_TEXT = '#e2e8f0'

/** Every hour a window boundary may take, in the reader's digits. */
const WINDOW_HOURS = Array.from({ length: 24 }, (_, hour) => hour)

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

type Session = { startedAt: string; plannedMinutes: number } | null

export interface FocusScenePanelProps {
  /** The running session, or null when nothing runs. */
  session: Session
  /** Seconds left on the page's own timer, so the panel never runs a second clock. */
  secondsLeft: number
  /** The block's planned length as the timer holds it, extensions included. */
  plannedMinutes: number
  /**
   * Move the end of the running block. The app's timer owns the rules and the record, so the
   * extension this panel offers is the same extension the immersive screen offers, and it lands on
   * the same session instead of a number only this panel can see.
   */
  onExtend: (minutes: number) => { ok: boolean; refused?: string }
}

export function FocusScenePanel({
  session,
  secondsLeft,
  plannedMinutes,
  onExtend,
}: FocusScenePanelProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const numerals = useStoredSetting<string>('language.numerals')
  const clockChoice = useStoredSetting<string>('focus.scene.clock')
  const dimChoice = useStoredSetting<string>('focus.scene.dim')
  const morning = useStoredSetting<number>('focus.scene.window-morning')
  const afternoon = useStoredSetting<number>('focus.scene.window-afternoon')
  const evening = useStoredSetting<number>('focus.scene.window-evening')
  const night = useStoredSetting<number>('focus.scene.window-night')
  const sceneName = useStoredSetting<string>('focus.scene.name')
  const sharedOn = useStoredSetting<boolean>('focus.shared.enabled') === true

  const [mounted, setMounted] = useState(false)
  const [now, setNow] = useState<Date | null>(null)
  const [tick, setTick] = useState(0)
  const [pinned, setPinned] = useState(false)
  const lastTouch = useRef<number | null>(null)
  const [extensions, setExtensions] = useState<Extension[]>([])
  const [refusal, setRefusal] = useState<string | null>(null)
  const sessionStartWall = useRef<number | null>(null)

  // The device time is read after mount: a server render has none, and the rule is
  // that no device time means no clock, never a guessed one.
  useEffect(() => {
    setMounted(true)
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  // One second of the panel's own, only while something moves: the dimming restore
  // window after a touch, or a session that needs its elapsed minutes recomputed.
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void tick
    if (lastTouch.current === null && session === null) return
    const id = window.setInterval(() => setTick((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [session, tick])

  // A new session resets the extensions and takes the wall clock reading that the
  // clock-change note compares the monotonic timer against.
  useEffect(() => {
    setExtensions([])
    setRefusal(null)
    sessionStartWall.current = session === null ? null : Date.now()
  }, [session?.startedAt])

  const running = session !== null
  const elapsedSeconds = running
    ? Math.max(0, session.plannedMinutes * 60 - Math.max(0, secondsLeft))
    : 0
  const elapsedMinutes = elapsedSeconds / 60
  const wallMinutes =
    sessionStartWall.current === null ? 0 : (Date.now() - sessionStartWall.current) / 60_000
  // Rule 3 of clock-change: a jump this large is noted. The timer itself is the
  // page's elapsed count, so the wall clock can only produce the note.
  const wallJumpMinutes = running && mounted ? wallMinutes - elapsedMinutes : 0

  const scene = focusScene({
    deviceTime: now,
    clockOverride: clockChoice as ClockFormat,
    workspaceFormat: locale.startsWith('ar') ? 'digital-12' : 'digital-24',
    locale,
    numerals: numerals === 'arab' ? 'arabic' : 'latin',
    textScale: 1,
    reducedMotion:
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches === true,
    dimStart: 1,
    elapsedMinutes,
    breakMinutes: 0,
    dimRate: dimChoice === 'off' ? null : (dimChoice as DimRate),
    dimPinned: pinned,
    secondsSinceInteraction:
      lastTouch.current === null ? null : (Date.now() - lastTouch.current) / 1000,
    boundaries: { morning, afternoon, evening, night },
    sceneSupportsVariants: true,
    hostClockOn: sharedOn,
    wallJumpMinutes,
    sceneName: sceneName.trim().length === 0 ? null : sceneName.trim(),
    clockContrastRatio: contrastRatio(CLOCK_TEXT, SCENE_BG),
  })

  const split = useMemo(() => {
    if (!running) return []
    const start = new Date(session.startedAt).getTime()
    if (!Number.isFinite(start)) return []
    return splitAcrossDays(start, start + elapsedSeconds * 1000, -new Date().getTimezoneOffset())
  }, [running, session?.startedAt, elapsedSeconds])

  const windowName = (key: string): string => t(`c4.scene.window.${key}`)
  const percent = Math.round(scene.brightness * 100)

  const addExtension = (minutes: number) => {
    if (session === null) return
    const result = onExtend(minutes)
    if (!result.ok) {
      setRefusal(result.refused ?? null)
      return
    }
    setRefusal(null)
    setExtensions((prev) => [...prev, { minutes, atSeconds: elapsedSeconds }])
  }

  return (
    <section
      className={`${GLASS} space-y-4 p-4`}
      onPointerMove={() => {
        // One restore window at a time: a pointer move every frame must not re-render every frame.
        const nowMs = Date.now()
        if (lastTouch.current !== null && nowMs - lastTouch.current < 1000) return
        lastTouch.current = nowMs
        setTick((n) => n + 1)
      }}
      aria-labelledby="focus-scene-title"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="focus-scene-title" className="text-sm font-semibold text-body">
            {t('c4.scene.title')}
          </h2>
          <p className="text-xs text-tertiary">{t('c4.scene.subtitle')}</p>
        </div>
        <span className="text-xs text-tertiary">
          {t('c4.scene.dim.brightness', { percent: formatAppNumber(percent) })}
        </span>
      </header>

      {/* The scene itself: one surface whose brightness is the curve's answer. */}
      <div
        className="relative flex min-h-32 items-center justify-center overflow-hidden rounded-xl border border-neutral-200/60 dark:border-(--hub-border)/60"
        style={{ backgroundColor: SCENE_BG, opacity: Math.max(0.25, scene.brightness) }}
      >
        {scene.clock.text === null ? (
          <p className="px-4 text-center text-xs text-tertiary dark:text-slate-300">
            {mounted ? t('c4.scene.clock.none') : ''}
          </p>
        ) : (
          <p
            role={scene.clock.role}
            aria-label={scene.clock.label}
            aria-live={scene.clock.live ? 'polite' : 'off'}
            className="font-mono text-4xl tabular-nums"
            style={{ color: CLOCK_TEXT, fontSize: `${1.6 * scene.clock.scale}rem` }}
          >
            {scene.clock.text}
          </p>
        )}
        {scene.room.shows && (
          <span className="absolute end-2 top-2 rounded bg-black/40 px-1.5 py-0.5 text-10 uppercase tracking-wide text-slate-200">
            {t('c4.scene.room.label')}
          </span>
        )}
      </div>

      {!scene.clock.contrastHolds && (
        <Callout tone="warning">
          {t('c4.scene.clock.contrastLow', { ratio: formatAppNumber(4.5) })}
        </Callout>
      )}

      {/* Clock format: four choices, off by default, and the device wins over the workspace. */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-secondary">{t('c4.scene.clock.label')}</p>
        <div className="flex flex-wrap gap-1.5">
          {CLOCK_FORMATS.map((format) => (
            <button
              key={format}
              type="button"
              aria-pressed={clockChoice === format}
              onClick={() => writeStoredSetting('focus.scene.clock', format)}
              className={`rounded-lg border px-2.5 py-1 text-xs ${
                clockChoice === format
                  ? 'border-hub-accent/40 bg-hub-accent/10 text-ac-text'
                  : 'border-neutral-200 text-tertiary dark:border-(--hub-border)'
              }`}
            >
              {t(
                format === 'off'
                  ? 'c4.scene.clock.off'
                  : format === 'digital-24'
                    ? 'c4.scene.digital24'
                    : format === 'digital-12'
                      ? 'c4.scene.digital12'
                      : 'c4.scene.analogue',
              )}
            </button>
          ))}
        </div>
        <p className="text-11 text-tertiary">{t('c4.scene.clock.notTimer')}</p>
      </div>

      {/* Dimming: off by default, two rates, a floor, a restore window, and a pin. */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-secondary">{t('c4.scene.dim.label')}</p>
        <div className="flex flex-wrap gap-1.5">
          {(['off', 'gentle', 'moderate'] as const).map((rate) => (
            <button
              key={rate}
              type="button"
              aria-pressed={dimChoice === rate}
              onClick={() => writeStoredSetting('focus.scene.dim', rate)}
              className={`rounded-lg border px-2.5 py-1 text-xs ${
                dimChoice === rate
                  ? 'border-hub-accent/40 bg-hub-accent/10 text-ac-text'
                  : 'border-neutral-200 text-tertiary dark:border-(--hub-border)'
              }`}
            >
              {t(`c4.scene.dim.${rate}`)}
            </button>
          ))}
          <label className="ms-1 flex items-center gap-1.5 text-xs text-tertiary py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(event) => setPinned(event.target.checked)}
            />
            {t('c4.scene.dim.pin')}
          </label>
        </div>
        <p className="text-11 text-tertiary">
          {t('c4.scene.dim.floor', { floor: formatAppNumber(Math.round(DIM_FLOOR * 100)) })}{' '}
          {t('c4.scene.dim.restored', { seconds: RESTORE_SECONDS })}
        </p>
      </div>

      {/* The scene's name, held to the no-claim rule: a name that promises a benefit
          or advises a time is not printed at all. */}
      <div className="space-y-1.5">
        <label className="flex items-center gap-2 text-xs font-medium text-secondary">
          {t('c4.scene.name.label')}
          <input
            type="text"
            className="input w-56"
            value={sceneName}
            maxLength={80}
            onChange={(event) => writeStoredSetting('focus.scene.name', event.target.value)}
          />
        </label>
        {!scene.sceneNameAllowed && (
          <p className="text-11 text-status-warning-text">{t('c4.scene.name.refused')}</p>
        )}
        {scene.sceneNameAllowed && scene.copyWarnings.length > 0 && (
          <p className="text-11 text-status-warning-text">
            {t('c4.scene.name.prohibited', { phrases: scene.copyWarnings.join(', ') })}
          </p>
        )}
      </div>

      {/* Time of day: a display setting, with the four hours the person chose. */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-secondary">{t('c4.scene.window.label')}</p>
        <p className="text-xs text-tertiary">
          {t('c4.scene.window.now', { window: windowName(scene.window) })}
          {scene.variant === null && ` · ${t('c4.scene.window.variantNone')}`}
        </p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['morning', morning, 'focus.scene.window-morning'],
              ['afternoon', afternoon, 'focus.scene.window-afternoon'],
              ['evening', evening, 'focus.scene.window-evening'],
              ['night', night, 'focus.scene.window-night'],
            ] as const
          ).map(([name, value, id]) => (
            <label key={name} className="flex items-center gap-1.5 text-xs leading-5 text-tertiary">
              {windowName(name)}
              {/* A native number input draws the browser's digits and never consults
                  language.numerals, so an Arabic reader got 12 5 17 21 beside Arabic words.
                  A select of the 24 hours, each formatted by formatAppNumber, keeps the
                  digits the reader asked for. */}
              <select
                className="input w-20"
                aria-label={windowName(name)}
                value={String(value)}
                onChange={(event) => writeStoredSetting(id, Number(event.target.value))}
              >
                {WINDOW_HOURS.map((hour) => (
                  <option key={hour} value={String(hour)}>
                    {formatAppNumber(hour)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {!scene.boundariesOk && <Callout tone="warning">{t('c4.scene.window.invalid')}</Callout>}
      </div>

      {/* The room clock: the host's time or nothing, and never a participant's. */}
      <p className="text-11 text-tertiary">
        {scene.room.shows ? t('c4.scene.room.host') : t('c4.scene.room.off')}
      </p>

      {/* A clock change is noted on the session, never corrected. */}
      {scene.notes.length > 0 && <Callout tone="neutral">{t('c4.scene.note.clockChange')}</Callout>}

      {/* Extension: the end moves, the timer does not restart. */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-secondary">{t('c4.scene.extend.title')}</p>
        {running ? (
          <>
            <div className="flex flex-wrap gap-1.5">
              {EXTENSION_OPTIONS_MIN.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => addExtension(minutes)}
                  className="rounded-lg border border-neutral-200 px-2.5 py-1 text-xs text-secondary dark:border-(--hub-border)"
                >
                  {t('c4.scene.extend.minutes', { minutes: minutes })}
                </button>
              ))}
            </div>
            <p className="text-11 text-tertiary">
              {t('c4.scene.extend.planned', { minutes: plannedMinutes })}
            </p>
            {extensions.length > 0 && (
              <p className="text-11 text-tertiary">
                {t('c4.scene.extend.list', { list: extensionList(extensions).join(', ') })}
              </p>
            )}
            <p className="text-11 text-tertiary">
              {t('c4.scene.extend.max', {
                count: MAX_EXTENSIONS,
                minutes: MAX_TOTAL_MINUTES,
              })}
            </p>
            {refusal !== null && (
              <p className="text-11 text-status-warning-text">
                {t('c4.scene.extend.refused', { reason: refusal })}
              </p>
            )}
          </>
        ) : (
          <p className="text-11 text-tertiary">{t('c4.scene.extend.idle')}</p>
        )}
      </div>

      {/* A session that crosses midnight lands on both days, once each. */}
      {crossedMidnight(split) && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-secondary">{t('c4.scene.daySplit.title')}</p>
          <ul className="text-11 text-tertiary">
            {split.map((slice) => (
              <li key={slice.day}>
                {t('c4.scene.daySplit.line', {
                  day: slice.day,
                  minutes: slice.minutes,
                })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/**
 * Focus time by day (spec 08 file 17, AMB-1704): the report's day totals, with a
 * session that crossed midnight split across the days it was spent. The session
 * record stays one row; only these totals are split.
 */
export function FocusDayTotals({
  sessions,
}: {
  sessions: { id: number; startedAt: string; minutes: number }[]
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const totals = useMemo(() => {
    const offset = -new Date().getTimezoneOffset()
    const byDay = new Map<string, number>()
    for (const session of sessions) {
      const start = new Date(session.startedAt).getTime()
      if (!Number.isFinite(start)) continue
      for (const slice of splitAcrossDays(start, start + session.minutes * 60_000, offset)) {
        byDay.set(slice.day, (byDay.get(slice.day) ?? 0) + slice.minutes)
      }
    }
    return [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 7)
  }, [sessions])

  if (!mounted) return null

  return (
    <div className={`${GLASS} space-y-2 p-4`}>
      <h3 className="text-sm font-semibold text-body">{t('c4.scene.dayTotals.title')}</h3>
      {totals.length === 0 ? (
        <p className="text-xs text-tertiary">{t('c4.scene.dayTotals.empty')}</p>
      ) : (
        <ul className="space-y-1 text-xs text-secondary">
          {totals.map(([day, minutes]) => (
            <li key={day} className="flex items-center justify-between gap-3">
              {/* The stored key is a calendar day, not a date to print: read as `2026-12-07` it
                  disagrees with every other date on the page. The long style is the one the session
                  rows above use ("December 7, 2026"), and the key is read in UTC so a day does not
                  slide west of UTC. */}
              <span>
                {formatMoment(day, locale ?? currentAppLocale(), 'date', {
                  timeZone: 'UTC',
                  numerals: currentNumerals(),
                  format: { dateStyle: 'long' },
                }) ?? day}
              </span>
              <span className="tabular-nums">
                {t('c4.scene.dayTotals.row', { minutes: minutes })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
