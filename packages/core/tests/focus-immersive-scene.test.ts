import { describe, expect, it } from 'vitest'
import {
  IMMERSIVE_SCENE_DEFAULT,
  immersiveScenePlan,
  type ImmersiveSceneFacts,
} from '../src/focus/immersive-scene'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import { en as enCatalog } from '../src/i18n/catalogs/lanes/c4-focus-scene'
import { ar as arCatalog } from '../src/i18n/catalogs/lanes/c4-focus-scene.ar'

const playing: ImmersiveSceneFacts = {
  enabled: true,
  running: true,
  hasScene: true,
  reducedMotion: false,
}

describe('immersive scene on the Focus Time page (AMB-046, lane 14)', () => {
  it('plays the scene while a block runs and the person has it on', () => {
    expect(immersiveScenePlan(playing)).toEqual({ show: true, motion: 'moving', reason: 'playing' })
  })

  it('shows nothing when the person has turned the scene off, even mid-block', () => {
    expect(immersiveScenePlan({ ...playing, enabled: false })).toEqual({
      show: false,
      motion: 'still',
      reason: 'off',
    })
  })

  it('shows nothing between blocks, so no scene plays while idle', () => {
    expect(immersiveScenePlan({ ...playing, running: false })).toEqual({
      show: false,
      motion: 'still',
      reason: 'idle',
    })
  })

  it('shows nothing when no installed scene is available', () => {
    expect(immersiveScenePlan({ ...playing, hasScene: false })).toEqual({
      show: false,
      motion: 'still',
      reason: 'no-scene',
    })
  })

  it('keeps the scene visible under reduced motion but stills it', () => {
    expect(immersiveScenePlan({ ...playing, reducedMotion: true })).toEqual({
      show: true,
      motion: 'still',
      reason: 'playing',
    })
  })

  it('checks the off switch before the other facts', () => {
    expect(
      immersiveScenePlan({ enabled: false, running: false, hasScene: false, reducedMotion: true }),
    ).toMatchObject({ reason: 'off' })
  })

  it('defaults to on', () => {
    expect(IMMERSIVE_SCENE_DEFAULT).toBe(true)
  })
})

describe('immersive scene setting and copy (lane 14)', () => {
  it('is a device-scope boolean that defaults to on and syncs nowhere', () => {
    const def = SETTINGS_REGISTRY.get('focus.scene.immersive')
    expect(def).toBeDefined()
    expect(def?.type).toBe('boolean')
    expect(def?.default).toBe(true)
    expect(def?.scope).toBe('device')
  })

  it('has Arabic and English copy for every key the page reads', () => {
    const keys = [
      'settings.focus.scene.immersive.label',
      'settings.focus.scene.immersive.description',
      'c4.immersive.title',
      'c4.immersive.subtitle',
      'c4.immersive.toggle',
      'c4.immersive.off',
      'c4.immersive.idle',
      'c4.immersive.still',
      'c4.immersive.noScene',
      'c4.immersive.region',
      'c4.immersive.sound',
      'c4.immersive.open',
    ]
    for (const key of keys) {
      expect(enCatalog[key], `en ${key}`).toBeTruthy()
      expect(arCatalog[key], `ar ${key}`).toBeTruthy()
    }
  })
})
