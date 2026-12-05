import { describe, expect, it } from 'vitest'
import {
  CACHE_FREE_SPACE_CAP_RATIO,
  DEVICE_CLASS_SIGNALS,
  PREFETCH_STOP_FREE_BYTES,
  PRESSURE_PRIORITY,
  RAM_FLOOR_GB,
  SHED_LADDER,
  backgroundIntervalMultiplier,
  cacheCeilingBytes,
  deviceClassFromModelList,
  deviceClassOverrideAllowed,
  disablesOsCompression,
  killLosesAcknowledgedData,
  largeFileLoading,
  longOperationUi,
  prefetchAllowed,
  restartNoticeAllowed,
  shedAtLevel,
  shedDropsUnsavedInput,
  softwareRenderingFunctionalLoss,
  tabKillLosesData,
} from '../src/platform-low-resource'

describe('memory pressure', () => {
  it('targets 2 GB devices and streams large files on low memory (PLAT-506)', () => {
    expect(RAM_FLOOR_GB).toBe(2)
    expect(largeFileLoading(true)).toBe('stream')
    expect(largeFileLoading(false)).toBe('whole')
  })

  it('sheds caches first, never unsaved input (PLAT-771)', () => {
    expect(SHED_LADDER).toEqual(['caches', 'background-work', 'non-essential-ui'])
    expect(shedAtLevel(1)).toEqual(['caches'])
    expect(shedAtLevel(3)).toEqual(SHED_LADDER)
    expect(shedDropsUnsavedInput()).toBe(false)
  })

  it('prioritizes the editor and shows restart notices once (PLAT-508, PLAT-509)', () => {
    expect(PRESSURE_PRIORITY[0]).toBe('editor')
    expect(restartNoticeAllowed(false)).toBe(true)
    expect(restartNoticeAllowed(true)).toBe(false)
    expect(disablesOsCompression()).toBe(false)
  })
})

describe('storage and thermal', () => {
  it('stops prefetching under 1 GB free and caps caches at 5 percent (PLAT-511, PLAT-772)', () => {
    expect(prefetchAllowed(PREFETCH_STOP_FREE_BYTES)).toBe(true)
    expect(prefetchAllowed(PREFETCH_STOP_FREE_BYTES - 1)).toBe(false)
    expect(CACHE_FREE_SPACE_CAP_RATIO).toBe(0.05)
    expect(cacheCeilingBytes(10_000_000_000)).toBe(500_000_000)
  })

  it('lengthens background intervals under thermal pressure (PLAT-512)', () => {
    expect(backgroundIntervalMultiplier(true)).toBe(2)
    expect(backgroundIntervalMultiplier(false)).toBe(1)
  })
})

describe('fallbacks and classification', () => {
  it('keeps full functionality on software rendering (PLAT-513)', () => {
    expect(softwareRenderingFunctionalLoss()).toBe(false)
  })

  it('never loses acknowledged data to kills (PLAT-770, PLAT-510)', () => {
    expect(killLosesAcknowledgedData()).toBe(false)
    expect(tabKillLosesData()).toBe(false)
    expect(longOperationUi()).toBe('progress')
  })

  it('classifies devices from measured signals with a user override (PLAT-776)', () => {
    expect(DEVICE_CLASS_SIGNALS).toEqual(['ram', 'cores', 'storage'])
    expect(deviceClassFromModelList()).toBe(false)
    expect(deviceClassOverrideAllowed()).toBe(true)
  })
})
