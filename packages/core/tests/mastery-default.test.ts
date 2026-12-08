import { describe, expect, it } from 'vitest'
import { unlockedSkills } from '../src/curriculum/pedagogy'
import { lockedSkills } from '../src/curriculum/progress'

/**
 * A skill with no mastery row reads as the default, not as a missing value (#7072).
 *
 * The curriculum used to seed a `mastery` row at pKnown 0.1 for every new skill, so every reader
 * found a row. A per-learner row cannot be seeded for a learner who has answered nothing yet, so the
 * seeds go and the default becomes the read path's job. These tests are what makes that safe: they
 * assert the default on the two readers that gate a lesson, with no mastery rows at all.
 */
describe('a skill with no mastery row', () => {
  it('is locked when its prerequisite has never been practised', () => {
    const prereqs = new Map([[2, [1]]])
    expect(lockedSkills(prereqs, new Map()).has(2)).toBe(true)
  })

  it('is unlocked once the prerequisite has been practised', () => {
    const prereqs = new Map([[2, [1]]])
    expect(lockedSkills(prereqs, new Map([[1, 0.95]])).has(2)).toBe(false)
  })

  it('is locked by the skill graph at the default probability, not by an error', () => {
    const skills = [{ id: 1 }, { id: 2 }]
    const edges = [{ toSkillId: 2, fromSkillId: 1 }]
    const unlocked = unlockedSkills(skills, edges, [])
    // No prerequisites: always available, whether or not a row exists.
    expect(unlocked.has(1)).toBe(true)
    // The default 0.1 is below the 0.7 threshold, which is the behaviour a seeded row provided.
    expect(unlocked.has(2)).toBe(false)
  })
})
