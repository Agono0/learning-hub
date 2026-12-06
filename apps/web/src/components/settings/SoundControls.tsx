'use client'

/**
 * Settings > Study > Sounds (spec 08 file 47, AMB-4500; SET-007 ratchet).
 *
 * The five cue settings were read by the session lifecycle and the sound rules
 * and written by nothing: the start cue, the end cue, the milestone cue, its
 * spacing and the volume were hard-coded behaviour wearing registry rows. This
 * block is the control surface they were missing.
 *
 * The volume is a device setting, because output hardware differs per device,
 * and it is shown as a percentage with the learner's own numerals rather than a
 * raw 0.4.
 */

import React from 'react'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { type createTranslator } from '@learning-hub/core/i18n'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { SectionHeader } from '@/components/ui/section-header'
import { Toggle } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

type T = ReturnType<typeof createTranslator>['t']

const TOGGLES = ['focus.cue.start', 'focus.cue.end', 'focus.cue.milestone'] as const
const MILESTONE_MINUTES = 'focus.cue.milestone-minutes'
const VOLUME = 'focus.cue.volume'

export interface SoundControlsViewProps {
  values: Record<string, boolean | number>
  locale: string
  t: T
  onChange: (id: string, next: boolean | number) => void
}

/** Presentational half: switches, the spacing field and the volume slider. */
export function SoundControlsView({ values, locale, t, onChange }: SoundControlsViewProps) {
  const minutesDef = SETTINGS_REGISTRY.get(MILESTONE_MINUTES) as SettingDef
  const volumeDef = SETTINGS_REGISTRY.get(VOLUME) as SettingDef
  const volume = typeof values[VOLUME] === 'number' ? (values[VOLUME] as number) : 0
  const percent = Math.round(volume * 100)
  const milestoneOn = values['focus.cue.milestone'] === true

  return (
    <div className="space-y-4">
      <SectionHeader title={t('settings.sounds.heading')} />
      <p className="text-xs text-tertiary">{t('settings.sounds.intro')}</p>

      {TOGGLES.map((id) => {
        const def = SETTINGS_REGISTRY.get(id) as SettingDef
        return (
          <div key={id}>
            <Toggle
              checked={values[id] === true}
              onChange={(next) => onChange(id, next)}
              label={<span className="label">{t(def.labelKey)}</span>}
              description={t(def.descriptionKey)}
            />
          </div>
        )
      })}

      {milestoneOn && (
        <label className="block text-sm">
          <span className="label mb-1 block">{t(minutesDef.labelKey)}</span>
          <input
            type="number"
            className="input w-24"
            min={minutesDef.min ?? 5}
            max={minutesDef.max ?? 120}
            value={String(values[MILESTONE_MINUTES] ?? minutesDef.default)}
            aria-label={t(minutesDef.labelKey)}
            onChange={(e) => {
              const next = Number(e.target.value)
              if (
                Number.isFinite(next) &&
                next >= (minutesDef.min ?? 5) &&
                next <= (minutesDef.max ?? 120)
              ) {
                onChange(MILESTONE_MINUTES, Math.round(next))
              }
            }}
          />
          <span className="ms-2 text-xs text-tertiary">{t(minutesDef.descriptionKey)}</span>
        </label>
      )}

      <label className="block text-sm">
        <span className="label mb-1 block">{t(volumeDef.labelKey)}</span>
        <span className="flex items-center gap-3">
          <input
            type="range"
            className="w-full"
            min={0}
            max={1}
            step={0.05}
            value={String(volume)}
            aria-label={t(volumeDef.labelKey)}
            onChange={(e) => {
              const next = Number(e.target.value)
              if (Number.isFinite(next)) onChange(VOLUME, Math.min(1, Math.max(0, next)))
            }}
          />
          <output className="w-12 text-end text-sm tabular-nums">
            {t('settings.sounds.volumeValue', { percent })}
          </output>
        </span>
        <span className="mt-1 block text-xs text-tertiary">{t(volumeDef.descriptionKey)}</span>
      </label>
    </div>
  )
}

/** Container: reads and writes the registry ids the sound rules read. */
export function SoundControls() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const start = useStoredSetting<boolean>('focus.cue.start') as boolean
  const end = useStoredSetting<boolean>('focus.cue.end') as boolean
  const milestone = useStoredSetting<boolean>('focus.cue.milestone') as boolean
  const minutes = useStoredSetting<number>('focus.cue.milestone-minutes') as number
  const volume = useStoredSetting<number>('focus.cue.volume') as number
  return (
    <SoundControlsView
      values={{
        'focus.cue.start': start,
        'focus.cue.end': end,
        'focus.cue.milestone': milestone,
        [MILESTONE_MINUTES]: minutes,
        [VOLUME]: volume,
      }}
      locale={locale}
      t={t}
      onChange={(id, next) => writeStoredSetting(id, next)}
    />
  )
}
