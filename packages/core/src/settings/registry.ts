/**
 * Learning HUB — Typed settings registry (SET-003, SET-004).
 *
 * Every setting is declared once here: id, section, type, default, scope,
 * sync flag, validation and how a change applies. UI, storage and sync all
 * read the same declaration, so a new setting appears everywhere without
 * page edits (SET-001 rule 2).
 *
 * Build-time guarantees (SET-003 acceptance):
 * - a setting without a scope or a default fails (defineRegistry throws,
 *   which the registry test exercises, so CI fails before merge);
 * - validation runs on load: a stored value outside the allowed set falls
 *   back to the default and logs once, never crashes;
 * - sync reads the registry: device-scope settings are excluded from sync
 *   payloads by construction (SET-004 rule 1), via {@link syncableSettingIds}.
 *
 * Labels are catalog keys, not literals (I18N-001).
 */

/**
 * Registry API (stable; SET-3 and SET-4 build on it).
 *
 * - `SETTINGS_REGISTRY`: Map id -> {@link SettingDef}. The only declaration of a setting. Rows,
 *   search, reset, the accessibility home, quick access, profiles, restore, revert and sync all
 *   read it; none keeps a second list of ids that is not checked against it.
 * - `SettingDef` extras: `keywords` (search words), `dependsOn` (a boolean parent row, BIN-005)
 *   and `risky` (a change counts down and reverts, BIN-003). `annotations.ts` fills the last
 *   three in so a definition file need not be edited.
 * - `defineRegistry(defs)`: validates and returns a registry; throws on a structural problem.
 * - `loadSetting(def, stored)`: validated read, falls back to the default, never throws.
 * - `resetValue(def)`, `settingsInSection`, `syncableSettingIds`, `settingDescription`.
 * - Rules that read it: `../discover/*` (explain, follow, home, profiles, quick, summary, checks)
 *   and `../state/*` (apply, announce, depend, restore, revert, sync, wording).
 * - Checks: `discover/checks.ts` runs over this registry in `tests/settings-registry-checks.test.ts`.
 */

/** Setting sections with stable route ids (SET-001). */
import { PRACTICE_CITIES, PRACTICE_METHODS } from '../practices/prayer'
import { SIMPLE_MODE_SETTING } from '../cognitive/simple-setting'
import { COGNITIVE_PREFERENCE_DEFS } from '../cognitive/preferences-S6-U'
import { WATCH_SETTING_DEFS } from './watch-defaults'
import { TIP_PREF_DEFS } from '../tips/prefs'
import { LOCALE_CODES } from '../i18n/locales'
import { annotate } from './annotations'
import { L3_SETTING_DEFS } from './l3-definitions'
import { LOCAL_SYNC_SETTING_DEFS } from './local-sync-defaults'
import { STUDY_DEFAULT_DEFS } from './study-defaults'
import { DASHBOARD_SETTING_DEFS } from './dashboard-defaults'
import { MAX_VERSIONS_PER_ITEM, MIN_VERSIONS_PER_ITEM } from '../private-vault/version-limits'

export const SETTINGS_SECTIONS = [
  'account',
  'appearance',
  'language',
  'study',
  'notifications',
  'sync',
  'integrations',
  'ai',
  'privacy',
  'advanced',
] as const
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]

/** Where a setting lives. Device settings never sync (SET-004). */
export type SettingScope = 'device' | 'account' | 'workspace'

export type SettingValue = boolean | number | string | string[]

