/**
 * Simple mode's switch as a settings row (OBS-008, SET-3). Its own file because the settings
 * registry imports it, and the registry is on the path of every route that reads a stored setting:
 * `./simple` imports the settings search, which imports the whole i18n index, and with it the
 * Arabic catalog chunk came into the route-bytes graph of every such route (about 1 MB on
 * /backup/safety and /backup/legacy-scan, which translate nothing themselves). This file imports
 * only a type, so the registry no longer reaches the catalogs.
 */
import type { SettingDef } from '../settings/registry'

export const SIMPLE_MODE_SETTING_ID = 'simple-mode'

/** The switch. Registered with the rest of the settings; off by default. */
export const SIMPLE_MODE_SETTING: SettingDef = {
  id: SIMPLE_MODE_SETTING_ID,
  section: 'appearance',
  labelKey: 'cognitive.simple.settingLabel',
  descriptionKey: 'cognitive.simple.settingDescription',
  type: 'boolean',
  default: false,
  scope: 'device',
  apply: 'live',
  keywords: {
    en: ['simple', 'easy', 'advanced', 'fewer options'],
    ar: ['بسيط', 'سهل', 'متقدم', 'خيارات أقل'],
  },
}
