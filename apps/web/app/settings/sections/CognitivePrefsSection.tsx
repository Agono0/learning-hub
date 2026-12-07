'use client'

/**
 * Settings > Fewer distractions and more forgiveness (SET-3). Four device switches, each a registry
 * entry declared in `core/cognitive/preferences-S6-U`. Each is read by the feature it controls: the
 * toast host, the tag pane's input and colour field, and the shared flow frame.
 */
import { COGNITIVE_PREFERENCE_DEFS } from '@learning-hub/core/cognitive/preferences-S6-U'
import { SectionHeader } from '@/components/ui/section-header'
import { Toggle } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'

function PrefRow({
  id,
  labelKey,
  descriptionKey,
}: {
  id: string
  labelKey: string
  descriptionKey: string
}) {
  const { t } = useAppTranslator()
  const on = useStoredSetting<boolean>(id) === true
  return (
    <Toggle
      checked={on}
      onChange={(next) => writeStoredSetting(id, next)}
      label={<span className="label">{t(labelKey)}</span>}
      description={t(descriptionKey)}
    />
  )
}

export function CognitivePrefsSection() {
  const { t } = useAppTranslator()
  return (
    <GlassPanel
      as="section"
      id="settings-cognitive-prefs"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('cognitive.prefs.title')} />
      {COGNITIVE_PREFERENCE_DEFS.map((def) => (
        <PrefRow
          key={def.id}
          id={def.id}
          labelKey={def.labelKey}
          descriptionKey={def.descriptionKey}
        />
      ))}
    </GlassPanel>
  )
}
