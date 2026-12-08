'use client'

/**
 * Play control (spec 05.23 KNW-372): animates the graph's growth by
 * stepping the time slider. Speeds are 1, 2, 5 or 10 days per second
 * (rule 1), space toggles play (rule 2), play stops at today (rule 3)
 * and never runs more than 10 minutes without a continue prompt
 * (rule 5). Reduced motion disables play; the person steps by hand
 * (rule 4). The frame rate is capped at 30 per second (rule 7) and
 * playing never changes data (rule 8).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import './graph-lane-catalogs'

export const PLAY_SPEEDS = [1, 2, 5, 10] as const
export type PlaySpeed = (typeof PLAY_SPEEDS)[number]

/** Rule 5: after this long playing, a continue prompt pauses the run. */
export const PLAY_CONTINUE_MS = 10 * 60 * 1000
/** Rule 7: frames at most this often. */
export const PLAY_FRAME_MS = 1000 / 30

export function playAllowed(): boolean {
  if (typeof window === 'undefined') return true
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export interface PlayProps {
  t: (key: string, vars?: Record<string, string | number>) => string
  /** Step the slider forward by `days` days; return false at the end. */
  onStep: (days: number) => boolean
  onReset: () => void
}

export function Play({ t, onStep, onReset }: PlayProps) {
  const [speed, setSpeed] = useState<PlaySpeed>(1)
  const [playing, setPlaying] = useState(false)
  const [needsContinue, setNeedsContinue] = useState(false)
  const startedAt = useRef(0)
  const lastFrame = useRef(0)
  const carry = useRef(0)
  const allowed = playAllowed()

  const stop = useCallback(() => {
    setPlaying(false)
    setNeedsContinue(false)
    onReset()
  }, [onReset])

  const toggle = useCallback(() => {
    if (!allowed) return
    setPlaying((p) => {
      if (!p) {
        startedAt.current = Date.now()
        lastFrame.current = Date.now()
        carry.current = 0
      }
      return !p
    })
    setNeedsContinue(false)
  }, [allowed])

  useEffect(() => {
    if (!playing) return
    let raf = 0
    const tick = () => {
      const now = Date.now()
      if (now - startedAt.current >= PLAY_CONTINUE_MS) {
        setPlaying(false)
        setNeedsContinue(true)
        return
      }
      if (now - lastFrame.current >= PLAY_FRAME_MS) {
        const elapsed = now - lastFrame.current
        lastFrame.current = now
        carry.current += (speed * elapsed) / 1000
        const wholeDays = Math.floor(carry.current)
        if (wholeDays >= 1) {
          carry.current -= wholeDays
          if (!onStep(wholeDays)) {
            setPlaying(false)
            return
          }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, onStep])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'INPUT') {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle])

  if (!allowed) {
    return <p className="text-xs text-neutral-500">{t('graph.history.play-reduced-motion')}</p>
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm" data-testid="graph-history-play">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? t('graph.history.pause') : t('graph.history.play')}
        className="rounded border border-neutral-300 px-2 py-0.5 dark:border-neutral-700"
      >
        {playing ? '⏸' : '▶'}
      </button>
      <button
        type="button"
        onClick={stop}
        className="rounded border border-neutral-300 px-2 py-0.5 dark:border-neutral-700"
      >
        {t('graph.history.stop')}
      </button>
      <label className="inline-flex items-center gap-1">
        {t('graph.history.speed')}
        <select
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value) as PlaySpeed)}
          className="rounded border border-neutral-300 px-1 py-0.5 dark:border-neutral-700"
        >
          {PLAY_SPEEDS.map((s) => (
            <option key={s} value={s}>
              {t('graph.history.speed-days.plural', { count: s })}
            </option>
          ))}
        </select>
      </label>
      {needsContinue && (
        <button
          type="button"
          onClick={toggle}
          className="rounded border border-amber-500 px-2 py-0.5 text-amber-700 dark:text-amber-400"
        >
          {t('graph.history.continue')}
        </button>
      )}
    </div>
  )
}
