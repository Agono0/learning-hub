/**
 * Learning HUB: headphone and speaker volume profiles, browser side
 * (AMB-2402). The rules live in core (`volume-safety.ts`); this file only
 * stores the two levels on this device and asks the browser what the output
 * is. Profiles are per device and are never synced, because output hardware
 * differs from one device to the next.
 */
import {
  classifyOutputLabel,
  parseOutputProfiles,
  type OutputProfiles,
} from '@learning-hub/core/audio/volume-safety'
import { type OutputKind } from '@learning-hub/core/audio'
import { writeDeviceStorage } from '@/lib/device-storage'

const KEY = 'ambient.output-profiles.v1'

/** Stored profiles, or null when the user has never set a level. */
export function loadOutputProfiles(): OutputProfiles | null {
  if (typeof window === 'undefined') return null
  let raw: string | null
  try {
    raw = window.localStorage.getItem(KEY)
  } catch {
    return null
  }
  return raw ? parseOutputProfiles(raw) : null
}

export function saveOutputProfiles(profiles: OutputProfiles): boolean {
  return writeDeviceStorage(KEY, JSON.stringify(profiles))
}

/**
 * The type of the current output. Browsers only show device labels after a
 * media permission was granted, and none says which output is active, so the
 * default device is used when it is labelled. Anything else is unknown, and
 * unknown means the lower of the two levels.
 */
export async function detectOutputKind(): Promise<OutputKind> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return 'unknown'
  }
  try {
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter(
      (d) => d.kind === 'audiooutput',
    )
    const active = devices.find((d) => d.deviceId === 'default') ?? devices[0]
    return classifyOutputLabel(active?.label)
  } catch {
    return 'unknown'
  }
}

/** Calls `onChange` when outputs are plugged or removed. Returns a cleanup. */
export function watchOutputChanges(onChange: () => void): () => void {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.addEventListener) {
    return () => undefined
  }
  navigator.mediaDevices.addEventListener('devicechange', onChange)
  return () => navigator.mediaDevices.removeEventListener('devicechange', onChange)
}
