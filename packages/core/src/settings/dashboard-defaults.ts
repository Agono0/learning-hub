/**
 * Dashboard settings (dashboard.system).
 *
 * Today can present itself in more than one way; this records which way a person chose. It is
 * `account` scope, so the choice is saved to the member's account and sent through
 * `/api/settings/sync` (see apps/web/src/lib/settings-sync.ts). Every surface reads the same value
 * through the settings registry. An unknown value is refused by the sync planner
 * (packages/core/src/settings/sync-api.ts) because it fails `loadSetting`.
 */
import type { SettingDef } from './registry'

export const DASHBOARD_SYSTEM_OPTIONS = ['choose', 'rail', 'deck', 'grid'] as const

export const DASHBOARD_SETTING_DEFS: readonly SettingDef[] = [
  {
    id: 'dashboard.system',
    section: 'appearance',
    labelKey: 'settings.dashboard.system.label',
    descriptionKey: 'settings.dashboard.system.description',
    type: 'enum',
    options: DASHBOARD_SYSTEM_OPTIONS,
    optionLabelKeys: {
      choose: 'settings.dashboard.system.option.choose',
      rail: 'settings.dashboard.system.option.rail',
      deck: 'settings.dashboard.system.option.deck',
      grid: 'settings.dashboard.system.option.grid',
    },
    default: 'choose',
    scope: 'account',
    apply: 'live',
    keywords: {
      en: ['dashboard', 'today', 'layout', 'way of seeing', 'cards'],
      ar: ['لوحة', 'اليوم', 'تخطيط', 'طريقة العرض'],
    },
  },
]
