'use client'

/**
 * What the immersive screen is doing to stay inside its budget (spec 08, AMB-800 series: quality and
 * frame budget).
 *
 * The screen reduces its work when the battery is low, the device is warm or the tab is hidden, and
 * says so once rather than silently going quiet. The numbers under it are the budget the device
 * earned: how many particles this viewport may draw, and the frame caps for overlays and the
 * background. A reader who wonders why the scene looks simpler gets the answer here instead of a
 * setting that would not change it.
 *
 * It also carries the one low battery line (AMB-7700): at 15 percent the screen says the battery is
 * low and the session may end, once, in words only. The line is not a notification and has no sound
 * (AMB-7700 rule 3), shows no percentage (AMB-7703 rule 4) and asks for nothing. Nothing in this
 * file ends a session, refuses a start or changes a length for a battery reading (AMB-7700 rule 4,
 * AMB-7702 rules 2 and 4). The level is read here and held in state only; it is not stored
 * (AMB-7704 rule 3).
 */
import React, { useEffect, useMemo, useState } from 'react'
import {
  backgroundFps,
  initialBudget,
  observeFrame,
  overlayFps,
  particleBudget,
  type BudgetState,
  type DeviceClass,
} from '@learning-hub/core/ambient/budget'
import { qualityPlan } from '@learning-hub/core/ambient/quality'
import { lowBatteryLine } from '@learning-hub/core/ambient/scene-states'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './ambient-lane-catalogs'

function deviceClass(): DeviceClass {
  if (typeof window === 'undefined') return 'desktop'
  return window.matchMedia('(max-width: 600px)').matches ? 'phone' : 'desktop'
}

export function SceneQualityNotice({
  className = '',
  compact = false,
}: {
  className?: string
  /** On a small screen only the battery line stays; the budget chip moves off the first view. */
  compact?: boolean
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [hidden, setHidden] = useState(false)
  const [batteryPercent, setBatteryPercent] = useState<number | null>(null)
  const [charging, setCharging] = useState<boolean | null>(null)
  // The line is once per session and is not withdrawn (AMB-7700 rule 2, AMB-7703 rules 2 and 3).
  const [lowShown, setLowShown] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [budget, setBudget] = useState<BudgetState | null>(null)

  useEffect(() => {
    const readVisibility = () => setHidden(document.visibilityState === 'hidden')
    readVisibility()
    document.addEventListener('visibilitychange', readVisibility)
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const readMotion = () => setReducedMotion(motion.matches)
    readMotion()
    motion.addEventListener('change', readMotion)
    return () => {
      document.removeEventListener('visibilitychange', readVisibility)
      motion.removeEventListener('change', readMotion)
    }
  }, [])

  useEffect(() => {
    type Battery = {
      level: number
      charging: boolean
      addEventListener: (type: string, listener: () => void) => void
      removeEventListener: (type: string, listener: () => void) => void
    }
    const nav = navigator as Navigator & { getBattery?: () => Promise<Battery> }
    if (typeof nav.getBattery !== 'function') return
    let live = true
    let battery: Battery | null = null
    const read = () => {
      if (!live || !battery) return
      setBatteryPercent(Math.round(battery.level * 100))
      setCharging(battery.charging)
    }
    nav
      .getBattery()
      .then((next) => {
        if (!live) return
        battery = next
        read()
        next.addEventListener('levelchange', read)
        next.addEventListener('chargingchange', read)
      })
      .catch(() => undefined)
    return () => {
      live = false
      battery?.removeEventListener('levelchange', read)
      battery?.removeEventListener('chargingchange', read)
    }
  }, [])

  const lowLine = lowBatteryLine({ percent: batteryPercent, charging, shown: lowShown })
  useEffect(() => {
    if (lowLine) setLowShown(true)
  }, [lowLine])

  // Measure a short run of frames once, so a slow device earns its downgrades instead of being guessed at.
  useEffect(() => {
    let state = initialBudget(deviceClass(), window.innerWidth, window.innerHeight)
    let frames = 0
    let last = performance.now()
    let handle = 0
    const step = (now: number) => {
      state = observeFrame(state, now - last, now).state
      last = now
      frames += 1
      setBudget({ ...state })
      if (frames < 30) handle = window.requestAnimationFrame(step)
    }
    handle = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(handle)
  }, [])

  const plan = useMemo(
    () =>
      qualityPlan({
        batteryPercent,
        hidden,
        thermalPressure: null,
        reducedMotion,
        pinned: false,
      }),
    [batteryPercent, hidden, reducedMotion],
  )

  const particles = budget === null ? 0 : particleBudget(budget)
  const overlays = budget === null ? null : overlayFps(budget)
  const background = budget === null ? null : backgroundFps(budget)

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex justify-center px-4 ${className}`}
    >
      <div className="flex max-w-2xl flex-col items-center gap-1">
        {lowLine && (
          <p
            role="status"
            data-low-battery
            className="dark rounded-full bg-black/70 px-3 py-1 text-center text-11 text-white/90 backdrop-blur"
          >
            {t('ambient.state.lowBattery')}
          </p>
        )}
        {!compact && (
          <p className="dark rounded-full bg-black/60 px-3 py-1 text-center text-11 text-white/85 backdrop-blur">
            {t('ambient.quality.budget', {
              level: t(`ambient.quality.level.${plan.level}`),
              particles,
              overlay: overlays === null ? '—' : overlays,
              background: background === null ? '—' : background,
            })}
          </p>
        )}
      </div>
    </div>
  )
}
