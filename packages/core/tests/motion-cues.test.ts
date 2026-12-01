/** Motion that carries meaning (spec 08 file 28, AMB-2803). */
import { describe, expect, it } from 'vitest'
import { CUE_MANIFEST, cueErrors, manifestErrors, statusMessage } from '../src/motion/cues'

describe('cue manifest', () => {
  it('passes every rule for every pairing', () => {
    expect(manifestErrors()).toEqual([])
    expect(CUE_MANIFEST.length).toBeGreaterThanOrEqual(5)
  })

  it('covers the states a session moves through', () => {
    const states = CUE_MANIFEST.map((entry) => entry.state)
    for (const state of [
      'session-start',
      'session-end',
      'break-start',
      'break-end',
      'scene-change',
    ]) {
      expect(states).toContain(state)
    }
  })
})

describe('pairing rules', () => {
  it('rejects motion with no non motion cue', () => {
    const errors = cueErrors({
      state: 'x',
      motion: 'pulse',
      label: null,
      shape: null,
      sound: null,
      conveysValue: false,
      colourOnly: false,
    })
    expect(errors).toEqual(['unpaired motion'])
  })

  it('rejects a sound that is the only cue', () => {
    const errors = cueErrors({
      state: 'x',
      motion: 'none',
      label: null,
      shape: null,
      sound: 'chime',
      conveysValue: false,
      colourOnly: false,
    })
    expect(errors).toEqual(['sound is the only cue'])
  })

  it('rejects a value carried by motion alone and a colour-only cue', () => {
    const errors = cueErrors({
      state: 'x',
      motion: 'fade',
      label: 'Time left',
      shape: 'ring',
      sound: null,
      conveysValue: true,
      colourOnly: true,
    })
    expect(errors).toEqual(['value carried by motion', 'colour is the only cue'])
  })
})

describe('status messages', () => {
  it('gives a screen reader the state as a line of text', () => {
    expect(statusMessage('session-end')).toBe('Session ended')
    expect(statusMessage('unknown-state')).toBe('unknown-state')
  })
})
