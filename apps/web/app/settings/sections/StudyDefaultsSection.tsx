'use client'

/**
 * Settings > Study defaults (SET-029 to SET-031, SET-033, SET-035, SET-038).
 *
 * Every row is a registry entry, so limits and defaults come from one place.
 * Number fields take Western or Arabic-Indic digits, check the range before
 * saving and say what is wrong in words. Changes apply live.
 *
 * The six reading-typography settings are not rows here: they are one studio
 * (`ReadingTypographyStudio`) with a live sample above compact segmented controls, because a
 * select per choice hid what the choice does to text. The ids and their writer live there.
 */

import { SectionHeader } from '@/components/ui/section-header'
import { SectionResetButton } from '@/components/settings/SectionResetButton'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { ReadingTypographyStudio } from '@/components/settings/ReadingTypographyStudio'
import { Magnet } from '@/components/reactbits/Magnet/Magnet'
import { optionKey } from '@learning-hub/core/settings/l3-definitions'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import type { SettingDef } from '@learning-hub/core/settings/registry'
import { SelectField } from '@/ui'
import { WholeNumberRow } from './rows'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

export function StudyDefaultsSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const newCards = useStoredSetting<number>('study.new-cards-per-day')

  return (
    <GlassPanel
      as="section"
      id="settings-study-defaults"
      radius={18}
      className="p-4 scroll-mt-32 space-y-5 md:scroll-mt-24"
    >
      <SectionHeader
        title={t('settings.section.studyDefaults')}
        action={
          <Magnet strength={0.12}>
            <SectionResetButton section="study" />
          </Magnet>
        }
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
      <ReadingTypographyStudio />
    </GlassPanel>
  )
}
