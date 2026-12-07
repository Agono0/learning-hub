'use client'
import { SectionHeader } from '@/components/ui/section-header'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import '../settings-lane-catalogs'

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
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'

export function KeyboardSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const shortcuts = useStoredSetting<boolean>('shortcuts.enabled')

  return (
    <GlassPanel
      as="section"
      id="settings-keyboard"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.pageSection.shortcuts')} />
      <ToggleRow id="shortcuts.enabled" t={t} />
      <ToggleRow id="shortcuts.keep-chords" t={t} disabled={shortcuts} />
    </GlassPanel>
  )
}
