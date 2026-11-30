import { describe, expect, it } from 'vitest'
import {
  SCENE_MAX_BYTES,
  createDefaultScene,
  sceneSchema,
  sceneSizeBytes,
  validateScene,
} from '../src/ambient/scene'
import { createMixerState } from '../src/audio/mixer'

describe('ambient scene document (AMB-001.1)', () => {
  it('validates the factory default scene', () => {
    const scene = createDefaultScene('sc1', 'Evening study')
    const result = validateScene(scene)
    expect(result.errors).toEqual([])
    expect(result.ok).toBe(true)
    expect(result.scene!.timer.kind).toBe('pomodoro-25-5')
  })

  it('rejects unknown versions and malformed backgrounds', () => {
    expect(validateScene({ ...createDefaultScene('a', 'b'), v: 2 }).ok).toBe(false)
    const badBg = { ...createDefaultScene('a', 'b'), background: { kind: 'color' } }
    expect(validateScene(badBg).ok).toBe(false)
    // Embeds store video ids, never URLs (AMB-011).
    const urlEmbed = {
      ...createDefaultScene('a', 'b'),
      background: {
        kind: 'embed',
        provider: 'youtube',
        videoId: 'https://youtube.com/watch?v=abc',
        fallbackHash: 'a'.repeat(64),
      },
    }
    expect(validateScene(urlEmbed).ok).toBe(false)
  })

  it('enforces the 64 KB serialized size cap', () => {
    const scene = createDefaultScene('big', 'x'.repeat(SCENE_MAX_BYTES))
    const result = validateScene(scene)
    expect(result.ok).toBe(false)
    expect(result.errors.join(' ')).toMatch(/exceeds/)
    expect(sceneSizeBytes(createDefaultScene('s', 'n'))).toBeLessThan(SCENE_MAX_BYTES)
  })

  it('requires focus minutes for timed presets and forbids them for named ones', () => {
    const custom = createDefaultScene('a', 'b')
    custom.timer = { kind: 'custom', focusMinutes: 45, breakMinutes: 10, display: 'ring' }
    expect(validateScene(custom).ok).toBe(true)
    const customMissing = createDefaultScene('a', 'b')
    customMissing.timer = { kind: 'custom', display: 'digital' }
    expect(validateScene(customMissing).ok).toBe(false)
    const namedWithOverride = createDefaultScene('a', 'b')
    namedWithOverride.timer = { kind: 'pomodoro-25-5', focusMinutes: 45, display: 'digital' }
    expect(validateScene(namedWithOverride).ok).toBe(false)
    const flow = createDefaultScene('a', 'b')
    flow.timer = { kind: 'flow', display: 'minimal' }
    expect(validateScene(flow).ok).toBe(true)
  })

  it('rejects unknown sounds and more than 8 channels', () => {
    const scene = createDefaultScene('a', 'b')
    scene.mixer.channels.push({ sound: 'not_a_sound', volume: 0.5, on: true })
    expect(validateScene(scene).ok).toBe(false)
    const full = createDefaultScene('a', 'b')
    for (let i = 0; i < 9; i++) {
      full.mixer.channels.push({ sound: 'waves', volume: 0.1, on: true, seed: i })
    }
    expect(sceneSchema.safeParse(full).success).toBe(false)
  })

  it('keeps overlays and timer display inside their envelopes', () => {
    const scene = createDefaultScene('a', 'b')
    scene.overlays.push({ kind: 'rain', intensity: 0.7, wind: -0.3 })
    expect(validateScene(scene).ok).toBe(true)
    scene.overlays.push({ kind: 'snow', intensity: 1.2 })
    expect(validateScene(scene).ok).toBe(false)
  })

  it('default mixer starts silent and ducking-enabled', () => {
    const mixer = createMixerState()
    expect(mixer.masterVolume).toBe(0)
    expect(mixer.duckingEnabled).toBe(true)
    expect(mixer.channels).toEqual([])
  })
})
