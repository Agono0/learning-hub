'use client'
import { SectionHeader } from '@/components/ui/section-header'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'

import { ToggleFrame } from './rows'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'

export function BackupSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const def = SETTINGS_REGISTRY.get('sync.backup-reminder') as SettingDef
  const reminderOn = useStoredSetting<boolean>('sync.backup-reminder')

  return (
    <section id="settings-backup" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
      <SectionHeader title={t('settings.section.backup')} />
      <ToggleFrame
        id="sync.backup-reminder"
        label={t(def.labelKey)}
        hint={t(def.descriptionKey)}
        checked={reminderOn}
        onChange={(next) => writeStoredSetting('sync.backup-reminder', next)}
      />
    </section>
  )
}
