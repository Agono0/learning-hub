/** Telling the user what is loud (AMB-2403). */
import { describe, expect, it } from 'vitest'
import {
  LOUD_MARKER_GAIN,
  aboveMarker,
  accessibleDescription,
  marker,
  prompts,
} from '../src/audio/volume-safety/loud-marker'

describe('AMB-2403 loud marker', () => {
  it('sits at the threshold and never snaps or blocks', () => {
    const shown = marker({ systemVolumeLow: false })
    expect(shown.at).toBe(LOUD_MARKER_GAIN)
    expect(shown.label).toBe('loud')
    expect(shown.snaps).toBe(false)
    expect(shown.blocks).toBe(false)
  })

  it('hides when the system volume makes it misleading', () => {
    expect(marker({ systemVolumeLow: true }).visible).toBe(false)
  })

  it('changes the track tone above the mark and keeps the control working', () => {
    expect(aboveMarker(LOUD_MARKER_GAIN + 0.1)).toEqual({ toneChanges: true, controlWorks: true })
    expect(aboveMarker(0.2).toneChanges).toBe(false)
  })

  it('describes the value instead of warning', () => {
    expect(accessibleDescription(0.2)).toBe('Volume 20 percent')
    expect(accessibleDescription(0.6)).toMatch(/above the loud mark/)
    expect(accessibleDescription(0.6)).not.toMatch(/warning|should|reduce/i)
  })

  it('never prompts', () => {
    expect(prompts()).toBe(false)
  })
})
