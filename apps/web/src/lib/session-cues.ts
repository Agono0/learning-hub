/**
 * Learning HUB: the app's three own sounds, browser side (AMB-4500).
 *
 * The rules (what plays, when, how loud) live in core `focus/app-sounds.ts`.
 * This file only makes the sound. The cues are short sine notes built on the
 * shared audio graph, so they pass through the same output ceiling and soft
 * limiter as everything else, and there are no audio files to ship.
 */
import {
  APP_CUE_DEFS,
  cuePeak,
  type AppCueId,
  type DeviceSound,
} from '@learning-hub/core/focus/app-sounds'
import { getMasterGain, getSharedAudioContext } from './audio-graph'

/**
 * What the device reports about silent mode and headphones. Browsers have no
 * silent switch to read, so by default nothing is reported and sound is
 * assumed allowed, with no message (AMB-4501 rule 5). A native shell can
 * register a provider that does know.
 */
let deviceSoundProvider: () => DeviceSound = () => ({ silent: null, headphones: false })

export function setDeviceSoundProvider(provider: () => DeviceSound): void {
  deviceSoundProvider = provider
}

export function readDeviceSound(): DeviceSound {
  return deviceSoundProvider()
}

/** True while the app is speaking through the browser's speech engine. */
export function isAppSpeaking(): boolean {
  return typeof window !== 'undefined' && !!window.speechSynthesis?.speaking
}

/** True when the page is hidden, so no cue should sound (AMB-4502 rule 2). */
export function isInBackground(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden'
}

/**
 * Plays one cue at the single cue volume. The caller has already asked the
 * core `decideCue` rules; this never decides anything. Each note fades in and
 * out over a few milliseconds so it cannot click.
 */
export async function playAppCue(cue: AppCueId, volume: number): Promise<void> {
  const peak = cuePeak(volume)
  if (peak <= 0) return
  try {
    const ctx = await getSharedAudioContext()
    const master = await getMasterGain()
    const def = APP_CUE_DEFS[cue]
    const noteSec = def.noteMs / 1000
    let at = ctx.currentTime + 0.02
    for (const freq of def.notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, at)
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(peak, at + 0.015)
      gain.gain.linearRampToValueAtTime(0, at + noteSec)
      osc.connect(gain)
      gain.connect(master)
      osc.onended = () => {
        osc.disconnect()
        gain.disconnect()
      }
      osc.start(at)
      osc.stop(at + noteSec + 0.02)
      at += noteSec
    }
  } catch {
    // An audio context the browser will not start means no cue. The visual
    // counterpart still shows, so nothing is lost.
  }
}
