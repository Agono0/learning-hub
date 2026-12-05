import { describe, expect, it } from 'vitest'
import {
  batchLine,
  cameraFailure,
  scanClientId,
  scanImageClientId,
  suggestCrop,
} from '../src/capture/camera-scan'

describe('scan keys and the batch line (CAP-16)', () => {
  it('keys are stable per session and page, differ across them, and fit 80 characters', () => {
    const long = 'x'.repeat(300)
    expect(scanClientId('s', long)).toBe(scanClientId('s', long))
    expect(scanClientId('s', 'a')).not.toBe(scanClientId('s', 'b'))
    expect(scanClientId('s', 'a')).not.toBe(scanClientId('t', 'a'))
    expect(scanImageClientId('s'.repeat(99), long).length).toBeLessThanOrEqual(80)
  })
  it('says saved, queued and failed in one line', () => {
    expect(batchLine(['saved', 'saved', 'saved', 'saved', 'failed'])).toMatchObject({
      saved: 4,
      failed: 1,
      template: 'capture.camera.batchFailed',
    })
    expect(batchLine(['saved', 'queued']).template).toBe('capture.camera.batchQueued')
    expect(batchLine(['saved']).template).toBe('capture.camera.batchSaved')
  })
  it('reads a refusal as denied and anything else as unavailable', () => {
    expect(cameraFailure({ name: 'NotAllowedError' })).toBe('denied')
    expect(cameraFailure({ name: 'NotFoundError' })).toBe('unavailable')
    expect(cameraFailure(null)).toBe('unavailable')
  })
  it('suggests a crop around a bright page and none for a full or empty frame', () => {
    const w = 20
    const h = 20
    const luma = new Array(w * h).fill(20)
    for (let y = 4; y < 16; y += 1) for (let x = 5; x < 15; x += 1) luma[y * w + x] = 230
    const box = suggestCrop(luma, w, h)
    expect(box).toEqual({ x: 0.25, y: 0.2, width: 0.5, height: 0.6 })
    expect(suggestCrop(new Array(w * h).fill(230), w, h)).toBeNull()
    expect(suggestCrop(new Array(w * h).fill(10), w, h)).toBeNull()
  })
})
