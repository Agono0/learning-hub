'use client'

/**
 * Settings > Backup (SET-035). The backup reminder.
 *
 * It used to sit under Study defaults, so a panel about a study session also owned whether the
 * app reminds you to export a backup.
 */
import { createTranslator } from '@learning-hub/core'
import { SectionHeader } from '@/components/ui/section-header'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'

import { ToggleFrame } from './rows'

export function BackupSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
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
