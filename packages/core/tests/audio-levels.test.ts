/** Mixing levels between layers (AMB-201). */
import { describe, expect, it } from 'vitest'
import {
  LAYER_MAX_DB,
  MASTER_CEILING,
  LAYER_MIN_DB,
  allowsTwoFull,
  mixGain,
  raiseOne,
  storedLoudness,
  whenTooLoud,
} from '../src/audio/layering/levels'

describe('AMB-201 levels', () => {
  it('uses relative gains and one master gain', () => {
    const quiet = mixGain({ layerDb: [0], reference: 0.5, master: 0.5 })
    const louder = mixGain({ layerDb: [0, 0], reference: 0.5, master: 0.5 })
    expect(louder).toBeGreaterThan(quiet)
  })

  it('never exceeds the ceiling however loud the layers are', () => {
    expect(mixGain({ layerDb: [0, 0, 0, 0], reference: 1, master: 1 })).toBe(MASTER_CEILING)
  })

  it('keeps the layer range and never moves another layer', () => {
    const layers = [
      { kind: 'base', db: -6 },
      { kind: 'texture', db: -12 },
    ]
    const raised = raiseOne(layers, 'base', 6)
    expect(raised[0].db).toBe(LAYER_MAX_DB)
    expect(raised[1].db).toBe(-12)
    expect(raiseOne(layers, 'base', -99)[0].db).toBe(LAYER_MIN_DB)
  })

  it('lets the limiter act rather than pulling layer gains down', () => {
    expect(whenTooLoud([0, 0])).toEqual({ limiterActs: true, layerGainsChanged: false })
  })

  it('allows two layers at full gain and stores measured loudness', () => {
    expect(allowsTwoFull()).toBe(true)
    expect(storedLoudness({ measured: [-18, -22] })).toEqual({ measured: [-18, -22] })
  })
})
