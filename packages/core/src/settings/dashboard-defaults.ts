/**
 * Dashboard settings (dashboard.system).
 *
 * Today can present itself in more than one way; this records which way a person chose. It is
 * `account` scope so every surface reads the same value through the settings registry. Like every
 * other account-scope setting today, the value is device-local until the settings sync API lands
 * (see apps/web/src/lib/settings-store.ts); the dashboard inherits that gap rather than adding one.
 */
import type { SettingDef } from './registry'

export const DASHBOARD_SETTING_DEFS: readonly SettingDef[] = [
  {
    id: 'dashboard.system',
    section: 'appearance',
    labelKey: 'settings.dashboard.system.label',
    descriptionKey: 'settings.dashboard.system.description',
    type: 'enum',
    options: ['choose', 'rail', 'deck', 'grid'],
    default: 'choose',
    scope: 'account',
    apply: 'live',
    keywords: {
      en: ['dashboard', 'today', 'layout', 'way of seeing', 'cards'],
      ar: ['لوحة', 'اليوم', 'تخطيط', 'طريقة العرض'],
    },
  },
]