export interface SettingDef {
  /** Stable id, kebab-case, unique. Stored as the user_settings key. */
  id: string
  section: SettingsSection
  /** Declared advanced: simple mode hides the row (SET-3). Search still finds it. */
  advanced?: boolean
  /** Catalog key for the row label. */
  labelKey: string
  /** Catalog key for the description. */
  descriptionKey: string
  /** Values the description names (a limit, a count), so the number is not written into the sentence. */
  descriptionParams?: Record<string, string | number>
  /**
   * Values an option's label names, keyed by option value: `{ '12h': { hours: 12 } }`. A label
   * that names a number gets it from here, so no catalog value carries a digit of its own and the
   * number goes through the reader's own formatter.
   */
  optionParams?: Record<string, Record<string, string | number>>
  type: 'boolean' | 'number' | 'string' | 'enum' | 'string-list'
  /** Every setting must declare a default (build fails otherwise). */
  default: SettingValue
  scope: SettingScope
  /** Whether a change applies live or needs a reload (SET-006). */
  apply: 'live' | 'reload'
  /** True when a change needs a reload before it takes effect (SET-006). Requires apply 'reload'. */
  requiresReload?: boolean
  /** Catalog key for a note on who or what a change affects (SET-007). */
  audienceNote?: string
  /** Allowed values for type 'enum'. */
  options?: readonly string[]
  /**
   * Catalog key per enum option, so the row shows the words for a value instead of the raw
   * stored value. An option with no key is shown as its raw value (never a missing string).
   */
  optionLabelKeys?: Readonly<Record<string, string>>
  /**
   * Catalog key per option that cannot act on every platform this app runs on, with the reason
   * shown beside it. Such an option renders disabled and says why; it is never hidden (#5906).
   * The reason is per option, not per platform, because a platform claim nothing can check is a
   * claim the app makes about itself that no test backs.
   */
  optionReasons?: Readonly<Record<string, string>>
  /** Min/max for type 'number'. */
  min?: number
  max?: number
  /**
   * Clamps what a number field accepts, without deciding whether a value is valid. `min`/`max` are
   * validity: a stored value outside them falls back to the default. This narrows only what the
   * field writes, for a row whose range belongs to the surface that reads it - the vault history
   * count is the case, where the panel clamps and explains, so a device carrying an older, wider
   * number must still read it back and be told the range rather than have it silently replaced.
   */
  inputRange?: { min: number; max: number }
  /**
   * The value lives in a server column and its control is written by hand on the
   * page, not generated from this entry. Declared so the settings search can
   * find the row; the wiring ratchet skips it, because there is no registry
   * renderer or writer to look for.
   */
  serverBacked?: boolean
  /** Extra search keywords per locale (SET-002). */
  keywords?: Partial<Record<string, string[]>>
  /** Id of the boolean row that gates this one (BIN-005). Filled from `annotations.ts`. */
  dependsOn?: string
  /** A change can hide something or lock the reader out, so it counts down and reverts (BIN-003). */
  risky?: boolean
}

/** Result of loading a stored value through the registry. */
export interface LoadedSetting {
  value: SettingValue
  /** True when the stored value was invalid and the default was used. */
  fellBack: boolean
}

/**
 * Validates and returns the registry. Throws on any structural problem —
 * missing scope, missing default, unknown section, duplicate id — so the
 * failure happens at test/build time, not in a user's session.
 */
export function defineRegistry(defs: readonly SettingDef[]): Map<string, SettingDef> {
  const map = new Map<string, SettingDef>()
  for (const def of defs) {
    if (!def.scope) throw new Error(`setting ${def.id} is missing a scope`)
    if (def.default === undefined) throw new Error(`setting ${def.id} is missing a default`)
    if (!SETTINGS_SECTIONS.includes(def.section)) {
      throw new Error(`setting ${def.id} has unknown section ${def.section}`)
    }
    if (map.has(def.id)) throw new Error(`duplicate setting id: ${def.id}`)
    if (def.requiresReload && def.apply !== 'reload') {
      throw new Error(`setting ${def.id} requires a reload but does not apply on reload`)
    }
    if (def.type === 'enum' && (!def.options || def.options.length === 0)) {
      throw new Error(`enum setting ${def.id} declares no options`)
    }
    // The default itself must pass validation, otherwise every fresh
    // install would start "corrupt".
    if (!isValidValue(def, def.default)) {
      throw new Error(`setting ${def.id} has an invalid default`)
    }
    map.set(def.id, def)
  }
  return map
}

/** Type/range check used for defaults and stored values. */
function isValidValue(def: SettingDef, value: unknown): value is SettingValue {
  switch (def.type) {
    case 'boolean':
      return typeof value === 'boolean'
    case 'number':
      return (
        typeof value === 'number' &&
        Number.isFinite(value) &&
        (def.min === undefined || value >= def.min) &&
        (def.max === undefined || value <= def.max)
      )
    case 'string':
      return typeof value === 'string'
    case 'enum':
      return typeof value === 'string' && (def.options ?? []).includes(value)
    case 'string-list':
      return Array.isArray(value) && value.every((v) => typeof v === 'string')
  }
}

