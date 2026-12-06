'use client'

/**
 * Settings > Study > Shared space (AMB-2200 to 2202, SET-007).
 *
 * Two controls that change what other people see: shared space mode, and hiding
 * the session title on a shared display. Both were read by the focus page and
 * the session lifecycle and written by nothing, which made them hard-coded
 * behaviour with a registry row rather than settings. A privacy control nobody
 * can turn on is not a privacy control.
 *
 * Each row carries its own audience note, because the two answer different
 * questions: who sees the session at all, and what they can tell it is about.
 */

import React from 'react'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { type createTranslator } from '@learning-hub/core/i18n'
import { SectionHeader } from '@/components/ui/section-header'
import { Toggle } from '@/ui'
import { AudienceNoteView } from '@/components/settings/AudienceNote'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

type T = ReturnType<typeof createTranslator>['t']

const ROWS = ['focus.shared.enabled', 'focus.shared.hide-title'] as const

export interface SharedSpaceViewProps {
  values: Record<string, boolean>
  t: T
  onChange: (id: string, next: boolean) => void
}

/** Presentational half: the copy, the notes and the switches. */
export function SharedSpaceView({ values, t, onChange }: SharedSpaceViewProps) {
  return (
    <div className="space-y-4">
      <SectionHeader title={t('settings.shared.heading')} />
      <p className="text-xs text-tertiary">{t('settings.shared.intro')}</p>
      {ROWS.map((id) => {
        const def = SETTINGS_REGISTRY.get(id) as SettingDef
        return (
          <div key={id}>
            <Toggle
              checked={values[id] === true}
              onChange={(next) => onChange(id, next)}
              label={<span className="label">{t(def.labelKey)}</span>}
              description={t(def.descriptionKey)}
            />
            <AudienceNoteView noteKey={def.audienceNote} t={t} />
          </div>
        )
      })}
    </div>
  )
}

/** Container: reads and writes the registry ids the focus code reads. */
export function SharedSpace() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const enabled = useStoredSetting<boolean>('focus.shared.enabled') as boolean
  const hideTitle = useStoredSetting<boolean>('focus.shared.hide-title') as boolean
  return (
    <SharedSpaceView
      values={{ 'focus.shared.enabled': enabled, 'focus.shared.hide-title': hideTitle }}
      t={t}
      onChange={(id, next) => writeStoredSetting(id, next)}
    />
  )
}
