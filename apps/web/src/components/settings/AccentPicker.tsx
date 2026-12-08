'use client'

/**
 * Settings > Appearance > accent colour (THM-003).
 *
 * The accent paints interactive highlights and nothing else, so the swatches are
 * the product itself rather than colour chips: each one is a small set of the
 * surfaces the accent actually appears on (a ring, a filled bar), which makes the
 * light and dark behaviour visible before it is chosen.
 *
 * A custom value is checked as it is typed against both surfaces the app paints
 * on. A failing value cannot be saved and says the ratio it reached and the one
 * it needed (rule 2), so the refusal is a measurement rather than a "no".
 *
 * Presets come from the core preset list, which is the app's own accent steps
 * filtered to those that clear the floor on both themes (rule 1). A step that
 * does not read on the dark surface is left out rather than silently shipped.
 */

import { useMemo, useState } from 'react'
import {
  ACCENT_EXCLUDED,
  ACCENT_MIN_RATIO,
  ACCENT_PRESETS,
  accentPreset,
  checkAccent,
  normalizeAccent,
} from '@learning-hub/core/settings/accent-choice'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppNumber } from '@/lib/format'
import './settings-lane-catalogs'

const SETTING_ID = 'appearance.accent'

/** A contrast ratio reads to two places; the digits and the decimal mark are the reader's. */
const RATIO_DIGITS: Intl.NumberFormatOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}

export function AccentPicker() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const def = SETTINGS_REGISTRY.get(SETTING_ID) as SettingDef
  const stored = useStoredSetting<string>(SETTING_ID)
  const [draft, setDraft] = useState('')

  const selectedPreset = accentPreset(stored)
  const draftCheck = useMemo(() => (draft.trim() ? checkAccent(draft) : null), [draft])

  return (
    <fieldset className="rounded-lg border border-line p-3" data-testid="accent-picker">
      <legend className="px-1 text-sm font-medium">{t(def.labelKey)}</legend>
      <p className="mb-3 text-sm text-tertiary">{t(def.descriptionKey)}</p>

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t(def.labelKey)}>
        {ACCENT_PRESETS.map((preset) => {
          const active = selectedPreset?.id === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={active}
              data-testid={`accent-preset-${preset.id}`}
              onClick={() => {
                writeStoredSetting(SETTING_ID, preset.id)
                setDraft('')
              }}
              className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm [@media(pointer:coarse)]:min-h-11"
              style={active ? { borderColor: preset.value } : undefined}
            >
              <span
                aria-hidden
                className="inline-block size-3 rounded-full"
                style={{ backgroundColor: preset.value }}
              />
              <span>{t(preset.labelKey)}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex flex-col gap-1">
        <label className="text-sm font-medium" htmlFor="accent-custom">
          {t('settings.appearance.accent.custom')}
        </label>
        <input
          id="accent-custom"
          data-testid="accent-custom"
          type="text"
          inputMode="text"
          dir="ltr"
          value={draft}
          placeholder={t('settings.appearance.accent.customHint')}
          onChange={(e) => setDraft(e.target.value)}
          className="w-40 rounded-md border border-line px-2 py-1 font-mono text-sm"
        />
        {draftCheck ? (
          <p
            data-testid="accent-custom-status"
            className="text-sm"
            aria-live="polite"
            style={{
              color: draftCheck.passes ? 'var(--color-hub-accent)' : 'var(--hub-danger, #b3261e)',
            }}
          >
            {draftCheck.value === null
              ? t('settings.appearance.accent.notColour')
              : draftCheck.passes
                ? t('settings.appearance.accent.passes', { ratio: draftCheck.worst })
                : t('settings.appearance.accent.fails', {
                    surface: t(
                      `settings.appearance.accent.surface.${draftCheck.dark <= draftCheck.light ? 'dark' : 'light'}`,
                    ),
                    ratio: draftCheck.worst,
                    required: ACCENT_MIN_RATIO,
                  })}
          </p>
        ) : null}
        <button
          type="button"
          data-testid="accent-custom-save"
          disabled={!draftCheck?.passes}
          onClick={() => {
            const value = normalizeAccent(draft)
            if (value && checkAccent(value).passes) {
              writeStoredSetting(SETTING_ID, value)
              setDraft('')
            }
          }}
          className="w-fit rounded-md border border-line px-3 py-1 text-sm [@media(pointer:coarse)]:min-h-11 disabled:opacity-50"
        >
          {t('settings.appearance.accent.use')}
        </button>
      </div>

      {ACCENT_EXCLUDED.length > 0 ? (
        <p className="mt-3 text-xs text-tertiary" data-testid="accent-excluded">
          {ACCENT_EXCLUDED.map((e) => `${e.id} ${formatAppNumber(e.worst, RATIO_DIGITS)}:1`).join(
            ', ',
          )}
        </p>
      ) : null}
    </fieldset>
  )
}
