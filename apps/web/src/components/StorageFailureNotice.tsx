'use client'

/**
 * The one storage notice (spec 25, T4).
 *
 * Two things can make a change look saved when it is not: `settings-store`, which reads and writes
 * the settings registry, and `device-storage`, which the rest of the app uses for its own keys. Both
 * record what the device refused and broadcast it. This component reads both records, so a blocked
 * write anywhere reaches the one notice the shell mounts, instead of each surface growing a notice
 * of its own or nothing at all.
 *
 * A blocked read is stated too, not only a blocked write: the screen then shows a registry default
 * or an empty list and looks entirely normal, which is the harder failure to notice.
 *
 * It renders nothing until something has actually failed: on a device that stores its data there is
 * no notice, no placeholder and no extra element.
 */
import React, { useEffect, useState } from 'react'
import { Callout } from '@/ui'
import { useSettingStorageFailure, useStoredSetting } from '@/lib/settings-store'
import {
  DEVICE_STORAGE_FAILURE_EVENT,
  deviceStorageFailures,
  type DeviceStorageFailure,
} from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'

export function StorageFailureNotice() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const settingsFailure = useSettingStorageFailure()
  const [deviceFailure, setDeviceFailure] = useState<DeviceStorageFailure | null>(null)

  useEffect(() => {
    const sync = () => setDeviceFailure(deviceStorageFailures()[0] ?? null)
    sync()
    window.addEventListener(DEVICE_STORAGE_FAILURE_EVENT, sync)
    return () => window.removeEventListener(DEVICE_STORAGE_FAILURE_EVENT, sync)
  }, [])

  const kind = settingsFailure?.kind ?? deviceFailure?.kind ?? null
  if (!kind) return null

  return (
    <Callout tone="warning" title={t('storage.failure.title')}>
      <p className="text-sm">
        {t(kind === 'read' ? 'storage.failure.read' : 'storage.failure.write')}
      </p>
    </Callout>
  )
}
