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
 * The scrim strength is computed from the background (AMB-002.3) and the
 * opt-in wake lock (AMB-002.5) is wired through `useWakeLock`.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Maximize, Minimize, Pause, Play, Sun, Volume2, VolumeX, X } from 'lucide-react'
import {
  createTranslator,
  formatNumber,
  scrimColor,
  scrimForBackground,
  type Scene,
} from '@learning-hub/core'
import { ambientEngine } from '@/lib/ambient-engine'
import { SceneAudioControl } from '@/components/ambient/SceneAudioControl'
import { useStoredSetting } from '@/lib/settings-store'
import {
  readWakeLockPreference,
  useWakeLock,
  wakeLockSupported,
  writeWakeLockPreference,
} from '@/lib/wake-lock'
import { SceneBackgroundView } from './SceneBackground'
import { SceneOverlays } from './SceneOverlays'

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
}: {
  scene: Scene
  /** Mirrors the Online scenes opt-in setting (AMB-011.2). */
  onlineScenesEnabled?: boolean
  onExit: () => void
}) {
  const focusMinutes =
    scene.timer.kind === 'custom'
      ? scene.timer.focusMinutes
      : PRESET_FOCUS_MINUTES[scene.timer.kind]

  // Scrim strength for this scene's background (AMB-002.3).
  const scrim = scrimForBackground(scene.background)

  // Opt-in screen wake lock (AMB-002.5): device-local, off unless the user
  // turned it on, and the button says what the browser actually did.
  const [wakeLockOn, setWakeLockOn] = useState(false)
  useEffect(() => setWakeLockOn(readWakeLockPreference()), [])
  const wakeLock = useWakeLock(wakeLockOn)

  const [controlsVisible, setControlsVisible] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)
  const [muted, setMuted] = useState(scene.mixer.masterVolume === 0)
  const [running, setRunning] = useState(focusMinutes !== undefined)
  // Seconds elapsed; countdown derives from the preset length.
  const [elapsed, setElapsed] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const locale = useStoredSetting<string>('language.locale')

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

  // Timer tick: one second resolution is enough for a focus countdown.
  useEffect(() => {
    if (!running) return
    const interval = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(interval)
  }, [running])

  // One translator per locale; the callbacks below list it, so it must be stable.
  const { t } = useMemo(() => createTranslator(locale), [locale])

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
  const remaining = totalSeconds !== undefined ? Math.max(0, totalSeconds - elapsed) : elapsed
  const done = totalSeconds !== undefined && remaining === 0

  useEffect(() => {
    if (done) announce(t('ambient.screen.complete'))
  }, [done, announce, t])

  return (
    <div
      className="fixed inset-0 z-50 bg-black"
      role="dialog"
      aria-label={t('ambient.screen.dialog', { name: scene.name })}
    >
      <SceneBackgroundView
        background={scene.background}
        onlineScenesEnabled={onlineScenesEnabled}
      />
      <SceneOverlays overlays={scene.overlays} />

      {/* Contrast scrim behind the timer and controls (AMB-002 acceptance 1,
          AMB-002.3): strength comes from the background's own luminance, so a
          night scene is not dimmed for nothing and a pale one still holds
          4.5:1 for white text. An image or video has no colour to measure, so
          it keeps the fixed fallback. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-40"
        style={{ background: `linear-gradient(to bottom, ${scrimColor(scrim.from)}, transparent)` }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
        style={{
          background: `linear-gradient(to top, ${scrimColor(Math.min(scrim.from, 0.45))}, transparent)`,
        }}
      />

      {/* Timer: always visible while running, on a contrast backing. */}
      <div className="absolute left-1/2 top-16 -translate-x-1/2 rounded-2xl bg-black/45 px-8 py-4 text-center backdrop-blur-sm">
        <p className="text-6xl font-light tabular-nums text-white">
          {formatNumber(Math.floor(remaining / 60), locale)}:
          {String(remaining % 60).padStart(2, '0')}
        </p>
        <p className="mt-1 text-xs uppercase tracking-widest text-white/70">{scene.name}</p>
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
        <SceneAudioControl mixer={scene.mixer} />
        {wakeLockSupported() ? (
          <button
            type="button"
            onClick={() => {
              if (wakeLockOn && wakeLock.status === 'refused') {
                wakeLock.retry()
                return
              }
              const next = !wakeLockOn
              setWakeLockOn(next)
              writeWakeLockPreference(next)
            }}
            aria-pressed={wakeLockOn && wakeLock.status === 'active'}
            aria-label={
              wakeLock.status === 'refused'
                ? t('ambient.screen.wakeLockRefused')
                : wakeLockOn
                  ? t('ambient.screen.wakeLockOff')
                  : t('ambient.screen.wakeLock')
            }
            title={wakeLockOn ? t('ambient.screen.wakeLockOff') : t('ambient.screen.wakeLock')}
            className={`rounded-full p-3 backdrop-blur-sm transition-colors ${
              wakeLockOn && wakeLock.status === 'active'
                ? 'bg-emerald-600/80 text-white hover:bg-emerald-600'
                : 'bg-black/50 text-white/90 hover:bg-black/70'
            }`}
          >
            <Sun className="h-5 w-5" aria-hidden />
          </button>
        ) : null}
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
            },
            {
              label: fullscreen
                ? t('ambient.screen.exitFullscreen')
                : t('ambient.screen.fullscreen'),
              icon: fullscreen ? Minimize : Maximize,
              onClick: toggleFullscreen,
            },
            { label: t('ambient.screen.exit'), icon: X, onClick: onExit },
          ] as const
        ).map(({ label, icon: Icon, onClick }) => (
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
      </div>
    </div>
  )
}
