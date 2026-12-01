import { describe, expect, it } from 'vitest'
import {
  ALLOWED_CHANGE_KINDS,
  changeNote,
  reviewChange,
  versionAfterRefusal,
  type PackVersionDiff,
} from '../src/audio/pack-updates/change-rules'

const diff = (over: Partial<PackVersionDiff> = {}): PackVersionDiff => ({
  changed: ['audio', 'labels'],
  kindBefore: 'soundscape',
  kindAfter: 'soundscape',
  dataKindsBefore: ['audio'],
  dataKindsAfter: ['audio'],
  licenseBefore: 'CC-BY',
  licenseAfter: 'CC-BY',
  authorBefore: 'rana',
  authorAfter: 'rana',
  peakDbBefore: -8,
  peakDbAfter: -10,
  addsSuddenSound: false,
  structuralChange: false,
  ...over,
})

describe('what an update may change (AMB-3802)', () => {
  it('allows audio, artwork, labels and timing inside the ranges', () => {
    expect(ALLOWED_CHANGE_KINDS).toEqual(['audio', 'artwork', 'labels', 'timing'])
    const v = reviewChange(diff({ changed: ['audio', 'artwork', 'labels', 'timing'] }))
    expect(v.allowed).toBe(true)
    expect(v.refusals).toEqual([])
    expect(v.allowedChanges).toEqual(['audio', 'artwork', 'labels', 'timing'])
  })

  it('refuses a change of pack kind', () => {
    const v = reviewChange(diff({ kindAfter: 'focus_music' }))
    expect(v.allowed).toBe(false)
    expect(v.refusals).toContain('kind_changed')
  })

  it('refuses a change of declared data kinds, in any order', () => {
    expect(reviewChange(diff({ dataKindsAfter: ['audio', 'artwork'] })).refusals).toContain(
      'data_kinds_changed',
    )
    expect(
      reviewChange(
        diff({ dataKindsBefore: ['audio', 'artwork'], dataKindsAfter: ['artwork', 'audio'] }),
      ).allowed,
    ).toBe(true)
  })

  it('refuses a licence or author change', () => {
    expect(reviewChange(diff({ licenseAfter: 'CC0' })).refusals).toContain('license_changed')
    expect(reviewChange(diff({ authorAfter: 'someone else' })).refusals).toContain('author_changed')
  })

  it('refuses a raised peak volume', () => {
    expect(reviewChange(diff({ peakDbAfter: -4 })).refusals).toContain('peak_volume_raised')
  })

  it('allows a lower peak and refuses a sudden sound', () => {
    expect(reviewChange(diff({ peakDbAfter: -14 })).refusals).not.toContain('peak_volume_raised')
    expect(reviewChange(diff({ addsSuddenSound: true })).refusals).toContain('sudden_sound_added')
  })

  it('treats a structural change as needing a new submission', () => {
    const v = reviewChange(diff({ structuralChange: true }))
    expect(v.allowed).toBe(false)
    expect(v.refusals).toEqual(['structure_changed_needs_new_submission'])
  })

  it('returns every refusal, not only the first', () => {
    const v = reviewChange(diff({ kindAfter: 'x', licenseAfter: 'CC0', addsSuddenSound: true }))
    expect(v.refusals).toEqual(['kind_changed', 'license_changed', 'sudden_sound_added'])
  })

  it('a refused update leaves the installed version in place', () => {
    expect(versionAfterRefusal(2)).toBe(2)
  })

  it('the change note names only the allowed changes, and is absent when there are none', () => {
    expect(changeNote(diff({ changed: ['audio', 'timing'] }))).toBe('audio, timing')
    expect(changeNote(diff({ changed: [] }))).toBeNull()
  })
})
