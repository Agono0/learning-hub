'use client'

/**
 * Settings > Audio and playback (spec 13.46 SND-001/002/004, 13.81 VLM-001/003).
 *
 * Registry-driven like the ambient and language sections: every row is a
 * SETTINGS_REGISTRY entry rendered in the active interface language, so
 * labels, defaults and validation cannot drift from the spec. Rows apply
 * live through the settings store (SET-006).
 *
 * Wiring notes: card-audio/speech/UI-sound levels and the headphone safety
 * ceiling are consumed by the respective players as they adopt the registry;
 * the ambient mixer volume limit (ambient.volume-cap) lives in the Ambient
 * section. Commute-mode session settings (SND-003) land with the voice
 * session feature, not here.
 */

import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { SectionHeader } from '@/components/ui/section-header'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'
import { formatAppPercent } from '@/lib/format'
import { GlassPanel } from '@/components/ui/glass-panel'

/** One registry number rendered as a slider with a percent/x readout. */
function NumberRow({
  id,
  format,
  step,
  t,
}: {
  id: string
  format: (v: number) => string
  step: number
  t: (k: string) => string
}) {
  const def = SETTINGS_REGISTRY.get(id)!
  const value = useStoredSetting<number>(id)
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="label">
          {t(def.labelKey)}
        </label>
        <span className="text-sm tabular-nums text-tertiary">{format(value)}</span>
      </div>
      <p className="text-sm text-tertiary">{t(def.descriptionKey)}</p>
      <input
        id={id}
        type="range"
        min={def.min}
        max={def.max}
        step={step}
        value={value}
        onChange={(e) => writeStoredSetting(id, Number(e.target.value))}
        className="w-full accent-indigo-500"
      />
    </div>
  )
}

/** One registry enum rendered as a native select with translated options. */
function EnumRow({ id, t }: { id: string; t: (k: string) => string }) {
  const def = SETTINGS_REGISTRY.get(id)!
  const value = useStoredSetting<string>(id)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <label htmlFor={id} className="label">
          {t(def.labelKey)}
        </label>
        <div className="text-sm text-tertiary">{t(def.descriptionKey)}</div>
      </div>
      <select
        id={id}
        value={value}
        onChange={(e) => writeStoredSetting(id, e.target.value)}
        className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-sunken)"
      >
        {def.options!.map((opt) => (
          <option key={opt} value={opt}>
            {t(`${def.labelKey.replace(/\.label$/, '')}.${opt}`)}
          </option>
        ))}
      </select>
    </div>
  )
}

const percent = (v: number) => `${formatAppPercent(v)}`
const speed = (v: number) => `${v.toFixed(2).replace(/0$/, '')}x`

export function PlaybackSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <GlassPanel
      as="section"
      id="settings-audio"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.section.audio')} />
      <NumberRow id="audio.playback-speed" format={speed} step={0.25} t={t} />
      <EnumRow id="audio.autoplay-cards" t={t} />
      <EnumRow id="audio.recording-quality" t={t} />
      <NumberRow id="vlm.card-audio-volume" format={percent} step={0.05} t={t} />
      <NumberRow id="vlm.speech-volume" format={percent} step={0.05} t={t} />
      <NumberRow id="vlm.ui-sounds-volume" format={percent} step={0.05} t={t} />
      <NumberRow id="vlm.safety-ceiling" format={percent} step={0.05} t={t} />
    </GlassPanel>
  )
}
