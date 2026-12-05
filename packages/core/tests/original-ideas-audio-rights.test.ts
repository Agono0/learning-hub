import { describe, expect, it } from 'vitest'
import {
  audioClipVisibility,
  audioPublishCheck,
  audioUseAllowed,
  checkAudioPublish,
  renewAudioRights,
  updateAudioRights,
  type AudioRights,
} from '../src/original-ideas/audio-rights'

const NOW = new Date('2026-12-05T20:00:00.000Z')

// AC-09 fixture: one synthetic clip whose rights record has the release empty.
const UNRELEASED: AudioRights = {
  clipId: 'clip-1',
  source: 'own-recording',
  licenseRef: 'cc-by-4.0',
  speakerRelease: 'none',
  allowedUses: ['private'],
  expiresAt: null,
  takedownContact: 'rights@example.test',
}

const RELEASED: AudioRights = {
  ...UNRELEASED,
  clipId: 'clip-2',
  speakerRelease: 'released',
  allowedUses: ['private', 'class'],
}

describe('OI-AU1 audio rights gate (AC-09)', () => {
  it('blocks publish on the missing release and names the field', () => {
    const verdict = checkAudioPublish(UNRELEASED, 'class', NOW)
    expect(verdict).toMatchObject({ allowed: false, missingField: 'speaker_release' })
    if (!verdict.allowed) expect(verdict.reason).toContain('speaker release')
  })

  it('the clip stays usable privately with a visible private-only state', () => {
    expect(audioUseAllowed(UNRELEASED, 'private', NOW)).toBe(true)
    expect(audioClipVisibility(UNRELEASED, NOW)).toBe('private-only')
    expect(audioClipVisibility(RELEASED, NOW)).toBe('shareable')
  })

  it('names each missing field, not a generic refusal', () => {
    expect(checkAudioPublish({ ...RELEASED, licenseRef: null }, 'class', NOW)).toMatchObject({
      missingField: 'license_ref',
    })
    expect(
      checkAudioPublish({ ...RELEASED, allowedUses: ['private'] }, 'class', NOW),
    ).toMatchObject({ missingField: 'allowed_use' })
    expect(
      checkAudioPublish({ ...RELEASED, expiresAt: '2026-01-01T00:00:00.000Z' }, 'class', NOW),
    ).toMatchObject({ missingField: 'expired' })
    expect(
      checkAudioPublish({ ...RELEASED, takedownContact: null }, 'class', NOW),
    ).toMatchObject({ missingField: 'takedown_contact' })
  })

  it('the deck-level check lists blocked clips with their blocking field', () => {
    const result = audioPublishCheck([UNRELEASED, RELEASED], 'class', NOW)
    expect(result.allowed).toEqual(['clip-2'])
    expect(result.blocked).toEqual([
      expect.objectContaining({ clipId: 'clip-1', missingField: 'speaker_release' }),
    ])
  })

  it('logs every rights change with actor and time', () => {
    const { rights, changes } = updateAudioRights(
      UNRELEASED,
      { speakerRelease: 'released', allowedUses: ['private', 'class'] },
      'teacher-1',
      '2026-12-05T20:00:00.000Z',
    )
    expect(rights.speakerRelease).toBe('released')
    expect(changes.map((c) => c.field).sort()).toEqual(['allowedUses', 'speakerRelease'])
    expect(changes[0]).toMatchObject({ clipId: 'clip-1', actor: 'teacher-1' })
  })

  it('renews an expiring clip without re-recording', () => {
    const { rights, changes } = renewAudioRights(
      { ...RELEASED, expiresAt: '2026-12-01T00:00:00.000Z' },
      '2027-06-01T00:00:00.000Z',
      'teacher-1',
      '2026-12-05T20:00:00.000Z',
    )
    expect(rights.expiresAt).toBe('2027-06-01T00:00:00.000Z')
    expect(changes).toHaveLength(1)
    expect(checkAudioPublish(rights, 'class', NOW).allowed).toBe(true)
  })
})
