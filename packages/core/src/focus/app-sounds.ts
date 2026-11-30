/**
 * Learning HUB: the app's own sounds and silent mode (spec 08 file 47,
 * AMB-4500 to AMB-4504).
 *
 * The app makes exactly three sounds of its own: a session start cue, a
 * session end cue and a milestone cue the user can turn on. Nothing else
 * makes noise: no click sounds, no notification chimes, no jingles. Every
 * rule that decides whether one of them plays is a pure function here, so
 * the web code only asks and obeys, and one test can prove the rules.
 *
 * A cue is a short sound, not an alarm. The session end is always shown on
 * screen too, and no copy promises that a cue will be heard (AMB-4504).
 */
// ---------------------------------------------------------------------------
// AMB-4500: the inventory
// ---------------------------------------------------------------------------

export const APP_CUES = ['start', 'end', 'milestone'] as const
export type AppCueId = (typeof APP_CUES)[number]

/**
 * One synthesized cue: a short run of sine notes. There are no audio files,
 * so "three sound assets and no others" is this table having three rows.
 */
export interface AppCueDef {
  /** Note frequencies in hertz, played one after another. */
  notes: readonly number[]
  /** Length of each note in milliseconds. */
  noteMs: number
}

export const APP_CUE_DEFS: Record<AppCueId, AppCueDef> = {
  // Rising pair: something begins.
  start: { notes: [523.25, 659.25], noteMs: 160 },
  // Falling pair: something is done.
  end: { notes: [659.25, 523.25], noteMs: 200 },
  // One soft note.
  milestone: { notes: [587.33], noteMs: 140 },
}

/**
 * The highest sample value any cue may reach. Half of full scale, well under
 * the app's 0.9 limiter peak, so a cue can never be the loudest thing out.
 */
export const CUE_MAX_PEAK = 0.5

/**
 * Peak amplitude for the single cue volume (0 to 1). One level for all three
 * cues, separate from the soundscape, and never above {@link CUE_MAX_PEAK},
 * which sits under the app ceiling (AMB-4500 rule 4).
 */
export function cuePeak(volume: number): number {
  const v = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0
  return Math.min(v * CUE_MAX_PEAK, CUE_MAX_PEAK)
}

/** Per cue switches, the one volume and the milestone spacing. */
export interface CueSettings {
  start: boolean
  end: boolean
  milestone: boolean
  /** Spacing of milestone cues in focused minutes. */
  milestoneEveryMin: number
  /** The one cue volume, 0 to 1. */
  volume: number
}

/**
 * Defaults: start and end on, milestone off ("if the user turned milestones
 * on"). Whether sound really comes out is the silent mode guard's call.
 */
export const DEFAULT_CUE_SETTINGS: CueSettings = {
  start: true,
  end: true,
  milestone: false,
  milestoneEveryMin: 15,
  volume: 0.4,
}

// ---------------------------------------------------------------------------
// AMB-4501 to AMB-4503: when a cue may play
// ---------------------------------------------------------------------------

/**
 * What the device says about itself. `silent` is null when the platform does
 * not report silent mode, and then sound is assumed allowed, with no message
 * (AMB-4501 rule 5).
 */
export interface DeviceSound {
  silent: boolean | null
  /** True when the output is headphones, which silent mode does not mute. */
  headphones: boolean
}

/** The allowance lasts for one session and is never saved (rule 3 and 4). */
export interface SessionSoundAllowance {
  granted: boolean
}

export const NO_ALLOWANCE: SessionSoundAllowance = { granted: false }

export function grantAllowance(): SessionSoundAllowance {
  return { granted: true }
}

/** The session ended: the allowance goes with it. */
export function endAllowance(): SessionSoundAllowance {
  return NO_ALLOWANCE
}

/**
 * True when nothing may come out of the speaker: the device reports silent,
 * the output is not headphones and the user has not allowed sound for this
 * session. Soundscape and cues both obey this (AMB-4501 rule 1 and 7).
 */
export function speakerSilenced(device: DeviceSound, allowance: SessionSoundAllowance): boolean {
  return device.silent === true && !device.headphones && !allowance.granted
}

export type CueDecisionReason =
  'play' | 'cue-off' | 'not-session-screen' | 'background' | 'silent' | 'speech' | 'session-ended'

