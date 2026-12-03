'use client'

/**
 * Settings > Privacy (SET-038). One switch and the paragraph that says what the switch counts.
 *
 * The paragraph stays with the switch: it is the only thing on the page that says what "usage
 * counts" means, and it used to sit several sections below the control it explains.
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
import { ToggleFrame } from './rows'

export function PrivacySection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)

  return (
    <section id="settings-privacy" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
      <SectionHeader title={t('settings.section.privacy')} />
      <ToggleRow id="privacy.telemetry" t={t} />
      <p className="text-sm text-tertiary">{t('settings.privacy.telemetry.collected')}</p>
    </section>
  )
}
