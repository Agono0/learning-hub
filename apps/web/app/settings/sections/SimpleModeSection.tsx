'use client'

/**
 * Settings > Simple mode (SET-3). One switch, stored on this device. While it is on the settings
 * page hides the advanced section and every row the registry declares advanced
 * (`SimpleModeGate`, `isHiddenInSimpleMode`); search still finds them, marked as hidden. The row
 * carries its one plain sentence of help (`helpForSetting`).
 */
import { helpForSetting } from '@learning-hub/core/cognitive/help'
import { SectionHeader } from '@/components/ui/section-header'
import { Toggle } from '@/ui'
import { setSimpleMode, useSimpleMode } from '@/lib/simple-mode'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'

export function SimpleModeSection() {
  const { t } = useAppTranslator()
  const simple = useSimpleMode()
  const help = helpForSetting('simple-mode')
  return (
    <GlassPanel
      as="section"
      id="settings-simple-mode"
      radius={18}
      className="p-4 scroll-mt-32 space-y-3 md:scroll-mt-24"
    >
      <SectionHeader title={t('cognitive.simple.settingLabel')} />
      <Toggle
        checked={simple}
        onChange={(next) => setSimpleMode(next)}
        label={<span className="label">{t('cognitive.simple.settingLabel')}</span>}
        description={t('cognitive.simple.settingDescription')}
      />
      {help ? (
        <p className="text-sm text-tertiary" data-testid="simple-mode-help">
          {t(help.lineKey)}
        </p>
      ) : null}
    </GlassPanel>
  )
}
