'use client'

/**
 * The reader's highlight palette, kept on this device (spec 18.03, ANN-004).
 *
 * Where it lives and why: the spec's data section names a `highlight_palette` table, which needs a
 * migration block this lane does not hold. Until that table exists the palette is device-local under
 * `lh.highlight-palette`, which is honest for a set of four colours and a few words of meaning — and it
 * means the legend works today rather than after a schema change. When the table lands, this hook is the
 * only place that changes: it reads and writes the same shape.
 *
 * Validation is the core module's, not this file's: a stored palette that no longer passes (a colour
 * edited by hand, an older shape) falls back to the defaults instead of rendering a highlight nobody can
 * read.
 */
import { useCallback, useEffect, useState } from 'react'
import { writeDeviceStorage } from '@/lib/device-storage'
import {
  DEFAULT_HIGHLIGHT_PALETTE,
  HIGHLIGHT_SLOTS,
  checkHighlightColor,
  withMeaning,
  type HighlightColor,
  type HighlightSlot,
} from '@learning-hub/core/annotations/palette'

/** The device-local key. Named for the feature, not for the eventual table, so it can be migrated. */
export const PALETTE_STORAGE_KEY = 'lh.highlight-palette'

/** Read a stored palette, or the defaults when there is nothing usable. */
export function readPalette(): HighlightColor[] {
  if (typeof window === 'undefined') return [...DEFAULT_HIGHLIGHT_PALETTE]
  let parsed: unknown
  try {
    const raw = window.localStorage.getItem(PALETTE_STORAGE_KEY)
    if (!raw) return [...DEFAULT_HIGHLIGHT_PALETTE]
    parsed = JSON.parse(raw)
  } catch {
    return [...DEFAULT_HIGHLIGHT_PALETTE]
  }
  if (!Array.isArray(parsed)) return [...DEFAULT_HIGHLIGHT_PALETTE]
  const byslot = new Map<HighlightSlot, HighlightColor>()
  for (const entry of parsed) {
    if (!entry || typeof entry !== 'object') continue
    const { slot, hex, meaning } = entry as Partial<HighlightColor>
    if (!slot || !HIGHLIGHT_SLOTS.includes(slot)) continue
    if (typeof hex !== 'string' || !checkHighlightColor(hex).ok) continue
    byslot.set(slot, { slot, hex, meaning: typeof meaning === 'string' ? meaning : '' })
  }
  // A partial palette is completed from the defaults, so a lost slot never means a missing colour.
  return DEFAULT_HIGHLIGHT_PALETTE.map((fallback) => byslot.get(fallback.slot) ?? fallback)
}

export function useHighlightPalette() {
  const [colors, setColors] = useState<HighlightColor[]>(() => [...DEFAULT_HIGHLIGHT_PALETTE])

  // Read after mount so the server render and the first client paint agree.
  useEffect(() => {
    setColors(readPalette())
  }, [])

  const save = useCallback((next: HighlightColor[]) => {
    setColors(next)
    if (typeof window !== 'undefined') {
      writeDeviceStorage(PALETTE_STORAGE_KEY, JSON.stringify(next))
    }
  }, [])

  const setMeaning = useCallback((slot: HighlightSlot, meaning: string) => {
    setColors((current) => {
      const next = withMeaning(current, slot, meaning)
      if (typeof window !== 'undefined') {
        writeDeviceStorage(PALETTE_STORAGE_KEY, JSON.stringify(next))
      }
      return next
    })
  }, [])

  return { colors, setMeaning, save }
}
