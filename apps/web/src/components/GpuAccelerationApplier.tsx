'use client'

/**
 * Applies the stored GPU acceleration preference to the Android WebView.
 *
 * Runs once at boot (so a restart keeps the choice) and again whenever the
 * stored value changes, in this tab or another. It renders nothing: the row in
 * Settings → Appearance writes the value, and this component is the only caller
 * of the native command, so a change made on screen and the startup apply cannot
 * race each other. The outcome is published through the platform module so the
 * row can say whether the device actually took the change.
 */
import { useEffect } from 'react'
import {
  clearGpuAccelerationOutcome,
  syncGpuAccelerationFromStore,
  watchGpuAccelerationSetting,
} from '@/platform/gpu-acceleration'

export function GpuAccelerationApplier() {
  useEffect(() => {
    void syncGpuAccelerationFromStore()
    const stopWatching = watchGpuAccelerationSetting()
    return () => {
      stopWatching()
      clearGpuAccelerationOutcome()
    }
  }, [])
  return null
}
