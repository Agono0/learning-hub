/**
 * Phase-end notice in a study room (spec 09 page 124, COL-1274).
 *
 * When the phase flips, the room shows a banner that names the new phase and its length, and may
 * play a short sound. The decision of what to show is pure so the defaults can be tested:
 * - sound is off by default for a young member, and on by default otherwise (rule 2);
 * - the sound setting, when the member changed it, wins over the default;
 * - reduced motion removes the banner's animation (rule 4);
 * - a hidden tab gets a system notice, when the member allowed one (rule 5).
 */

export type RoomPhase = 'work' | 'break'

export type SoundSetting = 'default' | 'on' | 'off'

export interface PhaseNoticeInput {
  /** The phase the room has just moved into. */
  phase: RoomPhase
  /** Length of that phase in whole minutes. */
  lengthMinutes: number
  youngMember: boolean
  soundSetting: SoundSetting
  reducedMotion: boolean
  tabHidden: boolean
  systemNoticeAllowed: boolean
}

export interface PhaseNoticePlan {
  showBanner: boolean
  bannerAnimated: boolean
  playSound: boolean
  systemNotice: boolean
}

/** Whether the sound plays by default for this member. Young members start with it off. */
export function soundDefault(youngMember: boolean): boolean {
  return !youngMember
}

/** What to show and play for one phase change. */
export function planPhaseNotice(input: PhaseNoticeInput): PhaseNoticePlan {
  const sound =
    input.soundSetting === 'default'
      ? soundDefault(input.youngMember)
      : input.soundSetting === 'on'
  return {
    showBanner: true,
    bannerAnimated: !input.reducedMotion,
    playSound: sound,
    systemNotice: input.tabHidden && input.systemNoticeAllowed,
  }
}

/** Banner copy, English and Arabic side by side. `{n}` is the length in minutes. */
export const PHASE_NOTICE_COPY = {
  en: {
    work: 'Work time starts. {n} minutes.',
    break: 'Break time starts. {n} minutes.',
  },
  ar: {
    work: 'بدأ وقت العمل. {n} دقيقة.',
    break: 'بدأ وقت الاستراحة. {n} دقيقة.',
  },
} as const

export type PhaseNoticeLocale = keyof typeof PHASE_NOTICE_COPY

/** The banner line for a phase in a locale. Numbers use the locale's digits. */
export function phaseNoticeText(
  phase: RoomPhase,
  lengthMinutes: number,
  locale: PhaseNoticeLocale,
): string {
  const n = new Intl.NumberFormat(locale === 'ar' ? 'ar' : 'en', { useGrouping: false }).format(
    lengthMinutes,
  )
  return PHASE_NOTICE_COPY[locale][phase].replace('{n}', n)
}
