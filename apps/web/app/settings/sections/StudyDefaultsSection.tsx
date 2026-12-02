'use client'

/**
 * Settings > Study defaults (SET-029 to SET-031, SET-033, SET-035, SET-038).
 *
 * Every row is a registry entry, so limits and defaults come from one place.
 * Number fields take Western or Arabic-Indic digits, check the range before
 * saving and say what is wrong in words. Changes apply live.
 */

import { useEffect, useState } from 'react'
import {
  SETTINGS_REGISTRY,
  createTranslator,
  formatNumber,
  parseWholeNumber,
  retentionPercent,
  type SettingDef,
} from '@learning-hub/core'
import { Toggle } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { SectionResetButton } from '@/components/settings/SectionResetButton'
import { SharedSpace } from '@/components/settings/SharedSpace'
import { SoundControls } from '@/components/settings/SoundControls'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'

type T = (key: string, params?: Record<string, string | number>) => string

function WholeNumberRow({ id, t, locale }: { id: string; t: T; locale: string }) {
  const def = SETTINGS_REGISTRY.get(id) as SettingDef
  const value = useStoredSetting<number>(id)
  const fmt = (n: number) => formatNumber(n, locale, { useGrouping: false })
  const [text, setText] = useState(fmt(value))
  const [bad, setBad] = useState(false)
  useEffect(() => {
    setText(formatNumber(value, locale, { useGrouping: false }))
  }, [value, locale])
  const commit = () => {
    const n = parseWholeNumber(text)
    if (
      n === null ||
      n < (def.min ?? 0) ||
      n > (def.max ?? Infinity) ||
      !writeStoredSetting(id, n)
    ) {
      setBad(true)
      return
    }
    setBad(false)
    setText(fmt(n))
  }
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="label">
        {t(def.labelKey)}
      </label>
      <p className="text-sm text-tertiary" id={`${id}-d`}>
        {t(def.descriptionKey)}
      </p>
      <input
        id={id}
        inputMode="numeric"
        dir="ltr"
        value={text}
        aria-invalid={bad}
        aria-describedby={`${id}-d ${id}-e`}
        onChange={(e) => {
          setText(e.target.value)
          setBad(false)
        }}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="min-h-11 w-28 rounded-[16px] border border-line bg-transparent px-3 tabular-nums"
      />
      <p id={`${id}-e`} role={bad ? 'alert' : undefined} className="text-sm text-danger-text">
        {bad ? t('settings.study.range', { min: def.min ?? 0, max: def.max ?? 0 }) : ''}
      </p>
    </div>
  )
}

function ToggleRow({ id, t, disabled }: { id: string; t: T; disabled?: boolean }) {
  const def = SETTINGS_REGISTRY.get(id) as SettingDef
  const value = useStoredSetting<boolean>(id)
  return (
    <Toggle
      checked={value}
      disabled={disabled}
      onChange={(next) => writeStoredSetting(id, next)}
      label={t(def.labelKey)}
      description={t(def.descriptionKey)}
    />
  )
}

export function StudyDefaultsSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const newCards = useStoredSetting<number>('study.new-cards-per-day')
  const retention = useStoredSetting<number>('study.desired-retention')
  const shortcuts = useStoredSetting<boolean>('shortcuts.enabled')
  const backupOn = useStoredSetting<boolean>('sync.backup-reminder')
  const retentionDef = SETTINGS_REGISTRY.get('study.desired-retention') as SettingDef
  const pct = (n: number) => formatNumber(n, locale, { style: 'percent', maximumFractionDigits: 0 })

  return (
    <section id="settings-study-defaults" className="panel scroll-mt-32 space-y-5 md:scroll-mt-24">
      <SectionHeader
        title={t('settings.section.studyDefaults')}
        action={<SectionResetButton section="study" />}
      />
      <WholeNumberRow id="study.new-cards-per-day" t={t} locale={locale} />
      {newCards === 0 ? (
        <p className="text-sm text-secondary">{t('settings.study.zeroNew')}</p>
      ) : null}
      <WholeNumberRow id="study.review-cap" t={t} locale={locale} />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="study.desired-retention" className="label">
            {t(retentionDef.labelKey)}
          </label>
          <span className="text-sm tabular-nums text-tertiary">
            {pct(retentionPercent(retention) / 100)}
          </span>
        </div>
        <p className="text-sm text-tertiary">
          {t(retentionDef.descriptionKey)} {t('settings.study.retention.tradeoff')}
        </p>
        <input
          id="study.desired-retention"
          type="range"
          min={retentionDef.min}
          max={retentionDef.max}
          step={0.01}
          value={retention}
          onChange={(e) => writeStoredSetting('study.desired-retention', Number(e.target.value))}
          className="w-full accent-indigo-500"
        />
      </div>

      <ToggleRow id="shortcuts.enabled" t={t} />
      <ToggleRow id="shortcuts.keep-chords" t={t} disabled={shortcuts} />

      <ToggleRow id="privacy.telemetry" t={t} />
      <p className="text-sm text-tertiary">{t('settings.privacy.telemetry.collected')}</p>

      <ToggleRow id="sync.backup-reminder" t={t} />
      {backupOn ? <WholeNumberRow id="sync.backup-interval-days" t={t} locale={locale} /> : null}
      <SharedSpace />
      <SoundControls />
    </section>
  )
}
