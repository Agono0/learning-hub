'use client'

/**
 * Settings > Study defaults (SET-029 to SET-031, SET-033, SET-035, SET-038).
 *
 * Every row is a registry entry, so limits and defaults come from one place.
 * Number fields take Western or Arabic-Indic digits, check the range before
 * saving and say what is wrong in words. Changes apply live.
 */

import { useEffect, useState } from 'react'
import { SectionHeader } from '@/components/ui/section-header'
import { SectionResetButton } from '@/components/settings/SectionResetButton'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { optionKey } from '@learning-hub/core/settings/l3-definitions'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import type { SettingDef } from '@learning-hub/core/settings/registry'
import { SelectField } from '@/ui'
import { WholeNumberRow } from './rows'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'

/**
 * Reading typography (spec 13, settings > study).
 *
 * Every row writes a value the reading surface paints with: the resolver in
 * `@learning-hub/core/settings/typography` turns it into a custom property on `<html>` and
 * `globals.css` applies it to `.lh-reading-text`. The id is written out here so the wiring ratchet
 * can see the writer next to the row it belongs to.
 */
const READING_ROWS = [
  'study.reading-leading',
  'study.reading-measure',
  'study.reading-align',
  'study.letter-spacing-setting',
  'study.paragraph-spacing-setting',
  'study.hyphenation-preference',
] as const

function EnumRow({ id }: { id: (typeof READING_ROWS)[number] }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const value = useStoredSetting<string>(id)
  const def = SETTINGS_REGISTRY.get(id) as SettingDef
  return (
    <SelectField
      label={t(def.labelKey)}
      hint={t(def.descriptionKey)}
      value={value}
      onChange={(e) => writeStoredSetting(id, e.target.value)}
    >
      {(def.options ?? []).map((o) => (
        <option key={o} value={o}>
          {t(optionKey(def, o))}
        </option>
      ))}
    </SelectField>
  )
}

export function StudyDefaultsSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const newCards = useStoredSetting<number>('study.new-cards-per-day')

  return (
    <section id="settings-study-defaults" className="panel scroll-mt-32 space-y-5 md:scroll-mt-24">
      <SectionHeader
        title={t('settings.section.studyDefaults')}
        action={<SectionResetButton section="study" />}
      />
      <WholeNumberRow
        id="study.new-cards-per-day"
        t={t}
        locale={locale}
        onWrite={(n) => writeStoredSetting('study.new-cards-per-day', n)}
      />
      {newCards === 0 ? (
        <p className="text-sm text-secondary">{t('settings.study.zeroNew')}</p>
      ) : null}
      {READING_ROWS.map((id) => (
        <EnumRow key={id} id={id} />
      ))}
    </section>
  )
}
