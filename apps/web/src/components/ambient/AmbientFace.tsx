'use client'

/**
 * The ambient face (unit T7): the clock and date, the live sources, one note card and the night
 * dimming, drawn from a single `ambientFace` plan so nothing here decides on its own. With no
 * scene set up it draws the empty-screen plan instead (clock, a gradient, an offline line that
 * fades, a one-time text hint) and never an error page.
 */

import { useEffect, useState } from 'react'
import { clockSettingsSchema, type ClockSettings } from '@learning-hub/core/ambient/clock'
import { ambientFace } from '@learning-hub/core/ambient/face'
import { OFFLINE_NOTE_FADE_MS } from '@learning-hub/core/ambient/empty-screen'
import type { SourceState } from '@learning-hub/core/ambient/sources'

import { useLocalJson } from '@/lib/local-json'
import { useStoredSetting } from '@/lib/settings-store'
import { useScenePower } from './useScenePower'
import { useAppTranslator } from '@/lib/use-app-translator'
import './ambient-lane-catalogs'
import { readerDayKey } from '@/lib/reader-day'

export interface FaceSettings {
  clock: ClockSettings
  showNote: boolean
  dim: number
  hintSeen: boolean
}

function readFace(raw: unknown): FaceSettings {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<FaceSettings>
  const clock = clockSettingsSchema.safeParse(r.clock ?? {})
  return {
    clock: clock.success ? clock.data : clockSettingsSchema.parse({}),
    showNote: r.showNote === true,
    dim: typeof r.dim === 'number' ? Math.min(0.6, Math.max(0, r.dim)) : 0.4,
    hintSeen: r.hintSeen === true,
  }
}

const MINUTE = 60_000

