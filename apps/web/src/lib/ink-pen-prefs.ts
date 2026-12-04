'use client'

/**
 * Per-device pen preferences (HNG-001 rule 7, HNG-002 rule 3, HNG-003).
 *
 * A pen is a device: a firm stylus and a light one reach the same width by different pressure, so
 * the curve is stored per device id in this device's own storage, beside the two switches the pen
 * hints own. These are not account settings, which is why they do not go through the settings
 * registry (that surface belongs to another lane); a pen that follows a person between machines
 * would be a different, and wrong, promise.
 */
import { useEffect, useState } from 'react'
import {
  DEFAULT_CURVE,
  curveForDevice,
  saveCurve,
  type PenDevicePrefs,
  type PressureCurve,
} from '@learning-hub/core/penhints/pressure'
import {
  REGION_PEN_DEFAULT,
  isGridChoice,
  isHandleSize,
  type GridChoice,
  type HandleSize,
} from '@learning-hub/core/zones/index'
import { getDeviceIdentity } from '@/lib/device'

export const INK_PEN_STORAGE_KEY = 'lh.ink.pen.v1'
export const INK_PEN_CHANGED_EVENT = 'lh-ink-pen-changed'

export interface InkPenPrefs {
  /** How this device's pen shapes a line. */
  curve: PressureCurve
  /** HNG-002 rule 3: the preview exists only while the reader leaves it on. */
  hover: boolean
  /** HNG-003: holding still offers a shape instead of the freehand stroke. */
  snap: boolean
  /** ZNE-007 rule 1: size of the region corner handle. */
  handle: HandleSize
  /** ZNE-007 rule 2: grid the region marks snap to. */
  grid: GridChoice
  /** ZNE-007 rule 3: ignore a resting hand while a pen is working. */
  palm: boolean
}

interface StoredInkPenPrefs {
  curves: PenDevicePrefs[]
  hover: boolean
  snap: boolean
  handle: HandleSize
  grid: GridChoice
  palm: boolean
}

export const INK_PEN_DEFAULT: InkPenPrefs = {
  curve: DEFAULT_CURVE,
  hover: true,
  snap: true,
  ...REGION_PEN_DEFAULT,
}

const EMPTY_RECORD: StoredInkPenPrefs = {
  curves: [],
  hover: INK_PEN_DEFAULT.hover,
  snap: INK_PEN_DEFAULT.snap,
  handle: INK_PEN_DEFAULT.handle,
  grid: INK_PEN_DEFAULT.grid,
  palm: INK_PEN_DEFAULT.palm,
}

const CURVES: readonly PressureCurve[] = ['light', 'normal', 'firm']

function store(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** The device id the curve is filed under. Without storage the value is not remembered, never guessed. */
export function inkDeviceId(): string {
  try {
    return getDeviceIdentity().deviceId || 'this-device'
  } catch {
    return 'this-device'
  }
}

function readRecord(target: Storage | null): StoredInkPenPrefs {
  if (!target) return { ...EMPTY_RECORD }
  try {
    const raw = target.getItem(INK_PEN_STORAGE_KEY)
    if (!raw) return { ...EMPTY_RECORD }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) {
      return { ...EMPTY_RECORD }
    }
    const record = parsed as Partial<StoredInkPenPrefs>
    const curves = Array.isArray(record.curves)
      ? record.curves.filter(
          (entry): entry is PenDevicePrefs =>
            typeof entry === 'object' &&
            entry !== null &&
            typeof (entry as PenDevicePrefs).deviceId === 'string' &&
            CURVES.includes((entry as PenDevicePrefs).curve),
        )
      : []
    return {
      curves,
      hover: typeof record.hover === 'boolean' ? record.hover : INK_PEN_DEFAULT.hover,
      snap: typeof record.snap === 'boolean' ? record.snap : INK_PEN_DEFAULT.snap,
      handle: isHandleSize(record.handle) ? record.handle : INK_PEN_DEFAULT.handle,
      grid: isGridChoice(record.grid) ? record.grid : INK_PEN_DEFAULT.grid,
      palm: typeof record.palm === 'boolean' ? record.palm : INK_PEN_DEFAULT.palm,
    }
  } catch {
    return { ...EMPTY_RECORD }
  }
}

/** This device's pen preferences, with anything unreadable falling back to the defaults. */
export function readInkPenPrefs(
  target: Storage | null = store(),
  deviceId: string = inkDeviceId(),
): InkPenPrefs {
  const record = readRecord(target)
  return {
    curve: curveForDevice(record.curves, deviceId),
    hover: record.hover,
    snap: record.snap,
    handle: record.handle,
    grid: record.grid,
    palm: record.palm,
  }
}

/** Saves this device's preferences and tells every open pad on the page. */
export function writeInkPenPrefs(
  prefs: InkPenPrefs,
  target: Storage | null = store(),
  deviceId: string = inkDeviceId(),
): void {
  if (!target) return
  const record = readRecord(target)
  const next: StoredInkPenPrefs = {
    curves: saveCurve(record.curves, deviceId, prefs.curve),
    hover: prefs.hover,
    snap: prefs.snap,
    handle: prefs.handle,
    grid: prefs.grid,
    palm: prefs.palm,
  }
  try {
    target.setItem(INK_PEN_STORAGE_KEY, JSON.stringify(next))
    window.dispatchEvent(new CustomEvent(INK_PEN_CHANGED_EVENT))
  } catch {
    // Storage can be full or blocked; the switch then says what it is set to for this session only.
  }
}

/**
 * The live preferences. Read after mount, never during render, so the server markup and the first
 * client render agree.
 */
export function useInkPenPrefs(): [InkPenPrefs, (patch: Partial<InkPenPrefs>) => void] {
  const [prefs, setPrefs] = useState<InkPenPrefs>(INK_PEN_DEFAULT)

  useEffect(() => {
    setPrefs(readInkPenPrefs())
    const sync = () => setPrefs(readInkPenPrefs())
    window.addEventListener(INK_PEN_CHANGED_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(INK_PEN_CHANGED_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const update = (patch: Partial<InkPenPrefs>) => {
    setPrefs((current) => {
      const next = { ...current, ...patch }
      writeInkPenPrefs(next)
      return next
    })
  }

  return [prefs, update]
}
