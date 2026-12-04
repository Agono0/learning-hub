'use client'

/**
 * Simple mode's stored switch (SET-3): one device-scope boolean, `simple-mode`, declared by
 * `SIMPLE_MODE_SETTING` in core. Screens read it here and hide what the registry declares advanced
 * through `isHiddenInSimpleMode`; nothing in this file or its callers lists a setting id.
 */
import { isSimpleMode } from '@learning-hub/core/cognitive/simple'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'

/** Reactive: true while simple mode is on. Off on the server and first paint, then the stored value. */
export function useSimpleMode(): boolean {
  return isSimpleMode(useStoredSetting<boolean>('simple-mode'))
}

/** Turns simple mode on or off. False when the device refused the write. */
export function setSimpleMode(on: boolean): boolean {
  return writeStoredSetting('simple-mode', on)
}
