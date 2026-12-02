'use client'

/**
 * Settings > Study defaults (SET-029 to SET-031, SET-033, SET-035, SET-038).
 *
 * Every row is a registry entry, so limits and defaults come from one place.
 * Number fields take Western or Arabic-Indic digits, check the range before
 * saving and say what is wrong in words. Changes apply live.
 */

import { useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { SectionHeader } from '@/components/ui/section-header'
import { SectionResetButton } from '@/components/settings/SectionResetButton'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { WholeNumberRow } from './rows'

export function StudyDefaultsSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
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
      <WholeNumberRow
        id="study.review-cap"
        t={t}
        locale={locale}
        onWrite={(n) => writeStoredSetting('study.review-cap', n)}
      />
    </section>
  )
}
