/**
 * Built-in scenes shipped with the app (AMB-020.5: the built-in mixer
 * presets live as scenes). Each pairs a preset's channels with a matching
 * generated background, so first-run users get two complete scenes without
 * downloading anything (offline-first: no image or video assets).
 */
import type { Scene } from './scene'
import { SCENE_VERSION } from './scene'

export const BUILTIN_SCENES: readonly Scene[] = [
  {
    v: SCENE_VERSION,
    id: 'builtin-scene-rainy-cafe',
    name: 'Rainy cafe',
    background: {
      kind: 'generated',
      preset: 'drifting-gradient',
      seed: 41,
    },
    overlays: [{ kind: 'rain', intensity: 0.5, wind: 0.15 }],
    mixer: {
      channels: [
        { sound: 'rain_on_window', volume: 0.4, on: true },
        { sound: 'cafe_ambience', volume: 0.3, on: true },
        { sound: 'keyboard_typing', volume: 0.12, on: false },
      ],
      masterVolume: 0.5,
      duckingEnabled: true,
    },
    timer: { kind: 'pomodoro-25-5', display: 'digital' },
    tags: ['builtin'],
    license: 'original',
  },
  {
    v: SCENE_VERSION,
    id: 'builtin-scene-night-study',
    name: 'Night study',
    background: {
      kind: 'generated',
      preset: 'star-field',
      seed: 77,
    },
    overlays: [{ kind: 'fireflies', intensity: 0.35 }],
    mixer: {
      channels: [
        { sound: 'night_forest', volume: 0.35, on: true },
        { sound: 'brown_noise', volume: 0.25, on: true },
        { sound: 'fireplace', volume: 0.2, on: false },
      ],
      masterVolume: 0.5,
      duckingEnabled: true,
    },
    timer: { kind: 'extended-50-10', display: 'minimal' },
    tags: ['builtin'],
    license: 'original',
  },
]
