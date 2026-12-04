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
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

function deviceClass(): DeviceClass {
  if (typeof window === 'undefined') return 'desktop'
  return window.matchMedia('(max-width: 600px)').matches ? 'phone' : 'desktop'
}

export function SceneQualityNotice({ className = '' }: { className?: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [hidden, setHidden] = useState(false)
  const [batteryPercent, setBatteryPercent] = useState<number | null>(null)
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
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number }> }
    if (typeof nav.getBattery !== 'function') return
    let live = true
    nav
      .getBattery()
      .then((battery) => {
        if (live) setBatteryPercent(Math.round(battery.level * 100))
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])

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
      <p className="max-w-2xl rounded-full bg-black/60 px-3 py-1 text-center text-[11px] text-white/85 backdrop-blur">
        {plan.chipKey !== null ? `${t(plan.chipKey)} · ` : ''}
        {t('ambient.quality.budget', {
          level: t(`ambient.quality.level.${plan.level}`),
          particles,
          overlay: overlays === null ? '—' : overlays,
          background: background === null ? '—' : background,
        })}
      </p>
    </div>
  )
}
