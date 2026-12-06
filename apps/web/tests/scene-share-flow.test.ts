/** The scene share flow end to end through the core codec, as the sheet drives it. */
import { describe, expect, it } from 'vitest'
import { soundIds } from '@learning-hub/core/audio/generators'
import { buildShareString, readShareString } from '@learning-hub/core/ambient/scene-codec'
import { createDefaultScene } from '@learning-hub/core/ambient/scene'
import { reviewImport } from '@learning-hub/core/ambient/import-review'
import { applyImport } from '@learning-hub/core'

describe('share then import', () => {
  it('a copied share text reads back, reviews, and saves with limits applied and nothing playing', () => {
    const scene = {
      ...createDefaultScene('a', 'Library'),
      mixer: {
        channels: [{ sound: soundIds()[0]!, volume: 0.6, on: true }],
        masterVolume: 0.8,
        duckingEnabled: true,
      },
    }
    const share = buildShareString(scene)
    expect(share.ok).toBe(true)
    if (!share.ok) return
    const read = readShareString(share.text)
    expect(read.ok).toBe(true)
    const limits = { volumeCap: 0.5, reducedMotion: false }
    const items = reviewImport(read.doc!.scene, limits)
    expect(items.map((i) => i.kind)).toEqual(['volume-clamp'])
    const out = applyImport(read.doc!.scene, limits, ['volume'])
    expect(out.scene.mixer.masterVolume).toBe(0.5)
    expect(out.scene.mixer.channels.every((c) => !c.on)).toBe(true)
  })
  it('refuses text that is not a scene', () => {
    expect(readShareString('hello').ok).toBe(false)
  })
})
