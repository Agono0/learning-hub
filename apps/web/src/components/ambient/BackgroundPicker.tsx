'use client'

/**
 * Generated background picker (spec 08.09, AMB-951 rules 1, 3, 5 and 7).
 *
 * Five presets, each drawn locally from the scene's seed, each with only the three parameters the
 * registry allows: speed, intensity and hue shift. A preset the device cannot afford is shown as
 * unavailable rather than hidden, so the learner knows it exists and why it is off. Saving writes the
 * scene document through the same route the rest of the scene editing uses; nothing here renders raw
 * shader code, because there is none to render.
 */
import React, { useMemo, useState } from 'react'
import { type Scene, type SceneBackground } from '@learning-hub/core/ambient/scene'
import {
  GENERATED_PRESETS,
  animatedLayerBudget,
  presetAllowedOnTier,
  resolvePresetParams,
  type DeviceTier,
  type GeneratedPresetId,
  type PresetParamKey,
} from '@learning-hub/core/ambient/generated-presets'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './ambient-lane-catalogs'

/** A coarse tier from what the browser reports; anything unknown is treated as a medium device. */
function deviceTier(): DeviceTier {
  if (typeof navigator === 'undefined') return 'medium'
  const cores = navigator.hardwareConcurrency ?? 4
  if (cores <= 4) return 'low'
  return 'medium'
}

export function BackgroundPicker({
  scene,
  open,
  onClose,
  onSaved,
}: {
  scene: Scene
  open: boolean
  onClose: () => void
  onSaved: (scene: Scene) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const tier = useMemo(deviceTier, [])
  const budget = animatedLayerBudget()

  const currentBackground = scene.background
  const currentPreset =
    currentBackground.kind === 'generated'
      ? currentBackground.preset
      : ('drifting-gradient' as GeneratedPresetId)
  const currentSeed = currentBackground.kind === 'generated' ? currentBackground.seed : 1

  const [preset, setPreset] = useState<GeneratedPresetId>(currentPreset)
  const [params, setParams] = useState(() =>
    resolvePresetParams(
      currentPreset,
      currentBackground.kind === 'generated' ? currentBackground.params : null,
    ),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const selected = GENERATED_PRESETS.find((entry) => entry.id === preset) ?? GENERATED_PRESETS[0]!

  const choose = (id: GeneratedPresetId) => {
    setPreset(id)
    setParams((previous) => resolvePresetParams(id, previous))
  }

  const save = async () => {
    setSaving(true)
    setError(null)
    const background: SceneBackground = { kind: 'generated', preset, seed: currentSeed, params }
    try {
      const result = await apiSend<{ scene: Scene }>('/api/scenes', 'POST', {
        ...scene,
        background,
      })
      onSaved(result.scene ?? { ...scene, background })
      onClose()
    } catch {
      setError(t('ambient.preset.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-x-4 top-16 z-[70] mx-auto max-w-2xl space-y-3 rounded-2xl bg-white/95 p-4 text-sm shadow-xl backdrop-blur dark:bg-neutral-900/95">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{t('ambient.preset.title')}</h2>
        <Button variant="ghost" onClick={onClose}>
          {t('ambient.preset.close')}
        </Button>
      </div>
      <p className="text-xs text-secondary">
        {t('ambient.preset.body', { fps: String(budget.fps) })}
      </p>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {GENERATED_PRESETS.map((entry) => {
          const allowed = presetAllowedOnTier(entry.id, tier)
          return (
            <li key={entry.id}>
              <button
                type="button"
                disabled={!allowed}
                aria-pressed={entry.id === preset}
                onClick={() => choose(entry.id)}
                className={`w-full rounded-lg border px-2 py-2 text-start text-xs ${entry.id === preset ? 'border-(--hub-accent) font-medium' : 'border-neutral-200 dark:border-(--hub-border)'} ${allowed ? '' : 'opacity-50'}`}
              >
                <span className="block">{t(entry.nameKey)}</span>
                <span className="block text-tertiary">
                  {allowed ? t(entry.descriptionKey) : t('ambient.preset.tooHeavy')}
                </span>
                {entry.surface === 'dark' ? (
                  <span className="block text-tertiary">{t('ambient.preset.alwaysDark')}</span>
                ) : null}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="space-y-2">
        {selected.params.map((spec) => (
          <label key={spec.key} className="block text-xs">
            <span className="mb-1 block text-secondary">
              {t(`ambient.preset.param.${spec.key}`)}
            </span>
            <input
              type="range"
              min={spec.min}
              max={spec.max}
              step={spec.step}
              value={params[spec.key as PresetParamKey]}
              onChange={(event) =>
                setParams((previous) => ({ ...previous, [spec.key]: Number(event.target.value) }))
              }
              className="w-full"
            />
          </label>
        ))}
      </div>

      {error ? (
        <p className="text-xs text-status-danger-text" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button onClick={save} disabled={saving || !presetAllowedOnTier(preset, tier)}>
          {saving ? t('ambient.preset.saving') : t('ambient.preset.save')}
        </Button>
      </div>
    </div>
  )
}
