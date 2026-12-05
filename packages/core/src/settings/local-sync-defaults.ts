/**
 * Discovery and local sync settings (spec 26, LSYN-021 to LSYN-028), declared
 * here and spread onto the registry at its tail.
 *
 * Every one of these is device scope, and that is the point: they describe the
 * radio, the battery and the network in front of the user, so they never travel
 * in a sync payload (SET-004 rule 1 keeps them out by construction). A device
 * that joined a pair must not inherit another device's advertising state.
 *
 * Defaults follow the spec, and the safe direction where the spec names one:
 * discovery on (LSYN-021 rule 1), advertising off (LSYN-022 rule 1, DISC-001
 * rule 3), background scanning on with the fixed duty cycle (LSYN-024 rule 1),
 * screen-off advertising off (rule 2), stealth off (LSYN-025 rule 1), a 2 GB
 * session budget (LSYN-027 rule 1) and attachments on demand (LSYN-028 rule 1).
 *
 * The rules that turn these values into behaviour (overrides, clamping, the
 * per-peer mode) live in `local-sync/settings.ts`.
 */
import {
  INSTANCE_NAME_MAX_CHARS,
  SESSION_BUDGET_DEFAULT_BYTES,
  SESSION_BUDGET_MAX_BYTES,
  SESSION_BUDGET_MIN_BYTES,
} from '../local-sync/settings'
import type { SettingDef } from './registry'

export const LOCAL_SYNC_SETTING_DEFS: readonly SettingDef[] = [
  {
    id: 'discovery.enabled',
    section: 'sync',
    labelKey: 'settings.discovery.enabled.label',
    descriptionKey: 'settings.discovery.enabled.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
    keywords: {
      en: ['nearby', 'scan', 'discovery', 'local sync'],
      ar: ['قريب', 'بحث', 'اكتشاف', 'مزامنة محلية'],
    },
  },
  {
    id: 'discovery.advertise',
    section: 'sync',
    labelKey: 'settings.discovery.advertise.label',
    descriptionKey: 'settings.discovery.advertise.description',
    // Off by default: nothing is broadcast until the user turns this on and
    // sees the one-time explainer (LSYN-022 rules 1 and 4).
    type: 'boolean',
    default: false,
    scope: 'device',
    apply: 'live',
  },
  {
    id: 'discovery.instance-name',
    section: 'sync',
    labelKey: 'settings.discovery.instanceName.label',
    descriptionKey: 'settings.discovery.instanceName.description',
    descriptionParams: { max: INSTANCE_NAME_MAX_CHARS },
    // Empty means "use this platform's short device label" (LSYN-023 rule 1);
    // `checkInstanceName` resolves it and enforces the 30-character and
    // 63-octet budgets.
    type: 'string',
    default: '',
    scope: 'device',
    apply: 'live',
  },
  {
    id: 'discovery.background-scan',
    section: 'sync',
    labelKey: 'settings.discovery.backgroundScan.label',
    descriptionKey: 'settings.discovery.backgroundScan.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
  },
  {
    id: 'discovery.advertise-screen-off',
    section: 'sync',
    labelKey: 'settings.discovery.advertiseScreenOff.label',
    descriptionKey: 'settings.discovery.advertiseScreenOff.description',
    type: 'boolean',
    default: false,
    scope: 'device',
    apply: 'live',
  },
  {
    id: 'discovery.stealth',
    section: 'privacy',
    labelKey: 'settings.discovery.stealth.label',
    descriptionKey: 'settings.discovery.stealth.description',
    audienceNote: 'settings.discovery.stealth.audienceNote',
    // Forces advertising off at resolve time without overwriting the stored
    // advertising preference, so turning stealth off restores it (LSYN-025
    // rules 1 and 4).
    type: 'boolean',
    default: false,
    scope: 'device',
    apply: 'live',
    keywords: {
      en: ['stealth', 'hidden', 'shared network', 'hotel', 'airport'],
      ar: ['تخفي', 'شبكة مشتركة', 'فندق', 'مطار'],
    },
  },
  {
    id: 'sync.session-budget-bytes',
    section: 'sync',
    labelKey: 'settings.sync.sessionBudget.label',
    descriptionKey: 'settings.sync.sessionBudget.description',
    type: 'number',
    default: SESSION_BUDGET_DEFAULT_BYTES,
    min: SESSION_BUDGET_MIN_BYTES,
    max: SESSION_BUDGET_MAX_BYTES,
    scope: 'device',
    apply: 'live',
  },
  {
    id: 'sync.attachments-on-demand',
    section: 'sync',
    labelKey: 'settings.sync.attachmentsOnDemand.label',
    descriptionKey: 'settings.sync.attachmentsOnDemand.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
  },
]
