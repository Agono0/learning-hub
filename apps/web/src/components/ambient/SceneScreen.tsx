'use client'

/**
 * Immersive scene screen (AMB-002): full-viewport scene with the timer and
 * fading controls above the background layer.
 *
 * The timer on this screen is the app's one focus session, not a second one: the screen renders the
 * remaining time, the task and the pause state it is given, and every control it draws calls back
 * into that session (`onStartSession`, `onPauseSession`, `onResumeSession`, `onExtendSession`,
 * `onEndSession`). A block started on the Focus Time page keeps running here, an extension taken
 * here moves the end the Focus Time page shows, and a block ended here is recorded like any other.
 * With no block running the screen starts one instead of counting a timer of its own (spec 08 file
 * 193, AMB-19300 rule 4: a scene played outside a session never starts a timer).
 *
 * - Controls fade after 5 s without pointer movement and return on movement,
 *   any key, or a tap (AMB-002.2).
 * - Keys: `F` toggles browser fullscreen, `Space` pauses or resumes the block (and starts one when
 *   none runs), `M` mutes the mixer, `Esc` exits (AMB-002 summary).
 * - The timer never hides while running: it sits on a scrim with a minimum
 *   contrast backing, and an aria-live region announces state changes
 *   without scene noise (AMB-002 acceptance 1 and 3).
 * - The clock of the day follows the format chosen on the Focus Time page (`focus.scene.clock`,
 *   spec 08 file 30): the two screens show one choice, not two.
 * - Below the narrowest phone width the screen keeps the timer, the pause control and the scene
 *   name and moves the rest behind one control (AMB-6401 rules 1, 2 and 3); in a window too small
 *   for the timer it shows minutes and says the seconds are hidden (AMB-6403 rule 2). The session
 *   runs at every size (AMB-6403 rule 1).
 *
 * Gaps for the next pass: scrim strength is fixed instead of computed from
 * background luminance (AMB-002.3), and the opt-in wake lock (AMB-002.5)
 * is not wired yet.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Square,
  TimerReset,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { formatAppNumber } from '@/lib/format'
import { type Scene } from '@learning-hub/core/ambient/scene'
import { contentName } from '@learning-hub/core/ambient/content-names'
import { clockText, type ClockFormat } from '@learning-hub/core/focus/clock/clock-display'
import { EXTENSION_OPTIONS_MIN } from '@learning-hub/core/focus/long/extension'
import {
  APP_TAB_TITLE,
  sessionTitle,
  sessionTitleActive,
} from '@learning-hub/core/ambient/session-title'
import { formatDocumentTitle, routeTitleKey, shouldWriteTitle } from '@/lib/route-titles'
import { ambientEngine } from '@/lib/ambient-engine'
import { SceneAudioControl } from '@/components/ambient/SceneAudioControl'
import { SceneTaskStrip } from '@/components/ambient/SceneTaskStrip'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { AmbientFace } from './AmbientFace'
import { SceneBackgroundView } from './SceneBackground'
import { SceneOverlays } from './SceneOverlays'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useSceneLayout } from './useSceneLayout'
import './ambient-lane-catalogs'

/** Fixed focus durations for the named timer presets. */
const PRESET_FOCUS_MINUTES: Record<string, number | undefined> = {
  'pomodoro-25-5': 25,
  'extended-50-10': 50,
  'deep-90-20': 90,
}

const CONTROLS_HIDE_MS = 5000
/** The scene length used when the scene is open-ended (`flow`) or has no length of its own. */
const DEFAULT_SESSION_MINUTES = 25
/** The master volume the unmute control restores when the scene itself stores none. */
const UNMUTED_MASTER_VOLUME = 0.5
/** How long the end control stays armed before it goes back to "End session". */
const END_ARM_MS = 5000

/** The block the app is running, as this screen needs it. */
export interface SceneSessionView {
  /** Seconds left in the block. */
  remaining: number
  /** The block's planned length, extensions included. */
  plannedMinutes: number
  paused: boolean
  /** The block is between focus blocks: a break is running, so it cannot be extended or ended. */
  inBreak: boolean
  task: string | null
}

