'use client'

/**
 * Settings > Backup (SET-035). The reminder and the interval it counts in.
 *
 * Both used to sit under Study defaults, so a panel about a study session also owned whether the
 * app reminds you to export a backup.
 */
import { createTranslator } from '@learning-hub/core'
import { SectionHeader } from '@/components/ui/section-header'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'

type T = (key: string, params?: Record<string, string | number>) => string

/** One switch, written where its id is named so the wiring ratchet can see the pair. */
function ToggleRow({ id, t, disabled }: { id: string; t: T; disabled?: boolean }) {
  const def = SETTINGS_REGISTRY.get(id) as SettingDef
  const value = useStoredSetting<boolean>(id)
  return (
    <ToggleFrame
      id={id}
      label={t(def.labelKey)}
      hint={t(def.descriptionKey)}
      checked={value}
      disabled={disabled}
      onChange={(next) => writeStoredSetting(id, next)}
    />
  )
}
import { ToggleFrame, WholeNumberRow } from './rows'

export function BackupSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const backupOn = useStoredSetting<boolean>('sync.backup-reminder')

  return (
    <section id="settings-backup" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
      <SectionHeader title={t('settings.section.backup')} />
      <ToggleRow id="sync.backup-reminder" t={t} />
      {backupOn ? (
        <WholeNumberRow
          id="sync.backup-interval-days"
          t={t}
          locale={locale}
          onWrite={(n) => writeStoredSetting('sync.backup-interval-days', n)}
        />
      ) : null}
    </section>
  )
}
