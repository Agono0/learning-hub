/**
 * The app's own sounds and silent mode (spec 08 file 47, AMB-4500 to 4504).
 */
import { describe, expect, it } from 'vitest'
import {
  APP_CUES,
  APP_CUE_DEFS,
  CUE_COPY_BANNED,
  CUE_COPY_KEYS,
  CUE_MAX_PEAK,
  CUE_VISUAL_KEYS,
  DEFAULT_CUE_SETTINGS,
  END_FADE_MS,
  NO_ALLOWANCE,
  SPEECH_DUCK_DB,
  SPEECH_RESTORE_MS,
  cuePeak,
  dbToFactor,
  decideCue,
  endAllowance,
  grantAllowance,
  milestoneDue,
  planSpeechDuck,
  soundAllowedAfterEnd,
  speakerSilenced,
  speechAllowed,
  type CueContext,
  type DeviceSound,
} from '../src/focus/app-sounds'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

const speaker: DeviceSound = { silent: false, headphones: false }
const base: CueContext = {
  cue: 'start',
  settings: { ...DEFAULT_CUE_SETTINGS, milestone: true },
  device: speaker,
  allowance: NO_ALLOWANCE,
  onSessionScreen: true,
  inBackground: false,
  speaking: false,
  sessionEnded: false,
}

describe('inventory (AMB-4500)', () => {
  it('ships exactly three cues and no others', () => {
    expect([...APP_CUES]).toEqual(['start', 'end', 'milestone'])
    expect(Object.keys(APP_CUE_DEFS).sort()).toEqual([...APP_CUES].sort())
    expect(Object.keys(CUE_VISUAL_KEYS).sort()).toEqual([...APP_CUES].sort())
  })
  it('milestone is off by default, start and end are on', () => {
    expect(DEFAULT_CUE_SETTINGS).toMatchObject({ start: true, end: true, milestone: false })
  })
  it('one volume that never exceeds the peak cap', () => {
    expect(cuePeak(1)).toBe(CUE_MAX_PEAK)
    expect(cuePeak(5)).toBe(CUE_MAX_PEAK)
    expect(cuePeak(0.5)).toBeCloseTo(CUE_MAX_PEAK / 2, 9)
    expect(cuePeak(-1)).toBe(0)
    expect(cuePeak(Number.NaN)).toBe(0)
    expect(CUE_MAX_PEAK).toBeLessThan(0.9)
  })
  it('each cue switches off on its own and nothing plays outside the session screen', () => {
    for (const cue of APP_CUES) {
      const off = { ...base.settings, [cue]: false }
      expect(decideCue({ ...base, cue, settings: off })).toEqual({ play: false, reason: 'cue-off' })
      expect(decideCue({ ...base, cue }).play).toBe(true)
    }
    expect(decideCue({ ...base, onSessionScreen: false }).reason).toBe('not-session-screen')
  })
  it('registers the settings with defaults that match', () => {
    expect(SETTINGS_REGISTRY.get('focus.cue.start')!.default).toBe(true)
    expect(SETTINGS_REGISTRY.get('focus.cue.end')!.default).toBe(true)
    expect(SETTINGS_REGISTRY.get('focus.cue.milestone')!.default).toBe(false)
    expect(SETTINGS_REGISTRY.get('focus.cue.volume')!.scope).toBe('device')
  })
})

describe('silent mode (AMB-4501)', () => {
  const silent: DeviceSound = { silent: true, headphones: false }
  it('no speaker sound while the device reports silent and nothing is allowed', () => {
    expect(speakerSilenced(silent, NO_ALLOWANCE)).toBe(true)
    for (const cue of APP_CUES) {
      expect(decideCue({ ...base, cue, device: silent })).toEqual({ play: false, reason: 'silent' })
    }
  })
  it('headphones are not affected', () => {
    const phones: DeviceSound = { silent: true, headphones: true }
    expect(speakerSilenced(phones, NO_ALLOWANCE)).toBe(false)
    expect(decideCue({ ...base, device: phones }).play).toBe(true)
  })
  it('one action allows sound for the session and the allowance ends with it', () => {
    const allowed = grantAllowance()
    expect(speakerSilenced(silent, allowed)).toBe(false)
    expect(decideCue({ ...base, device: silent, allowance: allowed }).play).toBe(true)
    expect(speakerSilenced(silent, endAllowance())).toBe(true)
  })
  it('an unreported silent mode assumes sound is allowed', () => {
    expect(speakerSilenced({ silent: null, headphones: false }, NO_ALLOWANCE)).toBe(false)
  })
})

