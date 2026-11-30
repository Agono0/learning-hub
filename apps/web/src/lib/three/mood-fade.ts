import type { WorldMoodPreset } from './WorldMood'

/** Length of a palette change in the world, in seconds (spec 07/MKT-39503 rule 4). */
export const MOOD_FADE_SECONDS = 0.9

function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k
}

function lerpHex(a: number, b: number, k: number): number {
  const ch = (shift: number) => Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, k))
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

export function easeOutCubic(k: number): number {
  const c = Math.min(1, Math.max(0, k))
  return 1 - Math.pow(1 - c, 3)
}

/** One frame between two moods. Numbers and colors blend; `night` and the id follow the target. */
export function blendMood(from: WorldMoodPreset, to: WorldMoodPreset, k: number): WorldMoodPreset {
  if (k <= 0) return from
  if (k >= 1) return to
  return {
    ...to,
    skyTop: lerpHex(from.skyTop, to.skyTop, k),
    skyHorizon: lerpHex(from.skyHorizon, to.skyHorizon, k),
    skyGround: lerpHex(from.skyGround, to.skyGround, k),
    fogColor: lerpHex(from.fogColor, to.fogColor, k),
    fogNear: lerp(from.fogNear, to.fogNear, k),
    fogFar: lerp(from.fogFar, to.fogFar, k),
    sunColor: lerpHex(from.sunColor, to.sunColor, k),
    sunIntensity: lerp(from.sunIntensity, to.sunIntensity, k),
    sunPosition: [
      lerp(from.sunPosition[0], to.sunPosition[0], k),
      lerp(from.sunPosition[1], to.sunPosition[1], k),
      lerp(from.sunPosition[2], to.sunPosition[2], k),
    ],
    hemiSky: lerpHex(from.hemiSky, to.hemiSky, k),
    hemiGround: lerpHex(from.hemiGround, to.hemiGround, k),
    hemiIntensity: lerp(from.hemiIntensity, to.hemiIntensity, k),
    ambientIntensity: lerp(from.ambientIntensity, to.ambientIntensity, k),
    exposure: lerp(from.exposure, to.exposure, k),
  }
}