/** The values an option's label names, for the renderer that draws that option. */
export function settingOptionParams(
  def: Pick<SettingDef, 'optionParams'>,
  option: string,
): Record<string, string | number> | undefined {
  return def.optionParams?.[option]
}

/** The description a row shows: the catalog text with this setting's `descriptionParams` filled in. */
export function settingDescription(
  def: SettingDef,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  return t(def.descriptionKey, def.descriptionParams)
}

/**
 * Loads a stored value with fallback (SET-003 rule 3): an out-of-set or
 * mistyped stored value returns the default and flags `fellBack` so the
 * caller logs once. Never throws.
 */
export function loadSetting(def: SettingDef, stored: unknown): LoadedSetting {
  if (isValidValue(def, stored)) return { value: stored, fellBack: false }
  return { value: def.default, fellBack: true }
}

/**
 * Ids that are allowed into sync payloads (SET-004 rule 1). Device-scope
 * settings are excluded here, by construction, so a new device setting
 * cannot leak by forgetfulness.
 */
export function syncableSettingIds(registry: Map<string, SettingDef>): string[] {
  return [...registry.values()].filter((d) => d.scope !== 'device').map((d) => d.id)
}

/** Resets a setting: the reset value is always the registry default (SET-005). */
export function resetValue(def: SettingDef): SettingValue {
  return def.default
}

/** Settings of one section, for the routed settings pages. */
export function settingsInSection(
  registry: Map<string, SettingDef>,
  section: SettingsSection,
): SettingDef[] {
  return [...registry.values()].filter((d) => d.section === section)
}

/**
 * The registry itself. This first slice declares the ambient/audio and
 * language settings this bundle adds; existing ad-hoc settings migrate onto
 * the registry in the settings-routing slice.
 */