describe('background and end (AMB-4502)', () => {
  it('no cue plays in the background', () => {
    for (const cue of APP_CUES) {
      expect(decideCue({ ...base, cue, inBackground: true }).reason).toBe('background')
    }
  })
  it('after the end only the end cue may play, and sound stops after a 300 ms fade', () => {
    expect(decideCue({ ...base, cue: 'milestone', sessionEnded: true }).reason).toBe(
      'session-ended',
    )
    expect(decideCue({ ...base, cue: 'start', sessionEnded: true }).reason).toBe('session-ended')
    expect(decideCue({ ...base, cue: 'end', sessionEnded: true }).play).toBe(true)
    expect(END_FADE_MS).toBe(300)
    expect(soundAllowedAfterEnd(300)).toBe(true)
    expect(soundAllowedAfterEnd(301)).toBe(false)
  })
  it('milestones fire once per spacing and never at zero', () => {
    expect(milestoneDue(0, 5, 15)).toBe(false)
    expect(milestoneDue(14 * 60 + 59, 15 * 60, 15)).toBe(true)
    expect(milestoneDue(15 * 60, 15 * 60 + 30, 15)).toBe(false)
    expect(milestoneDue(29 * 60, 31 * 60, 15)).toBe(true)
    expect(milestoneDue(100, 50, 15)).toBe(false)
    expect(milestoneDue(0, 9999, 0)).toBe(false)
  })
})

describe('speech (AMB-4503)', () => {
  it('ducks the soundscape by 12 dB and restores over 500 ms', () => {
    expect(SPEECH_DUCK_DB).toBe(-12)
    expect(SPEECH_RESTORE_MS).toBe(500)
    expect(dbToFactor(-12)).toBeCloseTo(0.2512, 3)
    const plan = planSpeechDuck(0.4)
    expect(plan.duckedGain).toBeCloseTo(0.4 * 0.2512, 3)
    expect(plan.restoreGain).toBe(0.4)
    expect(plan.restoreMs).toBe(500)
  })
  it('mutes cues while speaking', () => {
    expect(decideCue({ ...base, speaking: true }).reason).toBe('speech')
  })
  it('speech never starts by itself and never plays in the background', () => {
    expect(speechAllowed({ userRequested: false, inBackground: false })).toBe(false)
    expect(speechAllowed({ userRequested: true, inBackground: true })).toBe(false)
    expect(speechAllowed({ userRequested: true, inBackground: false })).toBe(true)
  })
})

describe('copy (AMB-4504)', () => {
  const cats = { en: en as Record<string, string>, ar: ar as Record<string, string> }
  it('has every cue key in both languages', () => {
    for (const key of CUE_COPY_KEYS) {
      expect(cats.en[key], key).toBeTruthy()
      expect(cats.ar[key], key).toBeTruthy()
    }
    for (const cue of APP_CUES) {
      for (const k of [
        `settings.focus.cue.${cue}.label`,
        `settings.focus.cue.${cue}.description`,
      ]) {
        expect(cats.en[k], k).toBeTruthy()
        expect(cats.ar[k], k).toBeTruthy()
      }
    }
  })
  it('never calls a cue an alarm or reminder and promises nothing', () => {
    for (const cat of Object.values(cats)) {
      const keys = Object.keys(cat).filter((k) => /^(focus\.cue|settings\.focus\.cue)\./.test(k))
      expect(keys.length).toBeGreaterThan(20)
      for (const k of keys) expect(cat[k], k).not.toMatch(CUE_COPY_BANNED)
    }
  })
  it('states in one sentence that a cue is short and the end is on screen too', () => {
    const note = cats.en['focus.cue.note']!
    expect(note).toMatch(/short sound/)
    expect(note).toMatch(/on screen/)
    expect(note.split('.').filter((s) => s.trim()).length).toBe(1)
  })
})
