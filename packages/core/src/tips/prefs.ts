/**
 * @file prefs.ts
 * @description The six onboarding-tip settings that existed only as spec text (SET-4): wording
 * style (13.1327), replay (13.1328), motion style (13.1331), audio (13.1332), reset wording
 * (13.1339) and the wording of the skip action on a tip card (13.1042). That is the Skip or Later
 * button on the card, not the keyboard skip-to-content link (`ui/SkipLink.tsx`), which has no setting.
 *
 * Every one is a device-scope registry row with a real reader: `ArenaCoachMarks` (the one tip card
 * the app has) reads the wording, replay, motion, audio and skip choices, and the Settings row for
 * the reset action reads the reset wording. The swipe-note entry (13.1383) is not here: its only
 * surface is the reader's swipe pages, which belong to the reading section, and its spec file now
 * says "not building" with that reason.
 *
 * Pure: the caller reads and writes storage, passes the values in, and gets keys and decisions back.
 * The strings are catalog keys in `catalogs/lanes/onboarding-tips-S6-G.ts` (both locales).
 */
import type { SettingDef } from '../settings/registry'

export const TIP_WORDING_SETTING_ID = 'tips.wording'
export const TIP_REPLAY_SETTING_ID = 'tips.replay'
export const TIP_MOTION_SETTING_ID = 'tips.motion'
export const TIP_AUDIO_SETTING_ID = 'tips.audio'
export const TIP_RESET_WORDING_SETTING_ID = 'tips.reset-wording'
export const SKIP_WORDING_SETTING_ID = 'tips.skip-wording'

export type TipWording = 'short' | 'detailed'
export type TipMotion = 'none' | 'fade'
export type SkipWording = 'skip' | 'later'

export const TIP_WORDINGS: readonly TipWording[] = ['short', 'detailed']
export const TIP_MOTIONS: readonly TipMotion[] = ['none', 'fade']
export const SKIP_WORDINGS: readonly SkipWording[] = ['skip', 'later']

/** Every value is a proposal in the spec ("values are proposals [unverified]"); the defaults are its defaults. */
export const TIP_PREF_DEFS: readonly SettingDef[] = [
  {
    id: TIP_WORDING_SETTING_ID,
    section: 'appearance',
    labelKey: 'tips.wording.label',
    descriptionKey: 'tips.wording.description',
    type: 'enum',
    options: TIP_WORDINGS,
    default: 'short',
    scope: 'device',
    apply: 'live',
    keywords: { en: ['tips', 'onboarding', 'wording', 'short'], ar: ['نصائح', 'صياغة', 'مختصر'] },
  },
  {
    id: TIP_REPLAY_SETTING_ID,
    section: 'appearance',
    labelKey: 'tips.replay.label',
    descriptionKey: 'tips.replay.description',
    type: 'boolean',
    default: true,
    scope: 'device',
    apply: 'live',
    keywords: { en: ['tips', 'replay', 'show again'], ar: ['نصائح', 'إعادة', 'عرض مجدداً'] },
  },
  {
    id: TIP_MOTION_SETTING_ID,
    section: 'appearance',
    labelKey: 'tips.motion.label',
    descriptionKey: 'tips.motion.description',
    type: 'enum',
    options: TIP_MOTIONS,
    default: 'none',
    scope: 'device',
    apply: 'live',
    keywords: { en: ['tips', 'motion', 'fade', 'animation'], ar: ['نصائح', 'حركة', 'تلاشي'] },
  },
  {
    id: TIP_AUDIO_SETTING_ID,
    section: 'appearance',
    labelKey: 'tips.audio.label',
    descriptionKey: 'tips.audio.description',
    type: 'boolean',
    default: false,
    scope: 'device',
    apply: 'live',
    keywords: {
      en: ['tips', 'audio', 'read aloud', 'voice'],
      ar: ['نصائح', 'صوت', 'قراءة بصوت عال'],
    },
  },
  {
    id: TIP_RESET_WORDING_SETTING_ID,
    section: 'appearance',
    labelKey: 'tips.resetWording.label',
    descriptionKey: 'tips.resetWording.description',
    type: 'enum',
    options: TIP_WORDINGS,
    default: 'short',
    scope: 'device',
    apply: 'live',
    keywords: { en: ['tips', 'reset', 'wording'], ar: ['نصائح', 'إعادة ضبط', 'صياغة'] },
  },
  {
    id: SKIP_WORDING_SETTING_ID,
    section: 'appearance',
    labelKey: 'tips.skipWording.label',
    descriptionKey: 'tips.skipWording.description',
    type: 'enum',
    options: SKIP_WORDINGS,
    default: 'skip',
    scope: 'device',
    apply: 'live',
    keywords: { en: ['skip', 'later', 'onboarding'], ar: ['تخطي', 'لاحقاً', 'البدء'] },
  },
]

/** The tip choices as one value, read once per render by the tip card. */
export interface TipPrefs {
  wording: TipWording
  replay: boolean
  motion: TipMotion
  audio: boolean
  resetWording: TipWording
  skipWording: SkipWording
}

export const DEFAULT_TIP_PREFS: TipPrefs = {
  wording: 'short',
  replay: true,
  motion: 'none',
  audio: false,
  resetWording: 'short',
  skipWording: 'skip',
}

/** Catalog key of a tip's body in the chosen wording (13.1327 rules 1, 3). */
export function tipBodyKey(tipId: string, wording: TipWording): string {
  return `tips.${tipId}.${wording}`
}

/** Catalog key of a tip's title; the title is the same in both wordings. */
export function tipTitleKey(tipId: string): string {
  return `tips.${tipId}.title`
}

/** The skip control's label key (13.1042): "Skip" or "Later". Never hidden, whichever word. */
export function skipLabelKey(wording: SkipWording): string {
  return wording === 'later' ? 'tips.skip.later' : 'tips.skip.skip'
}

/** The sentence under the reset action, in the chosen wording (13.1339). */
export function resetDescriptionKey(wording: TipWording): string {
  return `tips.reset.${wording}`
}

/**
 * Whether the reopen control shows (13.1328). When replay is off the card is shown the first time and
 * never offered again, which is what "off" means; the reset action is the way back.
 */
export function showReplayControl(prefs: Pick<TipPrefs, 'replay'>): boolean {
  return prefs.replay
}

/**
 * The motion a tip enters with (13.1331): reduced motion always wins over a chosen fade, whether the
 * reader asked for it in Settings or the system did (rule 2 of KLX-002).
 */
export function effectiveTipMotion(motion: TipMotion, reducedMotion: boolean): TipMotion {
  return reducedMotion ? 'none' : motion
}

/**
 * Whether a tip is read aloud (13.1332): opt in, and only when the device can speak. The voice is the
 * device voice, so nothing is downloaded and nothing leaves the device.
 */
export function shouldSpeakTip(audio: boolean, deviceCanSpeak: boolean): boolean {
  return audio && deviceCanSpeak
}

/** The text a tip speaks: its title and body, one pause between. */
export function spokenTip(title: string, body: string): string {
  return `${title}. ${body}`
}

/** Restoring the six options changes only these keys, to these values (13.1327 UXS-005). */
export function tipPrefDefaults(): Record<string, string | boolean> {
  return Object.fromEntries(TIP_PREF_DEFS.map((def) => [def.id, def.default as string | boolean]))
}
