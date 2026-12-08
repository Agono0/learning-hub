'use client'

/**
 * Settings > Appearance > Arabic font (THM-004, FNT-001 rules 1 and 4).
 *
 * Three choices, all of them working offline: two bundled faces and the device
 * stack. Each option is labelled in its own face, because that is the thing
 * being chosen and a name set in the current face tells you nothing about it.
 *
 * The preview is the acceptance criterion made visible: real Arabic with
 * harakat, a shadda and all three tanween forms, rendered at 150% text size in
 * the chosen face at that face's own leading. It has no fixed height and no
 * overflow clip, so a face whose marks do not fit shows it there rather than in
 * a lesson later.
 *
 * The choice is device-scoped (THM-004 rule 2), so it is stored through the
 * settings registry as a device setting and never enters a sync payload.
 */

import {
  ARABIC_FACE_FAMILY,
  ARABIC_FACES,
  ARABIC_PREVIEW_SAMPLE,
  ARABIC_PREVIEW_SCALE,
} from '@learning-hub/core/settings/appearance'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { fontAttribution } from '@learning-hub/core/settings/font-assets'
import { optionKey } from '@learning-hub/core/settings/l3-definitions'
import { Button } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { formatAppPercent } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

const SETTING_ID = 'appearance.arabic-face'

export function ArabicFontPicker() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const def = SETTINGS_REGISTRY.get(SETTING_ID) as SettingDef
  const value = useStoredSetting<string>(SETTING_ID)
  const attribution = fontAttribution(value)
  const face = ARABIC_FACES.includes(value as (typeof ARABIC_FACES)[number])
    ? (value as (typeof ARABIC_FACES)[number])
    : (def.default as (typeof ARABIC_FACES)[number])

  return (
    <div className="space-y-3" data-testid="arabic-font-picker">
      <div>
        <span className="label" id="arabic-face-label">
          {t(def.labelKey)}
        </span>
        <p className="text-sm text-tertiary">{t(def.descriptionKey)}</p>
      </div>

      <div role="radiogroup" aria-labelledby="arabic-face-label" className="flex flex-wrap gap-2">
        {ARABIC_FACES.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm has-checked:border-(--ac-text)"
          >
            <input
              type="radio"
              name="appearance-arabic-face"
              value={option}
              checked={face === option}
              onChange={() => writeStoredSetting(SETTING_ID, option)}
            />
            <span dir="rtl" lang="ar" style={{ fontFamily: ARABIC_FACE_FAMILY[option] }}>
              {t(optionKey(def, option))}
            </span>
          </label>
        ))}
      </div>

      {face === 'system' && (
        <p
          role="status"
          className="text-sm text-status-warning-text"
          data-testid="arabic-font-system-warning"
        >
          {t('settings.appearance.arabicFace.systemWarning')}
        </p>
      )}

      <div className="rounded-lg border border-line p-4" data-testid="arabic-font-preview">
        <p className="mb-2 text-xs text-tertiary">
          {t('settings.appearance.arabicFace.previewLabel', { percent: formatAppPercent(1.5) })}
        </p>
        <p
          dir="rtl"
          lang="ar"
          className="whitespace-normal break-words"
          style={{
            fontFamily: ARABIC_FACE_FAMILY[face],
            fontSize: `calc(${ARABIC_PREVIEW_SCALE}rem * var(--lh-font-scale, 1))`,
            lineHeight: 'var(--lh-arabic-leading, 1.75)',
          }}
        >
          {ARABIC_PREVIEW_SAMPLE}
        </p>
      </div>

      {attribution && (
        <p className="text-xs text-tertiary" data-testid="arabic-font-attribution">
          {t('settings.appearance.arabicFace.attribution', {
            family: attribution.family,
            license: attribution.licenseName,
          })}
        </p>
      )}

      <Button
        variant="ghost"
        disabled={face === (def.default as string)}
        onClick={() => writeStoredSetting(SETTING_ID, def.default)}
      >
        {t('settings.appearance.arabicFace.reset')}
      </Button>
    </div>
  )
}
