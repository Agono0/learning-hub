'use client'

/**
 * Device storage for destination preferences (spec 17.07, CST-002).
 *
 * One record per deck id: pinned, a label of the person's own, and whether the destination was
 * dropped from memory. Order is per device and pinning is per account in the spec; until account
 * settings sync lands (see `settings-store.ts`) both are kept on this device. The merge into the
 * picker order is the core module's, so the page and the share sheet cannot disagree.
 */
import { useEffect, useState } from 'react'
import { pickerOrder, type DestinationEntry } from '@learning-hub/core/capture/destination-settings'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'

const KEY = 'lh.capture.destinations.v1'
export const DESTINATION_PREFS_EVENT = 'lh-capture-destinations-changed'

export interface DestinationPref {
  pinned?: boolean
  label?: string
  forgotten?: boolean
}
export type DestinationPrefs = Record<string, DestinationPref>

export function readDestinationPrefs(): DestinationPrefs {
  try {
    const parsed: unknown = JSON.parse(readDeviceStorage(KEY) ?? '{}')
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {}
    const out: DestinationPrefs = {}
    for (const [id, raw] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof raw !== 'object' || raw === null) continue
      const pref = raw as Record<string, unknown>
      out[id] = {
        pinned: pref.pinned === true,
        label: typeof pref.label === 'string' && pref.label.trim() !== '' ? pref.label : undefined,
        forgotten: pref.forgotten === true,
      }
    }
    return out
  } catch {
    return {}
  }
}

/** Writes the whole record; false when the device refused the write, so the caller can say so. */
export function writeDestinationPrefs(prefs: DestinationPrefs): boolean {
  const ok = writeDeviceStorage(KEY, JSON.stringify(prefs))
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DESTINATION_PREFS_EVENT))
  return ok
}

/** The decks as destination entries: the deck order is the device order, the prefs sit on top. */
export function destinationEntries(
  decks: { id: number | string; name: string }[],
  prefs: DestinationPrefs,
): DestinationEntry[] {
  return decks.map((deck, index) => {
    const pref = prefs[String(deck.id)] ?? {}
    return {
      id: String(deck.id),
      label: pref.label ?? deck.name,
      pageTitle: deck.name,
      pinned: pref.pinned === true,
      order: index,
      remembered: pref.forgotten !== true,
    }
  })
}

/** What the share sheet offers: remembered destinations, pinned first, under the person's labels. */
export function pickerDestinations(
  decks: { id: number | string; name: string }[],
  prefs: DestinationPrefs,
): { id: string; name: string }[] {
  return pickerOrder(destinationEntries(decks, prefs).filter((entry) => entry.remembered)).map(
    (entry) => ({ id: entry.id, name: entry.label }),
  )
}

/** Re-reads the preferences when this tab or another one changes them. */
export function useDestinationPrefs(): DestinationPrefs {
  const [prefs, setPrefs] = useState<DestinationPrefs>({})
  useEffect(() => {
    const sync = () => setPrefs(readDestinationPrefs())
    sync()
    window.addEventListener(DESTINATION_PREFS_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(DESTINATION_PREFS_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  return prefs
}
