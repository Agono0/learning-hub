'use client'

/**
 * Simple mode's stored switch (SET-3): one device-scope boolean, `simple-mode`, declared by
 * `SIMPLE_MODE_SETTING` in core. Screens read it here and hide what the registry declares advanced
 * through `isHiddenInSimpleMode`; nothing in this file or its callers lists a setting id.
 */
import { SIMPLE_MODE_SETTING, isSimpleMode } from '@learning-hub/core/cognitive/simple'
import { useDeviceSetting, writeDeviceSetting } from '@/lib/device-pref-store'

/** Reactive: true while simple mode is on. Off on the server and first paint, then the stored value. */
export function useSimpleMode(): boolean {
  return isSimpleMode(useDeviceSetting<boolean>(SIMPLE_MODE_SETTING))
}

/** Turns simple mode on or off. False when the device refused the write. */
export function setSimpleMode(on: boolean): boolean {
  return writeDeviceSetting(SIMPLE_MODE_SETTING, on)
}
