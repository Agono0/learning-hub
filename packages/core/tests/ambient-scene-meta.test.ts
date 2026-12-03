import { describe, expect, it } from 'vitest'
import {
  REFUSAL_KEY,
  SCENE_DESCRIPTION_MAX,
  SCENE_NAME_MAX,
  SCENE_REPORT_REASONS,
  filterApplies,
  refusal,
  storedMeta,
  takenDownState,
  validateSceneMeta,
} from '../src/ambient/scene-meta'

describe('scene names and descriptions at publish (AMB-954)', () => {
  it('caps the name at 60 characters and the description at 500', () => {
    expect(SCENE_NAME_MAX).toBe(60)
    expect(SCENE_DESCRIPTION_MAX).toBe(500)
    const ok = validateSceneMeta({ name: 'Rain room', description: 'Soft rain and a warm lamp.' })
    expect(ok).toEqual({ ok: true, errors: [] })
    const long = validateSceneMeta({
      name: 'x'.repeat(61),
      description: 'y'.repeat(501),
    })
    expect(long.errors).toEqual([
      { field: 'name', kind: 'name-too-long' },
      { field: 'description', kind: 'description-too-long' },
    ])
    expect(validateSceneMeta({ name: '   ', description: '' }).errors).toContainEqual({
      field: 'name',
      kind: 'name-empty',
    })
  })

  it('refuses without quoting the matched word', () => {
    const out = refusal()
    expect(out.key).toBe(REFUSAL_KEY)
    expect(out.quotesMatch).toBe(false)
    expect(out.status).toBe(422)
  })

  it('filters only at publish, never for a local scene', () => {
    expect(filterApplies(true)).toBe(true)
    expect(filterApplies(false)).toBe(false)
  })

  it('keeps a taken down scene for existing users and blocks new installs', () => {
    expect(takenDownState()).toEqual({ existingUsersKeepIt: true, newInstalls: false })
  })

  it('reports under the marketplace reasons', () => {
    expect(SCENE_REPORT_REASONS).toContain('unsafe')
    expect(SCENE_REPORT_REASONS).toHaveLength(6)
  })

  it('stores both languages when given and null when not', () => {
    expect(
      storedMeta({ name: ' Rain room ', description: ' Soft rain ', nameAr: ' غرفة المطر ' }),
    ).toEqual({
      name: 'Rain room',
      description: 'Soft rain',
      nameAr: 'غرفة المطر',
      descriptionAr: null,
    })
  })
})
