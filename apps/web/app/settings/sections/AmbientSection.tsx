'use client'

/**
 * Settings > Ambient sounds (spec 13.05 registry section 'study'/'privacy').
 *
 * Rows are generated from the core settings registry, so the labels,
 * descriptions, defaults and validation can never drift from the spec:
 * the toggle/slider text comes from the i18n catalog via the registry's
 * labelKey, in the active interface language (I18N-002 in-app).
 *
 * Live effects:
 * - Ducking toggles the running DuckController in place (SET-006).
 * - Volume limit is read by MixerPanel when the master slider moves.
 * - Online scenes is read by the scene screen before loading any
 *   network background (video/YouTube/stream - never fetched otherwise).
 */

import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import Link from 'next/link'
import { Toggle } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { getDuckController } from '@/lib/audio-duck'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

/** Percent display for the 0.1-0.8 volume limit slider. */
function capPercent(v: number): number {
  return Math.round(v * 100)
}

export function AmbientSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const onlineScenes = useStoredSetting<boolean>('ambient.online-scenes')
  const backgroundAudio = useStoredSetting<boolean>('ambient.background-audio')
  const ducking = useStoredSetting<boolean>('ambient.ducking')
  const volumeCap = useStoredSetting<number>('ambient.volume-cap')

  const duckingDef = SETTINGS_REGISTRY.get('ambient.ducking')!
  const onlineDef = SETTINGS_REGISTRY.get('ambient.online-scenes')!
  const bgDef = SETTINGS_REGISTRY.get('ambient.background-audio')!
  const capDef = SETTINGS_REGISTRY.get('ambient.volume-cap')!

  const setDucking = (next: boolean) => {
    writeStoredSetting('ambient.ducking', next)
    // Live apply: the shared controller flips immediately; an active duck
    // restores the mixer at once when ducking is switched off mid-speech.
    void getDuckController().then((c) => c.setEnabled(next))
  }

  return (
    <GlassPanel
      as="section"
      id="settings-ambient"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.section.ambient')} />

      <Toggle
        checked={ducking}
        onChange={setDucking}
        label={t(duckingDef.labelKey)}
        description={t(duckingDef.descriptionKey)}
      />
      <Toggle
        checked={backgroundAudio}
        onChange={(next) => writeStoredSetting('ambient.background-audio', next)}
        label={t(bgDef.labelKey)}
        description={t(bgDef.descriptionKey)}
      />
      <Toggle
        checked={onlineScenes}
        onChange={(next) => writeStoredSetting('ambient.online-scenes', next)}
        label={t(onlineDef.labelKey)}
        description={t(onlineDef.descriptionKey)}
      />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="ambient-volume-cap" className="label">
            {t(capDef.labelKey)}
          </label>
          <span className="text-sm tabular-nums text-tertiary">{capPercent(volumeCap)}%</span>
        </div>
        <p className="text-sm text-tertiary">{t(capDef.descriptionKey)}</p>
        <input
          id="ambient-volume-cap"
          type="range"
          min={capDef.min}
          max={capDef.max}
          step={0.05}
          value={volumeCap}
          onChange={(e) => writeStoredSetting('ambient.volume-cap', Number(e.target.value))}
          className="w-full accent-indigo-500"
        />
      </div>

      {/* Sound pack management lives on the storage sub-page (AMB-102). */}
      <p className="text-xs">
        <Link href="/settings/storage" className="text-ac-text underline">
          {t('settings.packs.manageLink')}
        </Link>
      </p>
    </GlassPanel>
  )
}
