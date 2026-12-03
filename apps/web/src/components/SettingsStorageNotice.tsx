'use client'

/**
 * One storage disclosure for every settings screen (spec 25, T4).
 *
 * `settings-store` now records every read and write this device could not complete instead of
 * throwing out of render. A blocked read is invisible in the moment: the screen shows the registry
 * default and looks normal. A blocked write is worse, because the person sees the switch or the
 * field take the new value and has no way to know it was never stored. Both are stated here, once,
 * for every settings screen, rather than hand-written into each surface that calls the store.
 *
 * It renders nothing until something has actually failed: on a device that stores its settings
 * normally there is no notice, no placeholder and no extra element.
 */
import React from 'react'
import { createTranslator } from '@learning-hub/core'
import { Callout } from '@/ui'
import { useSettingStorageFailure, useStoredSetting } from '@/lib/settings-store'

export function SettingsStorageNotice() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const failure = useSettingStorageFailure()

  if (!failure) return null

  return (
    <div className="mx-auto w-full max-w-3xl px-6 pt-6">
      <Callout tone="warning" title={t('settings.storage.title')}>
        <p className="text-sm">
          {t(failure.kind === 'read' ? 'settings.storage.unread' : 'settings.storage.unsaved')}
        </p>
      </Callout>
    </div>
  )
}
