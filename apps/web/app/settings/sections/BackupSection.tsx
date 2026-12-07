'use client'
import { SectionHeader } from '@/components/ui/section-header'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'

import { ToggleFrame } from './rows'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

export function BackupSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const def = SETTINGS_REGISTRY.get('sync.backup-reminder') as SettingDef
  const reminderOn = useStoredSetting<boolean>('sync.backup-reminder')

  return (
    <GlassPanel
      as="section"
      id="settings-backup"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.section.backup')} />
      <ToggleFrame
        id="sync.backup-reminder"
        label={t(def.labelKey)}
        hint={t(def.descriptionKey)}
        checked={reminderOn}
        onChange={(next) => writeStoredSetting('sync.backup-reminder', next)}
      />
    </GlassPanel>
  )
}
