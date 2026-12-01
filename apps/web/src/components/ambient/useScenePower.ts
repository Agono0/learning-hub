'use client'

/**
 * The browser facts AMB-002.4 needs: is the tab visible, and (where the
 * browser exposes it) is the device on a low battery that is not charging.
 * The decision itself lives in core so it can be tested without a DOM.
 */
import { useEffect, useState } from 'react'
import { scenePowerState, type ScenePowerState } from '@learning-hub/core/ambient/power'

interface BatteryLike {
  level: number
  charging: boolean
  addEventListener: (type: 'levelchange' | 'chargingchange', listener: () => void) => void
  removeEventListener: (type: 'levelchange' | 'chargingchange', listener: () => void) => void
}

export function useScenePower(): ScenePowerState {
  const [tabVisible, setTabVisible] = useState(true)
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null)
  const [charging, setCharging] = useState<boolean | null>(null)

  useEffect(() => {
    const read = () => setTabVisible(document.visibilityState !== 'hidden')
    read()
    document.addEventListener('visibilitychange', read)
    return () => document.removeEventListener('visibilitychange', read)
  }, [])

  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> }
    if (typeof nav.getBattery !== 'function') return
    let battery: BatteryLike | null = null
    let cancelled = false
    const read = () => {
      if (!battery) return
      setBatteryLevel(battery.level)
      setCharging(battery.charging)
    }
    nav
      .getBattery()
      .then((next) => {
        if (cancelled) return
        battery = next
        read()
        next.addEventListener('levelchange', read)
        next.addEventListener('chargingchange', read)
      })
      // A refused or missing battery reading is not an error the scene can act
      // on: it keeps painting, which is what it did before this hook existed.
      .catch(() => undefined)
    return () => {
      cancelled = true
      if (!battery) return
      battery.removeEventListener('levelchange', read)
      battery.removeEventListener('chargingchange', read)
    }
  }, [])

  return scenePowerState({ tabVisible, batteryLevel, charging })
}