export function AmbientFace({
  timerText,
  sessionRunning,
  notes,
  empty = false,
  paused = false,
  elapsedMs = 0,
}: {
  /** The session timer text, or null with no session. */
  timerText: string | null
  sessionRunning: boolean
  notes: readonly string[]
  /** True on the page's no-scene state: draws the empty-screen plan. */
  empty?: boolean
  paused?: boolean
  elapsedMs?: number
}) {
  const locale = useStoredSetting<string>('language.locale')
  // The clock's digits follow the app-wide numeral setting (spec 13.11: numerals follow the user's
  // number setting, with no separate clock switch). `auto` and `latn` are Western digits, which is
  // the same resolution `formatNumber` makes for the rest of the app; only `arab` changes them.
  const numeralPreference = useStoredSetting<string>('language.numerals')
  const clockNumerals: ClockSettings['numerals'] = numeralPreference === 'arab' ? 'arab' : 'latn'
  const { t, dir } = useAppTranslator(locale)
  const [settings, setSettings] = useLocalJson('ambient.face', readFace)
  const power = useScenePower()
  const [now, setNow] = useState(() => new Date())
  const [previous, setPrevious] = useState<number | undefined>(undefined)
  const [lastInput, setLastInput] = useState(() => Date.now())
  const [offline, setOffline] = useState(false)
  const [noteFading, setNoteFading] = useState(false)
  const [panel, setPanel] = useState(false)

  const cadence = settings.clock.seconds ? 1000 : MINUTE
  useEffect(() => {
    const id = setInterval(() => {
      setNow((prev) => {
        setPrevious(prev.getTime())
        return new Date()
      })
    }, cadence)
    return () => clearInterval(id)
  }, [cadence])

  useEffect(() => {
    const touch = () => setLastInput(Date.now())
    window.addEventListener('pointermove', touch)
    window.addEventListener('keydown', touch)
    return () => {
      window.removeEventListener('pointermove', touch)
      window.removeEventListener('keydown', touch)
    }
  }, [])

  useEffect(() => {
    const read = () => setOffline(!navigator.onLine)
    read()
    window.addEventListener('online', read)
    window.addEventListener('offline', read)
    return () => {
      window.removeEventListener('online', read)
      window.removeEventListener('offline', read)
    }
  }, [])

  const states: SourceState[] = [
    { source: 'clock', enabled: true },
    { source: 'timer', enabled: timerText !== null, text: timerText },
    { source: 'note', enabled: settings.showNote, text: settings.showNote ? 'note' : null },
  ]
  const day = readerDayKey(now)
  const face = ambientFace({
    now,
    previousMs: previous,
    locale,
    direction: dir,
    clock: { ...settings.clock, numerals: clockNumerals },
    viewportPx: typeof window === 'undefined' ? 1000 : window.innerWidth,
    sources: states,
    notes: notes.map((text) => ({ text })),
    day,
    elapsedMs,
    sharedSpace: false,
    paused,
    dimLevel: settings.dim,
    keepAwake: sessionRunning,
    idleMs: Date.now() - lastInput,
    minutesOfDay: now.getHours() * 60 + now.getMinutes(),
    clockColor: [245, 245, 245],
    surfaceColor: [20, 22, 30],
    reducedMotion:
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    hidden: power.paused && typeof document !== 'undefined' && document.hidden,
    lowBattery: power.paused,
    motion: 'fade',
    motionMs: 900,
    sessionRunning,
    offline,
    cachedData: false,
    firstUse: !settings.hintSeen,
    themeLoaded: true,
  })

  // The offline line fades after its allotted time, then stays gone for this visit.
  const offlineKey = face.empty.offlineNoteKey
  useEffect(() => {
    if (!offlineKey) return
    setNoteFading(false)
    const id = setTimeout(
      () => setNoteFading(true),
      face.empty.offlineNoteFadeMs ?? OFFLINE_NOTE_FADE_MS,
    )
    return () => clearTimeout(id)
  }, [offlineKey, face.empty.offlineNoteFadeMs])

  const rgb = (c: readonly [number, number, number]) => `rgb(${c[0]} ${c[1]} ${c[2]})`
  const fade = face.motion.animate ? face.motion.durationMs : 0
  const timer = face.sources.find((s) => s.source === 'timer')

  return (
    <>
      {empty ? (
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-indigo-950 to-neutral-900"
        />
      ) : null}
      {/* The face is a surface, and this box takes every tap inside it so it can scroll. It stops
          at `bottom-24`, above the transport row (which sits at `bottom-6` and is 44px tall): a
          surface that reached the bottom edge drew over the controls and swallowed all five of
          them, so the whole row looked live and did nothing. Decoration never covers the
          one place the screen can be acted on. */}
      <div
        className={`absolute inset-x-0 ${empty ? 'top-4 bottom-0' : 'top-1/3 bottom-24'} z-10 pointer-events-auto flex flex-col items-center gap-3 overflow-y-auto px-2 pb-6 text-center`}
        data-scene-face
        data-fallback={face.fallback ?? 'none'}
      >
        {/* Only what the scene shows is dimmed: the dismiss and settings controls stay full strength. */}
        <div
          className="flex flex-col items-center gap-3"
          style={{ color: rgb(face.dim.clock), opacity: 1 - face.dim.level * 0.5 }}
        >
          <p
            className="font-light tabular-nums"
            style={{
              fontSize: face.clockPx,
              transition: face.clockSnap ? 'none' : `opacity ${fade}ms`,
            }}
            dir="ltr"
            data-testid="ambient-clock"
          >
            {face.clock.time}
          </p>
          {face.clock.date ? <p className="text-sm opacity-80">{face.clock.date}</p> : null}
          {timer ? <p className="text-2xl tabular-nums opacity-90">{timer.text}</p> : null}
          {face.note ? (
            <p
              className="max-w-xl px-6 text-lg italic opacity-90"
              dir={face.noteDirection === 'mixed' ? 'auto' : face.noteDirection}
              style={{ transition: `opacity ${fade}ms` }}
            >
              {face.note}
            </p>
          ) : null}
          {empty && offlineKey && !noteFading ? (
            <p
              className="text-xs opacity-70"
              style={{ transition: `opacity ${OFFLINE_NOTE_FADE_MS}ms` }}
            >
              {t(offlineKey)}
            </p>
          ) : null}
        </div>
        {empty && face.empty.hintKey ? (
          <div className="dark flex flex-col items-center gap-1 text-sm text-white">
            <p>{t(face.empty.hintKey)}</p>
            <button
              type="button"
              className="rounded-full border border-white bg-white/10 px-3 py-0.5 text-white"
              onClick={() => setSettings({ ...settings, hintSeen: true })}
            >
              {t('t7.face.dismiss')}
            </button>
          </div>
        ) : null}
        <button
          type="button"
          className="dark rounded-full bg-black/40 px-3 py-1 text-xs text-white"
          onClick={() => setPanel((p) => !p)}
          aria-expanded={panel}
        >
          {t('t7.face.settings')}
        </button>
        {panel ? (
          <div className="dark space-y-2 rounded-2xl bg-black/60 p-4 text-start text-xs text-white/90">
            <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={settings.clock.seconds}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    clock: { ...settings.clock, seconds: e.target.checked },
                  })
                }
              />
              {t('t7.face.seconds')}
            </label>
            <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={settings.clock.hourFormat === 'h12'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    clock: { ...settings.clock, hourFormat: e.target.checked ? 'h12' : 'h24' },
                  })
                }
              />
              {t('t7.face.h12')}
            </label>
            <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={settings.clock.dateStyle !== 'none'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    clock: { ...settings.clock, dateStyle: e.target.checked ? 'short' : 'none' },
                  })
                }
              />
              {t('t7.face.date')}
            </label>
            <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={settings.showNote}
                onChange={(e) => setSettings({ ...settings, showNote: e.target.checked })}
              />
              {t('t7.face.note')}
            </label>
            <label className="flex items-center gap-2">
              {t('t7.face.dim')}
              <input
                type="range"
                min={0}
                max={0.6}
                step={0.05}
                value={settings.dim}
                onChange={(e) => setSettings({ ...settings, dim: Number(e.target.value) })}
              />
            </label>
          </div>
        ) : null}
      </div>
    </>
  )
}
