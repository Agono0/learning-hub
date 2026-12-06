'use client'

/**
 * Settings > Appearance > contrast level (ACC-022).
 *
 * The level every theme has to meet. It is a registry enum like the rest, so the
 * label, the two options and the stored value all come from one declaration; the
 * marks under the theme picker read the same setting and re-render when it
 * changes.
 */

import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { optionKey } from '@learning-hub/core/settings/l3-definitions'
import { SelectField } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

const SETTING_ID = 'appearance.contrast-level'

export function ContrastLevelRow() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const def = SETTINGS_REGISTRY.get(SETTING_ID) as SettingDef
  const value = useStoredSetting<string>(SETTING_ID)

  return (
    <SelectField
      label={t(def.labelKey)}
      hint={t(def.descriptionKey)}
      value={value}
      onChange={(e) => writeStoredSetting(SETTING_ID, e.target.value)}
    >
      {(def.options ?? []).map((option) => (
        <option key={option} value={option}>
          {t(optionKey(def, option))}
        </option>
      ))}
    </SelectField>
  )
}
