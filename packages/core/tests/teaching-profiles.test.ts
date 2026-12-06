import { describe, expect, it } from 'vitest'
import {
  TEACHING_CONFIG_FIELDS,
  TEACHING_PROFILES,
  TEACHING_PROFILE_IDS,
  resolveTeachingConfig,
  teachingConfigPatchSchema,
  teachingPatchForProfile,
  teachingProfileById,
} from '../src/teaching-systems'

/**
 * The rule these tests exist for: a profile may only carry fields the session shaper reads, and
 * every field it carries must reach the resolved config under the `profile` layer. A profile whose
 * patch is empty, or whose keys are not config fields, would be a choice that changes nothing.
 */
describe('teaching profiles', () => {
  it('ships exactly the profiles it declares', () => {
    expect(TEACHING_PROFILES.map((profile) => profile.id)).toEqual([...TEACHING_PROFILE_IDS])
  })

  it('every profile patch is a valid config patch of real fields', () => {
    for (const profile of TEACHING_PROFILES) {
      expect(teachingConfigPatchSchema.safeParse(profile.teaching).success).toBe(true)
      const keys = Object.keys(profile.teaching)
      expect(keys.length).toBeGreaterThan(0)
      for (const key of keys) {
        expect(TEACHING_CONFIG_FIELDS).toContain(key as (typeof TEACHING_CONFIG_FIELDS)[number])
      }
    }
  })

  it('the attention profile resolves its new-card dose from the profile layer', () => {
    const resolution = resolveTeachingConfig({
      profile: {
        label: 'Short session, few new cards',
        patch: teachingPatchForProfile('attention-and-initiation') ?? {},
      },
    })
    expect(resolution.config.newItemsPerSession.value).toBe(3)
    expect(resolution.config.newItemsPerSession.layer).toBe('profile')
    // The session limit is the app default, so it is not credited to the profile.
    expect(resolution.config.sessionLimit.value).toBe(20)
    expect(resolution.config.sessionLimit.layer).toBe('default')
  })

  it('a learner field on top of a profile wins, and keeps its own provenance', () => {
    const resolution = resolveTeachingConfig({
      profile: {
        label: 'Short session, few new cards',
        patch: teachingPatchForProfile('attention-and-initiation') ?? {},
      },
      override: { patch: { newItemsPerSession: 8 } },
    })
    expect(resolution.config.newItemsPerSession.value).toBe(8)
    expect(resolution.config.newItemsPerSession.layer).toBe('override')
  })

  it('an unknown profile is null, never a silent default', () => {
    expect(teachingProfileById('adhd')).toBeNull()
    expect(teachingPatchForProfile('')).toBeNull()
  })
})