export interface CueContext {
  cue: AppCueId
  settings: CueSettings
  device: DeviceSound
  allowance: SessionSoundAllowance
  /** The focus session screen is the one on show. */
  onSessionScreen: boolean
  /** The app is in the background (page hidden). */
  inBackground: boolean
  /** The app is speaking right now. */
  speaking: boolean
  /** The session has already ended (an end cue is allowed to be the last). */
  sessionEnded: boolean
}

/**
 * Decides whether a cue plays. The order is the order of the spec rules, and
 * the first reason that applies wins. A silent device never stops the
 * session or its timer: it only stops sound.
 */
export function decideCue(ctx: CueContext): { play: boolean; reason: CueDecisionReason } {
  if (!ctx.settings[ctx.cue]) return { play: false, reason: 'cue-off' }
  if (!ctx.onSessionScreen) return { play: false, reason: 'not-session-screen' }
  if (ctx.inBackground) return { play: false, reason: 'background' }
  if (ctx.speaking) return { play: false, reason: 'speech' }
  if (speakerSilenced(ctx.device, ctx.allowance)) return { play: false, reason: 'silent' }
  if (ctx.sessionEnded && ctx.cue !== 'end') return { play: false, reason: 'session-ended' }
  return { play: true, reason: 'play' }
}

/** The soundscape keeps playing in the background (AMB-4502 rule 1). */
export function soundscapeContinuesInBackground(): true {
  return true
}

/** Fade out when a session ends, after which nothing plays (rule 6). */
export const END_FADE_MS = 300

/** True while a session's sound may still be audible after its end. */
export function soundAllowedAfterEnd(msSinceEnd: number): boolean {
  return msSinceEnd <= END_FADE_MS
}

/**
 * Milestone cue due: true when the focused time crossed a multiple of the
 * spacing between two ticks. The first cue comes at one spacing, never at 0.
 */
export function milestoneDue(
  prevFocusedSeconds: number,
  nowFocusedSeconds: number,
  everyMin: number,
): boolean {
  if (!(everyMin > 0) || nowFocusedSeconds <= prevFocusedSeconds) return false
  const step = everyMin * 60
  return Math.floor(nowFocusedSeconds / step) > Math.floor(prevFocusedSeconds / step)
}

// ---------------------------------------------------------------------------
// AMB-4503: speech and the soundscape
// ---------------------------------------------------------------------------

/** The soundscape drops by this many decibels while the app speaks. */
export const SPEECH_DUCK_DB = -12
/** The soundscape returns over this long afterwards. */
export const SPEECH_RESTORE_MS = 500

/** Linear gain factor for a decibel change. */
export function dbToFactor(db: number): number {
  return Math.pow(10, db / 20)
}

export interface SpeechDuckPlan {
  /** Soundscape gain while speaking. */
  duckedGain: number
  /** Gain it returns to. */
  restoreGain: number
  restoreMs: number
}

export function planSpeechDuck(soundscapeGain: number): SpeechDuckPlan {
  const g = Math.max(0, soundscapeGain)
  return {
    duckedGain: g * dbToFactor(SPEECH_DUCK_DB),
    restoreGain: g,
    restoreMs: SPEECH_RESTORE_MS,
  }
}

/**
 * Speech plays only when the user asks and the app is in front. It never
 * starts by itself in a session and never plays in the background.
 */
export function speechAllowed(input: { userRequested: boolean; inBackground: boolean }): boolean {
  return input.userRequested && !input.inBackground
}

// ---------------------------------------------------------------------------
// AMB-4500.6, AMB-4504: visual counterpart and wording
// ---------------------------------------------------------------------------

/** Every cue has a line shown on screen too (AMB-4500 rule 6). */
export const CUE_VISUAL_KEYS: Record<AppCueId, string> = {
  start: 'focus.cue.visual.start',
  end: 'focus.cue.visual.end',
  milestone: 'focus.cue.visual.milestone',
}

/** Catalog keys for the cue copy, checked by the wording test. */
export const CUE_COPY_KEYS = [
  'focus.cue.section',
  'focus.cue.start',
  'focus.cue.end',
  'focus.cue.milestone',
  'focus.cue.visual.start',
  'focus.cue.visual.end',
  'focus.cue.visual.milestone',
  'focus.cue.note',
  'focus.cue.allowSound',
  'focus.cue.silentNote',
  'focus.cue.platformPause',
] as const

/** Words the cue copy must not use (AMB-4504 rules 1, 3, 4 and 5). */
export const CUE_COPY_BANNED =
  /alarm|reminder|notification|notify|alert|wake you|get your attention|you will hear|guarantee|ensure|louder|persistent|never miss/i
