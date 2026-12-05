import { describe, expect, it } from 'vitest'
import { computeFrontier, buildCourseModel } from '../src/course-path'
import { isLessonLocked, lockedSkills, nextLessonId } from '../src/curriculum/progress'
import { basicModel, course } from './course-path-fixtures'

const stages = (r: ReturnType<typeof computeFrontier>) =>
  Object.fromEntries(r.lessons.map((l) => [l.slug, l.stage]))

describe('frontier', () => {
  it('with no data only lessons without unmastered prerequisites are ready', () => {
    const r = computeFrontier(basicModel(), {})
    expect(stages(r)).toEqual({
      l1: 'ready',
      l2: 'soft-locked',
      l3: 'soft-locked',
      l4: 'soft-locked',
    })
    expect(r.next).toBe('l1')
  })

  it('explains each lock with direct blockers and the skill to fix first', () => {
    const r = computeFrontier(basicModel(), {})
    const l3 = r.lessons.find((l) => l.slug === 'l3')!
    expect(l3.blockedBy).toEqual(['b'])
    expect(l3.fixFirst).toEqual(['a'])
  })

  it('unlocks lessons as mastery rises (direct rule, not transitive)', () => {
    const r = computeFrontier(basicModel(), { mastery: { a: 0.95 }, status: { l1: 'completed' } })
    expect(stages(r)).toEqual({ l1: 'completed', l2: 'ready', l3: 'soft-locked', l4: 'ready' })
    // c needs b, b is below the bar: l3 stays locked even though a is mastered
    expect(r.lessons[2]!.fixFirst).toEqual(['b'])
    expect(r.completed).toBe(1)
  })

  it('agrees with the course page rules for locks and the next lesson on random states', () => {
    const m = basicModel()
    let seed = 7
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    for (let i = 0; i < 200; i++) {
      const mastery = Object.fromEntries(['a', 'b', 'c', 'd'].map((s) => [s, rnd()]))
      const pick = ['not_started', 'in_progress', 'completed'] as const
      const status = Object.fromEntries(
        ['l1', 'l2', 'l3', 'l4'].map((l) => [l, pick[Math.floor(rnd() * 3)]!]),
      )
      const r = computeFrontier(m, { mastery, status })
      const locked = lockedSkills(
        m.prereqs,
        new Map(Object.entries(mastery).map(([k, v]) => [m.skillIdBySlug.get(k)!, v])),
      )
      const facts = m.lessons.map((l) => ({
        id: l.id,
        status: status[l.slug]!,
        skillIds: l.skillIds,
      }))
      expect(r.lessons.map((l) => l.stage === 'soft-locked')).toEqual(
        facts.map((f) => isLessonLocked(f, locked)),
      )
      const id = nextLessonId(facts, locked)
      expect(r.next).toBe(id === null ? null : m.lessons[id - 1]!.slug)
    }
  })

  it('next is null when everything is completed', () => {
    const r = computeFrontier(basicModel(), {
      status: { l1: 'completed', l2: 'completed', l3: 'completed', l4: 'completed' },
    })
    expect(r.next).toBeNull()
    expect(r.unlockers).toEqual([])
  })

  it('ranks unlockers by downstream work, then by cost', () => {
    // a unlocks b, c, d: 3 downstream lessons; with a mastered b is next with 1 (c)
    const first = computeFrontier(basicModel(), {})
    expect(first.unlockers[0]).toMatchObject({
      skill: 'a',
      downstreamLessons: 3,
      minutesToTrain: 30,
      lockedLessons: 3,
    })
    const second = computeFrontier(basicModel(), { mastery: { a: 0.95 } })
    expect(second.unlockers.map((u) => u.skill)).toEqual(['b'])
    expect(second.unlockers[0]).toMatchObject({ downstreamLessons: 1, lockedLessons: 1 })
  })

  it('does not rank mastered, locked or leaf skills', () => {
    const r = computeFrontier(basicModel(), { mastery: { a: 0.95, b: 0.95, c: 0.1 } })
    expect(r.unlockers).toEqual([]) // c and d are leaves; a and b are mastered
  })

  it('respects a custom threshold', () => {
    const strict = computeFrontier(basicModel(), { mastery: { a: 0.9 } }, { threshold: 0.95 })
    expect(strict.lessons[1]!.stage).toBe('soft-locked')
    const loose = computeFrontier(basicModel(), { mastery: { a: 0.6 } }, { threshold: 0.1 })
    expect(loose.lessons[1]!.stage).toBe('ready')
  })

  it('caps the unlocker list', () => {
    const m = buildCourseModel(
      course(
        [['root', []], ...['s1', 's2', 's3'].map((s): [string, string[]] => [s, ['root']])],
        [
          [
            'm',
            [
              { slug: 'r', skills: ['root'] },
              ...['s1', 's2', 's3'].map((s) => ({ slug: s, skills: [s] })),
            ],
          ],
        ],
      ),
    )
    expect(computeFrontier(m, {}, { maxUnlockers: 1 }).unlockers).toHaveLength(1)
  })

  it('ignores unknown mastery and status keys', () => {
    const r = computeFrontier(basicModel(), {
      mastery: { ghost: 1, a: Number.NaN },
      status: { zzz: 'completed' },
    })
    expect(r.completed).toBe(0)
    expect(r.lessons[1]!.stage).toBe('soft-locked')
  })

  it('marks a blocker no lesson left can train, and leaves one that can alone', () => {
    // l1 trains 'a'; once it is completed nothing left in the course trains 'a'
    const done = computeFrontier(basicModel(), { status: { l1: 'completed' } })
    const l2 = done.lessons.find((l) => l.slug === 'l2')!
    expect(l2.blockedBy).toEqual(['a'])
    expect(l2.untrainableBlockers).toEqual(['a'])

    // l3 is blocked directly by b (still trained by l2) but its root blocker a is gone
    const l3 = done.lessons.find((l) => l.slug === 'l3')!
    expect(l3.blockedBy).toEqual(['b'])
    expect(l3.fixFirst).toEqual(['a'])
    expect(l3.untrainableBlockers).toEqual(['a'])

    // while the lesson that trains it is still open, the same blocker is trainable
    expect(computeFrontier(basicModel(), {}).lessons[1]!.untrainableBlockers).toEqual([])
  })

  it('does not call a blocker untrainable when the locked lesson trains it itself', () => {
    const m = buildCourseModel(
      course(
        [
          ['base', []],
          ['adv', ['base']],
        ],
        [['m', [{ slug: 'both', est: 30, skills: ['base', 'adv'] }]]],
      ),
    )
    const row = computeFrontier(m, {}).lessons[0]!
    expect(row.stage).toBe('soft-locked')
    expect(row.untrainableBlockers).toEqual([])
  })

  it('reports no untrainable blocker for a lesson that is not soft-locked', () => {
    const r = computeFrontier(basicModel(), { status: { l1: 'completed' } })
    for (const row of r.lessons)
      if (row.stage !== 'soft-locked') expect(row.untrainableBlockers).toEqual([])
  })
})