export const SETTINGS_REGISTRY = defineRegistry(
  annotate([
    // Reading typography (spec 13, settings > study). The reader's own controls: each one is a
    // custom property on <html> that `globals.css` paints the reading text with, resolved in
    // `settings/typography.ts` and applied by `AppearanceApplier`.
    {
      id: 'study.reading-leading',
      section: 'study',
      labelKey: 'settings.study.readingLeading.label',
      descriptionKey: 'settings.study.readingLeading.description',
      type: 'enum',
      options: ['default', 'tight', 'normal', 'loose'],
      default: 'default',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'study.reading-measure',
      section: 'study',
      labelKey: 'settings.study.readingMeasure.label',
      descriptionKey: 'settings.study.readingMeasure.description',
      type: 'enum',
      // One direction: 58ch, 68ch, 80ch, then the unbounded choice last. `full` was first, which read
      // as a scale that starts at its largest step, drops, and climbs again.
      // The default is the bounded measure, not `full`: this setting exists to shorten a line, and a
      // reading surface that opens on the longest line it can draw opens on the setting a reader is
      // most likely to change. 68ch is the range the type is cut for, and `full` stays one press away.
      options: ['narrow', 'normal', 'wide', 'full'],
      default: 'normal',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'study.reading-align',
      section: 'study',
      labelKey: 'settings.study.readingAlign.label',
      descriptionKey: 'settings.study.readingAlign.description',
      type: 'enum',
      options: ['start', 'justify'],
      default: 'start',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'study.letter-spacing-setting',
      section: 'study',
      labelKey: 'settings.study.letterSpacing.label',
      descriptionKey: 'settings.study.letterSpacing.description',
      type: 'enum',
      options: ['normal', 'wide', 'wider'],
      default: 'normal',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'study.paragraph-spacing-setting',
      section: 'study',
      labelKey: 'settings.study.paragraphSpacing.label',
      descriptionKey: 'settings.study.paragraphSpacing.description',
      type: 'enum',
      options: ['default', 'tight', 'normal', 'loose'],
      default: 'default',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'study.hyphenation-preference',
      section: 'study',
      labelKey: 'settings.study.hyphenation.label',
      descriptionKey: 'settings.study.hyphenation.description',
      type: 'enum',
      options: ['manual', 'auto'],
      default: 'manual',
      scope: 'device',
      apply: 'live',
    },
    // Wave 2 (settings > appearance). Each one is read by a surface that already exists:
    // the keypad type by the number rows, the wake lock by the reading surface, the image dimming
    // by the reading text's images.
    {
      id: 'appearance.numeric-keypad-type',
      section: 'appearance',
      labelKey: 'settings.appearance.numericKeypad.label',
      descriptionKey: 'settings.appearance.numericKeypad.description',
      type: 'enum',
      options: ['numeric', 'decimal'],
      default: 'numeric',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'appearance.keep-screen-on-while-reading',
      section: 'appearance',
      labelKey: 'settings.appearance.keepScreenOn.label',
      descriptionKey: 'settings.appearance.keepScreenOn.description',
      type: 'boolean',
      default: false,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'appearance.dark-image-dimming',
      section: 'appearance',
      labelKey: 'settings.appearance.imageDimming.label',
      descriptionKey: 'settings.appearance.imageDimming.description',
      type: 'enum',
      options: ['off', 'soft', 'strong'],
      default: 'off',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'appearance.minimum-text-size-floor',
      section: 'appearance',
      labelKey: 'settings.appearance.minTextFloor.label',
      descriptionKey: 'settings.appearance.minTextFloor.description',
      descriptionParams: { max: 24 },
      type: 'number',
      default: 0,
      min: 0,
      max: 24,
      scope: 'device',
      apply: 'live',
    },
    {
      // How many revisions this device keeps beside one vault item (ENC-1079 rule 7). The vault
      // history panel owns the range, not this row: it clamps the stored count to the range the
      // vault rules allow and says which range that is, so a count outside it is a sentence a
      // person can read rather than a silent fallback to the default. Declaring min/max here
      // would make `isValidValue` reject the stored number and hand back the default, and the
      // panel would never see the count the person asked for.
      id: 'vault.history.limit',
      section: 'privacy',
      labelKey: 'settings.vault.historyLimit.label',
      descriptionKey: 'settings.vault.historyLimit.description',
      descriptionParams: { min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM },
      type: 'number',
      default: MAX_VERSIONS_PER_ITEM,
      // The field accepts the range the rules allow; the panel owns explaining a number that is
      // already stored outside it. Declaring min/max instead would reject that stored number and
      // hand back the default, and the person would never be told what happened.
      inputRange: { min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM },
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'ambient.online-scenes',
      section: 'privacy',
      labelKey: 'settings.ambient.onlineScenes.label',
      descriptionKey: 'settings.ambient.onlineScenes.description',
      type: 'boolean',
      default: false,
      scope: 'account',
      apply: 'live',
      keywords: { en: ['video background', 'youtube'], ar: ['فيديو', 'خلفية'] },
    },
    {
      id: 'ambient.background-audio',
      section: 'study',
      labelKey: 'settings.ambient.backgroundAudio.label',
      descriptionKey: 'settings.ambient.backgroundAudio.description',
      type: 'boolean',
      default: false,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'ambient.ducking',
      section: 'study',
      labelKey: 'settings.ambient.ducking.label',
      descriptionKey: 'settings.ambient.ducking.description',
      type: 'boolean',
      default: true,
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'ambient.volume-cap',
      section: 'study',
      labelKey: 'settings.ambient.masterCap.label',
      descriptionKey: 'settings.ambient.masterCap.description',
      type: 'number',
      default: 0.7,
      min: 0.1,
      max: 0.8,
      scope: 'account',
      apply: 'live',
    },
    // The few notices the app sends and quiet hours (spec 08 file 34, AMB-3201,
    // AMB-3205). Security notices have no switch and ignore quiet hours.
    {
      id: 'notice.break-reminder',
      section: 'notifications',
      labelKey: 'settings.notice.breakReminder.label',
      descriptionKey: 'settings.notice.breakReminder.description',
      type: 'boolean',
      default: true,
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'notice.session-end',
      section: 'notifications',
      labelKey: 'settings.notice.sessionEnd.label',
      descriptionKey: 'settings.notice.sessionEnd.description',
      type: 'boolean',
      default: true,
      scope: 'account',
      apply: 'live',
    },
    // `notice.sync-failure` was declared here, rendered nowhere and read by nothing;
    // it comes back with the code that sends a sync-failure notice. Same for
    // `focus.shared.lock-screen-title`: the shared-display rules take a lock-screen
    // opt-in argument and no caller ever passes this value.
    {
      id: 'notice.quiet-enabled',
      section: 'notifications',
      labelKey: 'settings.notice.quietEnabled.label',
      descriptionKey: 'settings.notice.quietEnabled.description',
      type: 'boolean',
      default: false,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'notice.quiet-start',
      section: 'notifications',
      labelKey: 'settings.notice.quietStart.label',
      descriptionKey: 'settings.notice.quietStart.description',
      type: 'number',
      default: 1320,
      min: 0,
      max: 1439,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'notice.quiet-end',
      section: 'notifications',
      labelKey: 'settings.notice.quietEnd.label',
      descriptionKey: 'settings.notice.quietEnd.description',
      type: 'number',
      default: 420,
      min: 0,
      max: 1439,
      scope: 'device',
      apply: 'live',
    },
    // The app's own sounds (spec 08 file 47, AMB-4500). Three cues, one volume.
    {
      id: 'focus.cue.start',
      section: 'study',
      labelKey: 'settings.focus.cue.start.label',
      descriptionKey: 'settings.focus.cue.start.description',
      type: 'boolean',
      default: true,
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'focus.cue.end',
      section: 'study',
      labelKey: 'settings.focus.cue.end.label',
      descriptionKey: 'settings.focus.cue.end.description',
      type: 'boolean',
      default: true,
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'focus.cue.milestone',
      section: 'study',
      labelKey: 'settings.focus.cue.milestone.label',
      descriptionKey: 'settings.focus.cue.milestone.description',
      type: 'boolean',
      default: false,
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'focus.cue.milestone-minutes',
      section: 'study',
      labelKey: 'settings.focus.cue.milestoneMinutes.label',
      descriptionKey: 'settings.focus.cue.milestoneMinutes.description',
      type: 'number',
      default: 15,
      min: 5,
      max: 120,
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'focus.cue.volume',
      section: 'study',
      labelKey: 'settings.focus.cue.volume.label',
      descriptionKey: 'settings.focus.cue.volume.description',
      type: 'number',
      default: 0.4,
      min: 0,
      max: 1,
      // Output hardware differs per device, so this level stays on the device.
      scope: 'device',
      apply: 'live',
    },
    // Shared screens (spec 08 file 22, AMB-2200 to AMB-2204). Device scope: the
    // screen in front of you is a property of the device, so it never syncs.
    {
      id: 'focus.shared.enabled',
      section: 'study',
      labelKey: 'settings.focus.shared.enabled.label',
      descriptionKey: 'settings.focus.shared.enabled.description',
      audienceNote: 'settings.focus.shared.enabled.audienceNote',
      type: 'boolean',
      default: false,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'focus.shared.hide-title',
      section: 'study',
      labelKey: 'settings.focus.shared.hideTitle.label',
      descriptionKey: 'settings.focus.shared.hideTitle.description',
      audienceNote: 'settings.focus.shared.hide-title.audienceNote',
      type: 'boolean',
      default: false,
      scope: 'device',
      apply: 'live',
    },
    // The focus scene (spec 08 file 30, AMB-3000 to AMB-3006). Device scope: the
    // clock and the dimming belong to the screen in front of the person, and the
    // four window hours are a display setting, never a claim about when to work.
    {
      id: 'focus.scene.clock',
      section: 'study',
      labelKey: 'settings.focus.scene.clock.label',
      descriptionKey: 'settings.focus.scene.clock.description',
      type: 'enum',
      options: ['off', 'analogue', 'digital-24', 'digital-12'],
      default: 'off',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'focus.scene.dim',
      section: 'study',
      labelKey: 'settings.focus.scene.dim.label',
      descriptionKey: 'settings.focus.scene.dim.description',
      type: 'enum',
      options: ['off', 'gentle', 'moderate'],
      default: 'off',
      scope: 'device',
      apply: 'live',
    },
    // The immersive scene behind the Focus Time page (AMB-046). Device scope: whether the screen
    // in front of the person plays a scene is a property of that device, so it never syncs.
    {
      id: 'focus.scene.immersive',
      section: 'study',
      labelKey: 'settings.focus.scene.immersive.label',
      descriptionKey: 'settings.focus.scene.immersive.description',
      type: 'boolean',
      default: true,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'focus.scene.name',
      section: 'study',
      labelKey: 'settings.focus.scene.name.label',
      descriptionKey: 'settings.focus.scene.name.description',
      type: 'string',
      default: '',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'focus.scene.window-morning',
      section: 'study',
      labelKey: 'settings.focus.scene.window-morning.label',
      descriptionKey: 'settings.focus.scene.window-morning.description',
      type: 'number',
      default: 5,
      min: 0,
      max: 23,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'focus.scene.window-afternoon',
      section: 'study',
      labelKey: 'settings.focus.scene.window-afternoon.label',
      descriptionKey: 'settings.focus.scene.window-afternoon.description',
      type: 'number',
      default: 12,
      min: 0,
      max: 23,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'focus.scene.window-evening',
      section: 'study',
      labelKey: 'settings.focus.scene.window-evening.label',
      descriptionKey: 'settings.focus.scene.window-evening.description',
      type: 'number',
      default: 17,
      min: 0,
      max: 23,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'focus.scene.window-night',
      section: 'study',
      labelKey: 'settings.focus.scene.window-night.label',
      descriptionKey: 'settings.focus.scene.window-night.description',
      type: 'number',
      default: 21,
      min: 0,
      max: 23,
      scope: 'device',
      apply: 'live',
    },
    // Practice aware profile (spec 08 file 04, AMB-306). Everything is off or
    // empty until the user turns it on; nothing is inferred from location.
    {
      id: 'practice.enabled',
      section: 'study',
      labelKey: 'settings.practice.enabled.label',
      descriptionKey: 'settings.practice.enabled.description',
      type: 'boolean',
      default: false,
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'practice.method',
      section: 'study',
      labelKey: 'settings.practice.method.label',
      descriptionKey: 'settings.practice.method.description',
      type: 'enum',
      options: PRACTICE_METHODS,
      default: 'mwl',
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'practice.city',
      section: 'study',
      labelKey: 'settings.practice.city.label',
      descriptionKey: 'settings.practice.city.description',
      type: 'enum',
      options: ['none', ...PRACTICE_CITIES.map((c) => c.id)],
      default: 'none',
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'practice.ramadan-from',
      section: 'study',
      labelKey: 'settings.practice.ramadanFrom.label',
      descriptionKey: 'settings.practice.ramadanFrom.description',
      type: 'string',
      default: '',
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'practice.ramadan-to',
      section: 'study',
      labelKey: 'settings.practice.ramadanTo.label',
      descriptionKey: 'settings.practice.ramadanTo.description',
      type: 'string',
      default: '',
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'privacy.network.blocked',
      section: 'account',
      labelKey: 'settings.privacy.networkBlocked.label',
      descriptionKey: 'settings.privacy.networkBlocked.description',
      // Blocking a category changes what other people and services can send to
      // this learner, so the row says who it affects (SET-007).
      audienceNote: 'settings.privacy.networkBlocked.audienceNote',
      type: 'string',
      default: '',
      scope: 'account',
      apply: 'live',
    },
    {
      // The app lock's delay (LKS-001, TMP-004). One device's choice: the same account on a shared
      // tablet is not locked the way the person's own phone is (TMP-004 rule 5), so it never syncs.
      id: 'privacy.lock.delay',
      section: 'privacy',
      labelKey: 'settings.privacy.lockDelay.label',
      descriptionKey: 'settings.privacy.lockDelay.description',
      type: 'enum',
      options: ['off', 'immediately', '1m', '5m', '15m', 'never'],
      default: 'off',
      scope: 'device',
      apply: 'live',
    },
    {
      // What the app may send when it crashes (spec 27.47, ENC-464 rules 3 and 4). A per-device
      // choice, because a shared machine's crash belongs to the machine, and the default is review:
      // nothing leaves before a person has seen the report.
      id: 'privacy.crash-reports.mode',
      section: 'privacy',
      labelKey: 'settings.privacy.crashReportsMode.label',
      descriptionKey: 'settings.privacy.crashReportsMode.description',
      type: 'enum',
      options: ['review', 'automatic', 'off'],
      default: 'review',
      scope: 'device',
      apply: 'live',
    },
    {
      // What this device may send while the app is working (spec 27.17, ENC-164 rule 4). A per-device
      // choice like the crash mode: one person's laptop is not another's. `off` means no request
      // leaves the device at all, not a request without identifiers.
      id: 'privacy.analytics.mode',
      section: 'privacy',
      labelKey: 'settings.privacy.analyticsMode.label',
      descriptionKey: 'settings.privacy.analyticsMode.description',
      type: 'enum',
      options: ['on', 'off'],
      default: 'on',
      scope: 'device',
      apply: 'live',
    },
    {
      // The quieter default is the safe one (privacy/notify-shared rule 1): a notification says the
      // app has something rather than what it is, until the person asks for titles.
      id: 'privacy.notify.show-titles',
      section: 'account',
      labelKey: 'settings.privacy.notifyTitles.label',
      descriptionKey: 'settings.privacy.notifyTitles.description',
      type: 'boolean',
      default: false,
      scope: 'account',
      apply: 'live',
    },
    {
      // The profiles on THIS device, as JSON: [{ id, name }]. A profile is not a workspace member -
      // someone can be a member without being a profile on this laptop, and a profile can exist for
      // someone who is not a member at all - so this lives on the device and never syncs (SET-004).
      id: 'device.profiles',
      section: 'account',
      labelKey: 'settings.device.profiles.label',
      descriptionKey: 'settings.device.profiles.description',
      type: 'string',
      default: '[]',
      scope: 'device',
      apply: 'live',
    },
    {
      // The profile a session on this device runs under, empty before anyone has chosen.
      id: 'device.active-profile',
      section: 'account',
      labelKey: 'settings.device.activeProfile.label',
      descriptionKey: 'settings.device.activeProfile.description',
      type: 'string',
      default: '',
      scope: 'device',
      apply: 'live',
    },
    {
      // Quiet hours as "from-to" in the person's own time, empty when there are none.
      id: 'privacy.notify.quiet-hours',
      section: 'account',
      labelKey: 'settings.privacy.quietHours.label',
      descriptionKey: 'settings.privacy.quietHours.description',
      type: 'string',
      default: '',
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'voice.speech-consent',
      section: 'study',
      labelKey: 'capture.dictation.consentTitle',
      descriptionKey: 'capture.dictation.consentBody',
      type: 'enum',
      options: ['unasked', 'granted', 'declined'],
      default: 'unasked',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'language.locale',
      section: 'language',
      labelKey: 'settings.language.locale.label',
      descriptionKey: 'settings.language.locale.description',
      type: 'enum',
      options: [...LOCALE_CODES],
      default: 'en',
      scope: 'account',
      apply: 'live',
      keywords: { en: ['arabic', 'english', 'interface'], ar: ['عربي', 'انجليزي'] },
    },
    {
      id: 'language.calendar',
      section: 'language',
      labelKey: 'settings.language.calendar.label',
      descriptionKey: 'settings.language.calendar.description',
      type: 'enum',
      options: ['gregorian', 'hijri'],
      default: 'gregorian',
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'audio.playback-speed',
      section: 'study',
      labelKey: 'settings.audio.playbackSpeed.label',
      descriptionKey: 'settings.audio.playbackSpeed.description',
      type: 'number',
      default: 1,
      // 0.5, not 1: the commute studio has offered 0.85 since it shipped, and a slow speed is the
      // one this row exists for. The floor only rejected the studio's own choice, so the buttons
      // could not be wired to the setting while it said 1.
      min: 0.5,
      max: 2,
      scope: 'account',
      apply: 'live',
      keywords: { en: ['tts', 'card audio'], ar: ['سرعة', 'صوت'] },
    },
    {
      id: 'audio.autoplay-cards',
      section: 'study',
      labelKey: 'settings.audio.autoplayCards.label',
      descriptionKey: 'settings.audio.autoplayCards.description',
      type: 'enum',
      options: ['never', 'front', 'both'],
      default: 'never',
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'audio.recording-quality',
      section: 'study',
      labelKey: 'settings.audio.recordingQuality.label',
      descriptionKey: 'settings.audio.recordingQuality.description',
      type: 'enum',
      options: ['standard', 'high'],
      default: 'standard',
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'vlm.card-audio-volume',
      section: 'study',
      labelKey: 'settings.vlm.cardAudio.label',
      descriptionKey: 'settings.vlm.cardAudio.description',
      type: 'number',
      default: 1,
      min: 0,
      max: 1,
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'vlm.speech-volume',
      section: 'study',
      labelKey: 'settings.vlm.speech.label',
      descriptionKey: 'settings.vlm.speech.description',
      type: 'number',
      default: 1,
      min: 0,
      max: 1,
      scope: 'account',
      apply: 'live',
    },
    {
      id: 'vlm.ui-sounds-volume',
      section: 'study',
      labelKey: 'settings.vlm.uiSounds.label',
      descriptionKey: 'settings.vlm.uiSounds.description',
      type: 'number',
      default: 0.5,
      min: 0,
      max: 1,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'vlm.safety-ceiling',
      section: 'study',
      labelKey: 'settings.vlm.safetyCeiling.label',
      descriptionKey: 'settings.vlm.safetyCeiling.description',
      type: 'number',
      default: 1,
      min: 0.1,
      max: 1,
      scope: 'device',
      apply: 'live',
    },
    {
      id: 'language.direction-override',
      section: 'language',
      labelKey: 'settings.language.direction.label',
      descriptionKey: 'settings.language.direction.description',
      type: 'enum',
      options: ['auto', 'ltr', 'rtl'],
      default: 'auto',
      scope: 'device',
      apply: 'reload',
      requiresReload: true,
    },
    {
      id: 'language.numerals',
      section: 'language',
      labelKey: 'settings.language.numerals.label',
      descriptionKey: 'settings.language.numerals.description',
      audienceNote: 'settings.language.numerals.audienceNote',
      type: 'enum',
      options: ['auto', 'latn', 'arab'],
      default: 'auto',
      scope: 'account',
      apply: 'live',
      keywords: { en: ['digits', 'numbers', 'arabic-indic'], ar: ['ارقام', 'أرقام'] },
    },
    // Lane L3: calendar, region and appearance settings (see l3-definitions.ts).
    {
      id: 'platform.shortcuts.global-capture',
      section: 'advanced',
      labelKey: 'platform.shortcuts.global.label',
      descriptionKey: 'platform.shortcuts.global.description',
      type: 'boolean',
      default: false,
      scope: 'device',
      apply: 'live',
    },
    // CAP-17: scan defaults. Controls are written by hand on Settings → Capture (Scanning), so the
    // entries are declared for the store and the search, not for the generated renderer.
    {
      id: 'capture.scan.languages',
      section: 'study',
      labelKey: 'capture.scan.registry.languages.label',
      descriptionKey: 'capture.scan.registry.languages.description',
      type: 'string-list',
      default: [],
      scope: 'device',
      apply: 'live',
      serverBacked: true,
    },
    {
      id: 'capture.scan.handwriting',
      section: 'study',
      labelKey: 'capture.scan.registry.handwriting.label',
      descriptionKey: 'capture.scan.registry.handwriting.description',
      type: 'boolean',
      default: false,
      scope: 'device',
      apply: 'live',
      serverBacked: true,
    },
    {
      id: 'capture.scan.keep-image',
      section: 'study',
      labelKey: 'capture.scan.registry.keepImage.label',
      descriptionKey: 'capture.scan.registry.keepImage.description',
      type: 'boolean',
      default: true,
      scope: 'device',
      apply: 'live',
      serverBacked: true,
    },
    ...L3_SETTING_DEFS,
    ...STUDY_DEFAULT_DEFS,
    ...DASHBOARD_SETTING_DEFS,
    // Lane L26: discovery and local sync settings (see local-sync-defaults.ts).
    // Device scope throughout, so SET-004 keeps them out of sync payloads.
    // Lane L12: discovery and local sync (spec 26, LSYN-021 to LSYN-028). Declared in
    // local-sync-defaults.ts, and spread here so the ids the settings page reads are registered.
    ...LOCAL_SYNC_SETTING_DEFS,
    SIMPLE_MODE_SETTING,
    ...TIP_PREF_DEFS,
    ...COGNITIVE_PREFERENCE_DEFS,
    // Watched-folder file records (WFD-004). Device scope: what a folder on this device holds is
    // this device's, and a record list has no business in a sync payload.
    ...WATCH_SETTING_DEFS,
  ]),
)
