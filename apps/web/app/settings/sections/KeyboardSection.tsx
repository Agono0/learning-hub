'use client'

/**
 * Settings > Keyboard shortcuts (SET-033). The master switch and the one rule that survives it.
 *
 * These two rows used to sit in Study defaults, where a panel about how many cards a session serves
 * also switched the keyboard off. They belong beside the shortcut map, not beside the card counts.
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

export function KeyboardSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const shortcuts = useStoredSetting<boolean>('shortcuts.enabled')

  return (
    <section id="settings-keyboard" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
      <SectionHeader title={t('settings.pageSection.shortcuts')} />
      <ToggleRow id="shortcuts.enabled" t={t} />
      <ToggleRow id="shortcuts.keep-chords" t={t} disabled={shortcuts} />
    </section>
  )
}
