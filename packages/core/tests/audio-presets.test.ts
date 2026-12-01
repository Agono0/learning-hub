/** Layer presets the user makes (AMB-205). */
import { describe, expect, it } from 'vitest'
import {
  APPLY_FADE_MS,
  MAX_SAVED_MIXES,
  apply,
  applyWithMissing,
  canSaveAnother,
  changesCeilingOrProfile,
  deleteMix,
  save,
  syncsAcrossDevices,
} from '../src/audio/layering/presets'

describe('AMB-205 saved mixes', () => {
  it('stores layers, gains and states only', () => {
    const mix = save('Rainy', [{ kind: 'base', gain: 0.3, on: true }])
    expect(mix).toEqual({ name: 'Rainy', layers: [{ kind: 'base', gain: 0.3, on: true }] })
  })

  it('caps at ten mixes and says so', () => {
    expect(canSaveAnother(MAX_SAVED_MIXES - 1).allowed).toBe(true)
    const refused = canSaveAnother(MAX_SAVED_MIXES)
    expect(refused.allowed).toBe(false)
    expect(refused.reason).toContain(String(MAX_SAVED_MIXES))
  })

  it('fades when applying rather than switching instantly', () => {
    expect(apply()).toEqual({ fadeMs: APPLY_FADE_MS, instant: false })
  })

  it('skips a layer the pack does not have and names it once', () => {
    const result = applyWithMissing({
      mix: save('Mixed', [
        { kind: 'base', gain: 0.3, on: true },
        { kind: 'tonal', gain: 0.1, on: true },
      ]),
      available: ['base'],
    })
    expect(result.applied).toHaveLength(1)
    expect(result.missing).toEqual(['tonal'])
    expect(result.note).toContain('tonal')
  })

  it('never changes the ceiling or the profile, never syncs, and warns on delete', () => {
    expect(changesCeilingOrProfile()).toBe(false)
    expect(syncsAcrossDevices()).toBe(false)
    expect(deleteMix()).toEqual({ asksOnce: true, saysIrrecoverable: true })
  })
})
