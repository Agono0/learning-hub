'use client'

/**
 * Immersive scene screen (AMB-002): full-viewport scene with the timer and
 * fading controls above the background layer.
 *
 * - Controls fade after 5 s without pointer movement and return on movement,
 *   any key, or a tap (AMB-002.2).
 * - Keys: `F` toggles browser fullscreen, `Space` pauses/resumes the timer,
 *   `M` mutes the mixer, `Esc` exits (AMB-002 summary).
 * - The timer never hides while running: it sits on a scrim with a minimum
 *   contrast backing, and an aria-live region announces state changes
 *   without scene noise (AMB-002 acceptance 1 and 3).
 * - Named preset durations are fixed (25/50/90 minutes); `custom` uses the
 *   scene's focusMinutes; `flow` runs an open count-up.
 *
 * - The timer counts elapsed real time from a monotonic clock, so a clock change, a daylight
 *   saving jump or a throttled background tab cannot lengthen or shorten a session (AMB-5300
 *   rules 1 and 2, AMB-5303 rules 1, 4 and 5). A session keeps the length it started with; a scene
 *   change under it applies to the next session only (AMB-8501 rules 1 and 4).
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
import { Maximize, Minimize, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import { formatAppNumber } from '@/lib/format'
import type { Scene } from '@learning-hub/core'
import { contentName } from '@learning-hub/core/ambient/content-names'
import { elapsedSeconds, remainingSeconds } from '@learning-hub/core/ambient/scene-states'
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
  flow: undefined,
}

const CONTROLS_HIDE_MS = 5000

export function SceneScreen({
  scene,
  onlineScenesEnabled = false,
  onExit,
  moreOpen = false,
  onToggleMore,
}: {
  scene: Scene
  /** Mirrors the Online scenes opt-in setting (AMB-011.2). */
  onlineScenesEnabled?: boolean
  onExit: () => void
  /** Whether the controls moved off the first view are open (AMB-6401 rule 1). */
  moreOpen?: boolean
  onToggleMore?: () => void
}) {
  const sceneMinutes =
    scene.timer.kind === 'custom'
      ? scene.timer.focusMinutes
      : PRESET_FOCUS_MINUTES[scene.timer.kind]
  // AMB-8501 rules 1 and 4: the length is taken once, when the session begins. A scene that changes
  // while it runs (a switch, a saved background) has its own length for the next session only.
  const [focusMinutes] = useState(sceneMinutes)
  const layout = useSceneLayout()

  const [controlsVisible, setControlsVisible] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)
  const [muted, setMuted] = useState(scene.mixer.masterVolume === 0)
  const [running, setRunning] = useState(focusMinutes !== undefined)
  // Seconds elapsed; countdown derives from the preset length.
  const [elapsed, setElapsed] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // The last title this screen wrote, so the shared slot can tell ours from another writer's.
  const titleWritten = useRef<string | null>(null)
  const pathname = usePathname()
  const locale = useStoredSetting<string>('language.locale')
  // The scene document carries the English name; the reviewed Arabic name and
  // the English fallback come from the content-name table (AMB-956).
  const sceneLabel = contentName(scene.id, locale).name || scene.name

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

  // Timer: elapsed time comes from a monotonic clock, never from counting ticks (a throttled tab
  // drops ticks) and never from the wall clock (a clock change moves it). AMB-5300 rules 1 and 2.
  const banked = useRef(0)
  const runStart = useRef<number | null>(null)
  useEffect(() => {
    if (!running) return
    runStart.current = performance.now()
    const read = () =>
      setElapsed(elapsedSeconds(banked.current, runStart.current, performance.now()))
    const interval = setInterval(read, 1000)
    // A hidden tab throttles the interval; the value is corrected the moment the tab is seen again.
    document.addEventListener('visibilitychange', read)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', read)
      // A pause holds the value it had (AMB-5303 rule 5).
      if (runStart.current !== null) banked.current += performance.now() - runStart.current
      runStart.current = null
      setElapsed(elapsedSeconds(banked.current, null, 0))
    }
  }, [running])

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

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      setFullscreen(false)
    } else {
      void document.documentElement.requestFullscreen()
      setFullscreen(true)
    }
  }, [])

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m
      void ambientEngine.applyMixer({
        ...scene.mixer,
        masterVolume: next ? 0 : scene.mixer.masterVolume || 0.5,
      })
      announce(next ? t('ambient.screen.mixerMuted') : t('ambient.screen.mixerUnmuted'))
      return next
    })
  }, [scene, announce, t])

  const toggleRunning = useCallback(() => {
    setRunning((r) => {
      announce(r ? t('ambient.screen.timerPaused') : t('ambient.screen.timerRunning'))
      return !r
    })
  }, [announce, t])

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

  const totalSeconds = focusMinutes !== undefined ? focusMinutes * 60 : undefined
  const remaining = totalSeconds !== undefined ? remainingSeconds(totalSeconds, elapsed) : elapsed
  const done = totalSeconds !== undefined && remaining === 0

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
      ? sessionTitle(remaining)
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

      {/* Timer: always visible while running, on a contrast backing. */}
      {/* The controls row above wraps to two lines below `sm`, so the card sits under it there
          instead of behind its second line (AMB-6401). */}
      <div
        data-layout={layout}
        className={`absolute left-1/2 -translate-x-1/2 rounded-2xl bg-black/45 py-4 text-center backdrop-blur-sm ${
          layout === 'full' || moreOpen
            ? 'top-32 px-8 sm:top-16'
            : layout === 'minutes-only'
              ? 'top-4 px-4'
              : 'top-16 px-4'
        }`}
      >
        <p
          className={`whitespace-nowrap font-light tabular-nums text-white ${
            layout === 'minutes-only' ? 'text-5xl' : 'text-6xl'
          }`}
        >
          {layout === 'minutes-only' ? (
            formatAppNumber(Math.floor(remaining / 60), { useGrouping: false })
          ) : (
            <>
              {formatAppNumber(Math.floor(remaining / 60), { useGrouping: false })}:
              {formatAppNumber(remaining % 60, { minimumIntegerDigits: 2, useGrouping: false })}
            </>
          )}
        </p>
        <p className="mt-1 text-xs uppercase tracking-widest text-white/70">
          {/* AMB-6401 rule 4: a label that does not fit is shortened, never cut with an ellipsis. */}
          {layout === 'full' ? sceneLabel : sceneLabel.split(/\s+/)[0]}
        </p>
        {layout === 'minutes-only' && (
          <p className="mt-1 text-10 text-white/70">{t('ambient.screen.secondsHidden')}</p>
        )}
      </div>

      {layout === 'full' && (
        <AmbientFace
          timerText={null}
          sessionRunning={running}
          notes={noteLines}
          paused={!running}
          elapsedMs={elapsed * 1000}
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

      {/* Screen reader announcements without scene noise (acceptance 3). */}
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Controls: fade out after 5 s idle, return on any activity. */}
      <div
        className={`absolute inset-x-0 bottom-6 flex justify-center gap-2 transition-opacity duration-500 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {(layout === 'full' || moreOpen) && <SceneAudioControl mixer={scene.mixer} />}
        {(
          [
            {
              label: running ? t('ambient.screen.pause') : t('ambient.screen.play'),
              icon: running ? Pause : Play,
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
            },
            { label: t('ambient.screen.exit'), icon: X, onClick: onExit, extra: false },
          ] as const
        )
          .filter((item) => !('extra' in item) || !item.extra || layout === 'full' || moreOpen)
          .map(({ label, icon: Icon, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              aria-label={label}
              title={label}
              className="rounded-full bg-black/50 p-3 text-white/90 backdrop-blur-sm transition-colors hover:bg-black/70"
            >
              <Icon className="h-5 w-5" />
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