export function SceneScreen({
  scene,
  onlineScenesEnabled = false,
  onExit,
  moreOpen = false,
  onToggleMore,
  session = null,
  onStartSession,
  onPauseSession,
  onResumeSession,
  onExtendSession,
  onEndSession,
}: {
  scene: Scene
  /** Mirrors the Online scenes opt-in setting (AMB-011.2). */
  onlineScenesEnabled?: boolean
  onExit: () => void
  /** Whether the controls moved off the first view are open (AMB-6401 rule 1). */
  moreOpen?: boolean
  onToggleMore?: () => void
  /** The focus block this screen is showing, or null when none runs. */
  session?: SceneSessionView | null
  /** Start a block at this length; the scene's own length is the default. */
  onStartSession?: (minutes: number) => void
  onPauseSession?: () => void
  onResumeSession?: () => void
  /** Move the end of the running block; the answer says whether the core rules allowed it. */
  onExtendSession?: (minutes: number) => { ok: boolean; refused?: string }
  /** End the running block now (the minutes spent are kept). */
  onEndSession?: () => void
}) {
  const sceneMinutes =
    scene.timer.kind === 'custom'
      ? scene.timer.focusMinutes
      : scene.timer.kind === 'flow'
        ? undefined
        : PRESET_FOCUS_MINUTES[scene.timer.kind]
  const startMinutes = sceneMinutes ?? DEFAULT_SESSION_MINUTES
  const layout = useSceneLayout()

  const [controlsVisible, setControlsVisible] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)
  // Whether this browser can go fullscreen at all. Read after mount, never assumed: a webview
  // without the API must not draw a control that cannot act.
  const [canFullscreen, setCanFullscreen] = useState(false)
  const [muted, setMuted] = useState(scene.mixer.masterVolume === 0)
  const [announcement, setAnnouncement] = useState('')
  const [extendOpen, setExtendOpen] = useState(false)
  const [endArmed, setEndArmed] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [clockNow, setClockNow] = useState<Date | null>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const endArmTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // The last title this screen wrote, so the shared slot can tell ours from another writer's.
  const titleWritten = useRef<string | null>(null)
  const pathname = usePathname()
  const locale = useStoredSetting<string>('language.locale')
  // The clock format is the Focus Time page's setting, read here so both screens agree.
  const clockChoice = useStoredSetting<string>('focus.scene.clock') as ClockFormat
  const numerals = useStoredSetting<string>('language.numerals')
  // The scene document carries the English name; the reviewed Arabic name and
  // the English fallback come from the content-name table (AMB-956).
  const sceneLabel = contentName(scene.id, locale).name || scene.name
  const running = session !== null && !session.paused

  // Audio starts only from the play control (AMB-104 rule 1: no autoplay,
  // a deep-linked scene shows a play button instead). SceneAudioControl owns
  // the AudioSession that drives the engine.

  // Auto-hide controls after 5 s of stillness; any pointer or key shows them.
  useEffect(() => {
    const show = () => {
      setControlsVisible(true)
      if (hideTimer.current) clearTimeout(hideTimer.current)
      hideTimer.current = setTimeout(() => setControlsVisible(false), CONTROLS_HIDE_MS)
    }
    show()
    window.addEventListener('pointermove', show)
    window.addEventListener('pointerdown', show)
    window.addEventListener('keydown', show)
    return () => {
      window.removeEventListener('pointermove', show)
      window.removeEventListener('pointerdown', show)
      window.removeEventListener('keydown', show)
      if (hideTimer.current) clearTimeout(hideTimer.current)
    }
  }, [])

  // The clock of the day is read after mount (no device time on the server) and re-read once a
  // minute, which is the interval the clock format itself states.
  useEffect(() => {
    if (clockChoice === 'off') return
    setClockNow(new Date())
    const id = setInterval(() => setClockNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [clockChoice])
  const clock = clockText(clockNow, clockChoice, locale, numerals)

  // One translator per locale; the callbacks below list it, so it must be stable.
  const { t } = useAppTranslator(locale)

  // The note card draws from the user's own saved quotes (local, nothing is fetched from outside).
  const quotes = useQuery({
    queryKey: ['ambient-note-quotes'],
    queryFn: () => apiGet<{ quotes: { text: string; hidden?: boolean }[] }>('/api/quotes?mode=all'),
    staleTime: 60_000,
  })
  const noteLines = useMemo(
    () => (quotes.data?.quotes ?? []).filter((q) => !q.hidden).map((q) => q.text),
    [quotes.data],
  )

  const announce = useCallback((text: string) => setAnnouncement(text), [])

  /**
   * The mixer the scene's sounds start with: the scene's own, at the volume this screen's mute
   * control set. Handing the audio control the scene's stored mixer instead lost the tap - a fresh
   * scene stores 0, so unmuting and then starting the sounds came back silent while the button
   * said "Mute". Memoised because the audio control restarts on a new object.
   */
  const audioMixer = useMemo(
    () => ({
      ...scene.mixer,
      masterVolume: muted ? 0 : scene.mixer.masterVolume || UNMUTED_MASTER_VOLUME,
    }),
    [scene.mixer, muted],
  )

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      return
    }
    // The button's state follows the browser (`fullscreenchange` below), never the tap, so a
    // request the platform refuses cannot leave a control claiming the screen is full.
    const request = document.documentElement.requestFullscreen?.()
    if (request !== undefined) void request.catch(() => setFullscreen(false))
  }, [])

  // Fullscreen is the browser's to give. Some Android webviews answer neither way, so the control
  // is drawn only where the API exists, and its state is re-read from the document instead of
  // being remembered from the last tap.
  useEffect(() => {
    setCanFullscreen(
      document.fullscreenEnabled !== false &&
        typeof document.documentElement.requestFullscreen === 'function',
    )
    const sync = () => setFullscreen(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m
      void ambientEngine.applyMixer({
        ...scene.mixer,
        masterVolume: next ? 0 : scene.mixer.masterVolume || UNMUTED_MASTER_VOLUME,
      })
      announce(next ? t('ambient.screen.mixerMuted') : t('ambient.screen.mixerUnmuted'))
      return next
    })
  }, [scene, announce, t])

  /** Start, pause or resume the one block, whichever this screen can do right now. */
  const toggleRunning = useCallback(() => {
    if (session === null) {
      onStartSession?.(startMinutes)
      announce(t('ambient.screen.session.started'))
      return
    }
    if (session.paused) {
      onResumeSession?.()
      announce(t('ambient.screen.timerRunning'))
    } else {
      onPauseSession?.()
      announce(t('ambient.screen.timerPaused'))
    }
  }, [session, onStartSession, onPauseSession, onResumeSession, startMinutes, announce, t])

  const extend = (minutes: number) => {
    const result = onExtendSession?.(minutes)
    setExtendOpen(false)
    if (!result) return
    if (result.ok) {
      setRefusal(null)
      announce(t('ambient.screen.session.extended', { minutes }))
      return
    }
    setRefusal(result.refused ?? null)
    announce(t('ambient.screen.session.extendRefused', { reason: result.refused ?? '' }))
  }

  // Ending a block is the one control here that cannot be undone, so it asks once.
  const armEnd = () => {
    if (!endArmed) {
      setEndArmed(true)
      if (endArmTimer.current) clearTimeout(endArmTimer.current)
      endArmTimer.current = setTimeout(() => setEndArmed(false), END_ARM_MS)
      return
    }
    if (endArmTimer.current) clearTimeout(endArmTimer.current)
    setEndArmed(false)
    setRefusal(null)
    onEndSession?.()
    announce(t('ambient.screen.session.ended'))
  }
  useEffect(
    () => () => {
      if (endArmTimer.current) clearTimeout(endArmTimer.current)
    },
    [],
  )

  // Keyboard shortcuts (AMB-002.2). Esc exits; the rest mirror the buttons.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'f' || event.key === 'F') toggleFullscreen()
      else if (event.key === 'm' || event.key === 'M') toggleMute()
      else if (event.key === ' ') {
        event.preventDefault()
        toggleRunning()
      } else if (event.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleFullscreen, toggleMute, toggleRunning, onExit])

  const remaining = session?.remaining ?? 0
  const totalSeconds = session !== null ? session.plannedMinutes * 60 : 0
  const done = session !== null && remaining === 0

  // The tab carries a running session's time so it reads from another tab; at
  // zero or with no session the route's own title stands (AMB-12200). The route
  // title (PGT-001) and a tracked task's title share `document.title`, so this
  // takes the slot only when it is free or already ours, the rule RouteTitle
  // follows, and hands it back on the way out.
  const routeTitle = useMemo(() => {
    const key = routeTitleKey(pathname ?? '/')
    return key ? formatDocumentTitle(t(key)) : APP_TAB_TITLE
  }, [pathname, t])

  useEffect(() => {
    const target = sessionTitleActive(running ? remaining : null)
      ? sessionTitle(remaining, locale, numerals)
      : routeTitle
    if (!shouldWriteTitle(document.title, titleWritten.current)) return
    if (document.title !== target) document.title = target
    titleWritten.current = target
    return () => {
      document.title = routeTitle
      titleWritten.current = routeTitle
    }
  }, [running, remaining, routeTitle])

  useEffect(() => {
    if (done) announce(t('ambient.screen.complete'))
  }, [done, announce, t])

  return (
    <div
      className="fixed inset-0 z-50 bg-black"
      role="dialog"
      aria-label={t('ambient.screen.dialog', { name: sceneLabel })}
    >
      <SceneBackgroundView
        background={scene.background}
        onlineScenesEnabled={onlineScenesEnabled}
      />
      <SceneOverlays overlays={scene.overlays} />

      {/* Contrast scrim behind the timer and controls (AMB-002 acceptance 1:
          fixed strength this pass; luminance-adaptive is a listed gap). */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/60 to-transparent" />

      {/* The clock of the day, in the format the Focus Time page chose (spec 08 file 30). */}
      {clock !== null && (
        <p
          data-scene-clock={clockChoice}
          className="pointer-events-none absolute start-4 top-4 z-[55] rounded-full bg-black/45 px-3 py-1.5 text-sm tabular-nums text-white/80 backdrop-blur"
        >
          {clock}
        </p>
      )}

      {/* Timer: always visible while running, on a contrast backing. */}
      {/* The controls row above wraps to two lines below `sm`, so the card sits under it there
          instead of behind its second line (AMB-6401). */}
      <div
        data-layout={layout}
        data-scene-session={session === null ? 'none' : session.paused ? 'paused' : 'running'}
        className={`absolute left-1/2 -translate-x-1/2 rounded-2xl bg-black/45 py-4 text-center backdrop-blur-sm ${
          layout === 'full' || moreOpen
            ? 'top-32 px-8 sm:top-16'
            : layout === 'minutes-only'
              ? 'top-4 px-4'
              : 'top-16 px-4'
        }`}
      >
        {session === null ? (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm text-white/80">{t('ambient.screen.session.none')}</p>
            <button
              type="button"
              onClick={() => {
                onStartSession?.(startMinutes)
                announce(t('ambient.screen.session.started'))
              }}
              className="min-h-11 rounded-full bg-white/15 px-4 py-2 text-sm font-medium text-white hover:bg-white/25"
            >
              {t('ambient.screen.session.start', { minutes: formatAppNumber(startMinutes) })}
            </button>
          </div>
        ) : (
          <>
            <p
              role="timer"
              aria-label={t('ambient.screen.session.remaining')}
              className={`whitespace-nowrap font-light tabular-nums text-white ${
                layout === 'minutes-only' ? 'text-5xl' : 'text-6xl'
              }`}
            >
              {layout === 'minutes-only' ? (
                formatAppNumber(Math.floor(remaining / 60), { useGrouping: false })
              ) : (
                <>
                  {formatAppNumber(Math.floor(remaining / 60), { useGrouping: false })}:
                  {formatAppNumber(remaining % 60, {
                    minimumIntegerDigits: 2,
                    useGrouping: false,
                  })}
                </>
              )}
            </p>
            <p className="mt-1 text-xs uppercase tracking-widest text-white/70">
              {/* AMB-6401 rule 4: a label that does not fit is shortened, never cut with an ellipsis. */}
              {layout === 'full' ? sceneLabel : sceneLabel.split(/\s+/)[0]}
            </p>
            {/* The block's own task, so the screen that runs the block names it. */}
            {session.task !== null && session.task !== '' && (
              <p
                data-scene-task
                className="mx-auto mt-1 max-w-[24ch] truncate text-xs text-white/80"
                title={session.task}
              >
                {session.task}
              </p>
            )}
            {session.inBreak && (
              <p className="mt-1 text-10 uppercase tracking-widest text-status-success-text">
                {t('ambient.screen.session.break')}
              </p>
            )}
            {session.paused && (
              <p className="mt-1 text-10 uppercase tracking-widest text-status-warning-text">
                {t('ambient.screen.timerPaused')}
              </p>
            )}
            {layout === 'minutes-only' && (
              <p className="mt-1 text-10 text-white/70">{t('ambient.screen.secondsHidden')}</p>
            )}
          </>
        )}
      </div>

      {layout === 'full' && (
        <AmbientFace
          timerText={null}
          sessionRunning={running}
          notes={noteLines}
          paused={session?.paused ?? false}
          elapsedMs={session === null ? 0 : Math.max(0, totalSeconds - remaining) * 1000}
        />
      )}

      {/* Task strip (AMB-040): the task system's own list, one tap to tick off.
          It fades with the controls so the scene stays the picture. */}
      <div
        className={`absolute bottom-24 start-4 hidden transition-opacity duration-500 sm:block ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <SceneTaskStrip />
      </div>

      {/* What the block did with the last control pressed, for a screen reader and for the
          person who cannot see the refusal line under the controls. */}
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* The extension choices, over the scene, in the same shape as the other controls. */}
      {extendOpen && session !== null && (
        <div className="absolute inset-x-4 bottom-24 z-[55] mx-auto flex max-w-md flex-wrap justify-center gap-2 rounded-2xl bg-black/70 p-3 backdrop-blur">
          {EXTENSION_OPTIONS_MIN.map((minutes) => (
            <button
              key={minutes}
              type="button"
              onClick={() => extend(minutes)}
              className="min-h-11 rounded-full bg-white/15 px-4 text-sm font-medium text-white hover:bg-white/25"
            >
              {t('ambient.screen.session.extendBy', { minutes: formatAppNumber(minutes) })}
            </button>
          ))}
        </div>
      )}
      {refusal !== null && (
        <p
          role="status"
          className="absolute inset-x-4 bottom-40 z-[55] mx-auto max-w-md rounded-xl bg-black/70 px-3 py-2 text-center text-xs text-status-warning-text backdrop-blur"
        >
          {t('ambient.screen.session.extendRefused', { reason: refusal })}
        </p>
      )}

      {/* Controls: fade out after 5 s idle, return on any activity. The row is the screen's only
          way to act, so it paints above every scene layer (the face box sits at z-10, the quality
          notice at z-80 is pointer-events-none). A layer over this row made all five controls look
          live and do nothing. */}
      <div
        data-scene-controls
        className={`absolute inset-x-0 bottom-6 z-[55] flex justify-center gap-2 transition-opacity duration-500 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {(layout === 'full' || moreOpen) && <SceneAudioControl mixer={audioMixer} />}
        {(
          [
            {
              label:
                session === null
                  ? t('ambient.screen.session.startShort')
                  : session.paused
                    ? t('ambient.screen.play')
                    : t('ambient.screen.pause'),
              icon: session !== null && !session.paused ? Pause : Play,
              onClick: toggleRunning,
            },
            {
              label: muted ? t('ambient.screen.unmute') : t('ambient.screen.mute'),
              icon: muted ? VolumeX : Volume2,
              onClick: toggleMute,
              extra: true,
            },
            {
              label: fullscreen
                ? t('ambient.screen.exitFullscreen')
                : t('ambient.screen.fullscreen'),
              icon: fullscreen ? Minimize : Maximize,
              onClick: toggleFullscreen,
              extra: true,
              needsFullscreen: true,
            },
            {
              label: t('ambient.screen.session.extend'),
              icon: TimerReset,
              onClick: () => setExtendOpen((open) => !open),
              extra: true,
              onlyWithSession: true,
            },
            {
              label: endArmed
                ? t('ambient.screen.session.endConfirm')
                : t('ambient.screen.session.end'),
              icon: Square,
              onClick: armEnd,
              extra: true,
              onlyWithSession: true,
              armed: endArmed,
            },
            { label: t('ambient.screen.exit'), icon: X, onClick: onExit, extra: false },
          ] as const
        )
          .filter((item) => !('extra' in item) || !item.extra || layout === 'full' || moreOpen)
          // A control the platform cannot honour is not drawn at all (no fullscreen API in this
          // webview), rather than drawn live and doing nothing.
          .filter((item) => !('needsFullscreen' in item) || !item.needsFullscreen || canFullscreen)
          .filter(
            (item) =>
              !('onlyWithSession' in item) ||
              !item.onlyWithSession ||
              (session !== null && !session.inBreak),
          )
          .map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              aria-label={item.label}
              title={item.label}
              className={`rounded-full p-3 text-white/90 backdrop-blur-sm transition-colors hover:bg-black/70 ${
                'armed' in item && item.armed ? 'bg-amber-500/40' : 'bg-black/50'
              }`}
            >
              <item.icon className="h-5 w-5" />
            </button>
          ))}
        {layout !== 'full' && layout !== 'minutes-only' && onToggleMore && (
          <button
            type="button"
            onClick={onToggleMore}
            aria-expanded={moreOpen}
            className="min-h-11 rounded-full bg-black/50 px-3 text-xs font-medium text-white/90 backdrop-blur-sm transition-colors hover:bg-black/70"
          >
            {t('ambient.screen.more')}
          </button>
        )}
      </div>
    </div>
  )
}
