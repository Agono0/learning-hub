import { describe, expect, it } from 'vitest'
import {
  CORE_OWNED_TYPES,
  CURRICULUM_KEY_ROOT,
  RE_EXPORTED_REPOSITORY_TYPES,
  buildsOwnFetch,
  curriculumInvalidationRoot,
  curriculumKeys,
  importsRepositoryRuntime,
  redeclaresCoreTypes,
} from '../src/platform-curriculum-api'

describe('curriculum client (PLAT-981)', () => {
  it('roots every key at curriculum-v2 and invalidates the root (rule 2, acceptance 2)', () => {
    expect(CURRICULUM_KEY_ROOT).toEqual(['curriculum-v2'])
    expect(curriculumKeys.all).toEqual(['curriculum-v2'])
    expect(curriculumKeys.courses()).toEqual(['curriculum-v2', 'courses'])
    expect(curriculumKeys.course(7)).toEqual(['curriculum-v2', 'course', 7])
    expect(curriculumInvalidationRoot()).toEqual(['curriculum-v2'])
  })

  it('keeps repository types type-only and the transport shared (rules 1, 3)', () => {
    expect(importsRepositoryRuntime()).toBe(false)
    expect(buildsOwnFetch()).toBe(false)
    expect(RE_EXPORTED_REPOSITORY_TYPES).toContain('LessonView')
  })

  it('never re-declares core curriculum or practice types (rule 5, acceptance 3)', () => {
    expect(CORE_OWNED_TYPES).toContain('GradeResult')
    expect(redeclaresCoreTypes()).toBe(false)
  })
})
