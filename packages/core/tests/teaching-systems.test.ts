import { describe, expect, it } from 'vitest'
import { buildSession, type SessionRow } from '../src/review'
import {
  DEFAULT_TEACHING_CONFIG,
  REJECTED_APPROACHES,
  TEACHING_CONFIG_FIELDS,
  TEACHING_SYSTEMS,
  describeResolution,
  mergeTeachingConfig,
  newItemDose,
  resolveOrder,
  resolveTeachingConfig,
  shapeTeachingSession,
  teachingConfigValues,
  teachingSystemById,
} from '../src/teaching-systems'

const DAY = 86_400_000
const NOW = new Date('2026-12-05T09:00:00.000Z')
const iso = (daysFromNow: number) => new Date(NOW.getTime() + daysFromNow * DAY).toISOString()

function row(over: Partial<SessionRow> & { id: number }): SessionRow {
  return {
    deckId: 1,
    due: iso(-1),
    state: 2,
    reps: 3,
    stability: 4,
    suspended: false,
    buryUntil: null,
    recentRevlog: null,
    ...over,
  }
}

describe('resolveTeachingConfig', () => {
  it('is the app default when no layer sets anything', () => {
    const resolved = resolveTeachingConfig({})
    for (const field of TEACHING_CONFIG_FIELDS) {
      expect(resolved.config[field].layer).toBe('default')
      expect(resolved.config[field].value).toBe(DEFAULT_TEACHING_CONFIG[field])
    }
    expect(resolved.systemId).toBeNull()
  })

  it('lets a course system set fields, and names the system as the source', () => {
    const system = teachingSystemById('blocked')!
    const resolved = resolveTeachingConfig({ systemId: system.id, system })
    expect(resolved.config.order.value).toBe('blocked')
    expect(resolved.config.order.layer).toBe('system')
    expect(resolved.config.order.detail).toContain('Blocked practice')
    // Fields the system sets to the app's own value take no credit: nothing changed.
    expect(resolved.config.sessionLimit.layer).toBe('default')
    expect(resolved.config.recognitionAllowed.layer).toBe('default')
  })

  it('resolves course over system, profile over course, and the learner over all of them', () => {
    const system = teachingSystemById('recall-formats')!
    const resolved = resolveTeachingConfig({
      systemId: system.id,
      system,
      course: { title: 'Algebra', patch: { sessionLimit: 30, order: 'blocked' } },
      profile: { label: 'Attention & initiation', patch: { sessionLimit: 12 } },
      override: { patch: { sessionLimit: 8 } },
    })
    expect(resolved.config.order.value).toBe('blocked')
    expect(resolved.config.order.layer).toBe('course')
    expect(resolved.config.sessionLimit.value).toBe(8)
    expect(resolved.config.sessionLimit.layer).toBe('override')
    // The system's own choice survives both, because neither layer named it.
    expect(resolved.config.recognitionAllowed.value).toBe(false)
    expect(resolved.config.recognitionAllowed.layer).toBe('system')
  })

  it('puts the profile above the course, so a course cannot stretch an ADHD learner session', () => {
    const resolved = resolveTeachingConfig({
      course: { patch: { sessionLimit: 55 } },
      profile: { label: 'Attention & initiation', patch: { sessionLimit: 12 } },
    })
    expect(resolved.config.sessionLimit.value).toBe(12)
    expect(resolved.config.sessionLimit.layer).toBe('profile')
  })

  it('reports an unknown system id without guessing a system', () => {
    const resolved = resolveTeachingConfig({ systemId: 'invented-pedagogy' })
    expect(resolved.systemId).toBe('invented-pedagogy')
    expect(resolved.systemLabel).toBeNull()
    expect(resolved.config.order.layer).toBe('default')
  })

  it('describes only the fields a layer actually set, naming the layer', () => {
    const system = teachingSystemById('blocked')!
    const lines = describeResolution(resolveTeachingConfig({ systemId: system.id, system }))
    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('session order blocked')
    expect(lines[0]).toContain("the course's teaching system")
  })
})

describe('mergeTeachingConfig', () => {
  it('accepts a valid patch and refuses an unknown field by name', () => {
    expect(mergeTeachingConfig(DEFAULT_TEACHING_CONFIG, { sessionLimit: 30 }).ok).toBe(true)
    const bad = mergeTeachingConfig(DEFAULT_TEACHING_CONFIG, { sesionLimit: 30 })
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.field).toBe('sesionLimit')
  })

  it('refuses a session limit outside what the queue can serve', () => {
    expect(mergeTeachingConfig(DEFAULT_TEACHING_CONFIG, { sessionLimit: 500 }).ok).toBe(false)
  })
})

describe('resolveOrder', () => {
  it('follows the material, because the evidence reverses for word lists', () => {
    expect(resolveOrder('auto', 'words')).toBe('blocked')
    expect(resolveOrder('auto', 'problems')).toBe('interleaved')
    expect(resolveOrder('auto', null)).toBe('interleaved')
    // An explicit choice is never overridden by the material.
    expect(resolveOrder('interleaved', 'words')).toBe('interleaved')
    expect(resolveOrder('blocked', 'problems')).toBe('blocked')
  })
})

describe('newItemDose', () => {
  it('is the cap itself under the fixed policy', () => {
    expect(newItemDose({ policy: 'fixed', base: 10, target: 0.85, accuracy: 0.4 })).toBe(10)
  })

  it('shrinks the dose when recent accuracy is under target, and never below a quarter', () => {
    const atTarget = newItemDose({
      policy: 'target-accuracy',
      base: 20,
      target: 0.85,
      accuracy: 0.9,
    })
    const below = newItemDose({ policy: 'target-accuracy', base: 20, target: 0.85, accuracy: 0.5 })
    const floor = newItemDose({ policy: 'target-accuracy', base: 20, target: 0.85, accuracy: 0 })
    expect(atTarget).toBe(20)
    expect(below).toBe(12)
    expect(floor).toBe(5)
  })

  it('uses the whole cap when nothing has been measured yet', () => {
    expect(newItemDose({ policy: 'target-accuracy', base: 20, target: 0.85, accuracy: null })).toBe(
      20,
    )
  })
})

describe('shapeTeachingSession — two courses, one card set, different sessions', () => {
  // Six never-seen cards and six due reviews, spread over two decks.
  const rows: SessionRow[] = [
    row({ id: 1, deckId: 1, state: 0, reps: 0, stability: 0 }),
    row({ id: 2, deckId: 2, state: 0, reps: 0, stability: 0 }),
    row({ id: 3, deckId: 1, due: iso(-3) }),
    row({ id: 4, deckId: 2, due: iso(-3) }),
    row({ id: 5, deckId: 1, state: 0, reps: 0, stability: 0 }),
    row({ id: 6, deckId: 2, state: 0, reps: 0, stability: 0 }),
    row({ id: 7, deckId: 1, due: iso(-2) }),
    row({ id: 8, deckId: 2, due: iso(-2) }),
    row({ id: 9, deckId: 1, state: 0, reps: 0, stability: 0 }),
    row({ id: 10, deckId: 2, state: 0, reps: 0, stability: 0 }),
    row({ id: 11, deckId: 1, due: iso(-1) }),
    row({ id: 12, deckId: 2, due: iso(-1) }),
  ]

  const queue = buildSession({ rows, limit: 100, asOf: NOW })
  const decksOf = (rs: SessionRow[]) => rs.map((r) => r.deckId)

  it('the queue interleaves; blocked groups the same cards back into deck blocks', () => {
    const blocked = shapeTeachingSession({
      rows: queue,
      resolution: resolveTeachingConfig({
        systemId: 'blocked',
        system: teachingSystemById('blocked'),
      }),
    })
    const interleaved = shapeTeachingSession({ rows: queue, resolution: resolveTeachingConfig({}) })

    expect(decksOf(interleaved.rows).slice(0, 6)).toEqual([1, 2, 1, 2, 1, 2])
    expect(decksOf(blocked.rows).slice(0, 6)).toEqual([1, 1, 1, 1, 1, 1])
    expect(blocked.rows.map((r) => r.id).sort((a, b) => a - b)).toEqual(
      interleaved.rows.map((r) => r.id).sort((a, b) => a - b),
    )
    expect(blocked.shape.order).toBe('blocked')
    expect(interleaved.shape.order).toBe('interleaved')
  })

  it('states the session size and trims a caller that hands over more', () => {
    const shaped = shapeTeachingSession({
      rows: queue,
      resolution: resolveTeachingConfig({ profile: { patch: { sessionLimit: 6 } } }),
    })
    expect(shaped.rows).toHaveLength(6)
    expect(shaped.shape.sessionLimit).toBe(6)
    expect(shaped.shape.served).toBe(6)
  })

  it('caps never-seen cards and reports what it held back', () => {
    const shaped = shapeTeachingSession({
      rows: queue,
      resolution: resolveTeachingConfig({
        profile: { label: 'Attention & initiation', patch: { newItemsPerSession: 2 } },
      }),
    })
    expect(shaped.shape.newCards).toBe(2)
    expect(shaped.shape.newHeldBack).toBe(4)
    expect(shaped.shape.reviewCards).toBe(queue.length - 6)
  })

  it('serves fewer new cards to a learner under target, in the same session size', () => {
    const weak = shapeTeachingSession({
      rows: queue,
      resolution: resolveTeachingConfig({
        systemId: 'adaptive-new-dose',
        system: teachingSystemById('adaptive-new-dose'),
      }),
      recentAccuracy: 0.5,
    })
    const strong = shapeTeachingSession({
      rows: queue,
      resolution: resolveTeachingConfig({
        systemId: 'adaptive-new-dose',
        system: teachingSystemById('adaptive-new-dose'),
      }),
      recentAccuracy: 0.95,
    })
    expect(weak.shape.newItemDose).toBe(12)
    expect(weak.shape.newCards).toBe(6)
    expect(strong.shape.newCards).toBe(6)
    // The weak session holds back new cards once the dose is spent; the strong one does not.
    expect(weak.shape.newHeldBack).toBe(0)
    const tight = shapeTeachingSession({
      rows: queue,
      resolution: resolveTeachingConfig({
        systemId: 'adaptive-new-dose',
        system: teachingSystemById('adaptive-new-dose'),
        course: { patch: { newItemsPerSession: 6 } },
      }),
      recentAccuracy: 0.5,
    })
    expect(tight.shape.newItemDose).toBe(4)
    expect(tight.shape.newCards).toBe(4)
    expect(tight.shape.newHeldBack).toBe(2)
  })

  it('carries the recognition decision the route filters on', () => {
    const recallOnly = shapeTeachingSession({
      rows: queue,
      resolution: resolveTeachingConfig({
        systemId: 'recall-formats',
        system: teachingSystemById('recall-formats'),
      }),
    })
    expect(recallOnly.shape.recognitionAllowed).toBe(false)
    expect(teachingConfigValues(resolveTeachingConfig({})).recognitionAllowed).toBe(true)
  })

  it('groups a course session by lesson when the caller can key lessons', () => {
    const lessonOf = (r: SessionRow) => (r.deckId === 1 ? 'lesson-a' : 'lesson-b')
    const blocked = shapeTeachingSession({
      rows: queue,
      courseSession: true,
      resolution: resolveTeachingConfig({
        systemId: 'blocked',
        system: teachingSystemById('blocked'),
      }),
      interleavers: { lessonKey: lessonOf },
    })
    expect(blocked.rows.map(lessonOf).slice(0, 6)).toEqual([
      'lesson-a',
      'lesson-a',
      'lesson-a',
      'lesson-a',
      'lesson-a',
      'lesson-a',
    ])
  })

  it('runs the caller’s lesson interleaver for a course session under the default order', () => {
    const reverse = (rs: SessionRow[]) => [...rs].reverse()
    const shaped = shapeTeachingSession({
      rows: queue,
      courseSession: true,
      resolution: resolveTeachingConfig({}),
      interleavers: { lessons: reverse },
    })
    expect(shaped.rows.map((r) => r.id)).toEqual(queue.map((r) => r.id).reverse())
  })
})

describe('the systems that are offered', () => {
  it('every offered system changes at least one field from the app default', () => {
    for (const system of TEACHING_SYSTEMS) {
      const changed = TEACHING_CONFIG_FIELDS.filter(
        (field) => system.config[field] !== DEFAULT_TEACHING_CONFIG[field],
      )
      expect(changed.length, `${system.id} changes nothing`).toBeGreaterThan(0)
    }
  })

  it('every offered system names its evidence, its caveat where it has one, and its mechanism', () => {
    for (const system of TEACHING_SYSTEMS) {
      expect(system.evidence.length).toBeGreaterThan(20)
      expect(system.changes.length).toBeGreaterThan(20)
      expect(typeof system.caveat === 'string' || system.caveat === null).toBe(true)
    }
  })

  it('records every rejected approach with a reason, so nobody re-adds it as a label', () => {
    expect(REJECTED_APPROACHES.length).toBeGreaterThan(0)
    for (const rejected of REJECTED_APPROACHES) {
      expect(rejected.reason.length).toBeGreaterThan(40)
      expect(TEACHING_SYSTEMS.some((system) => system.id === rejected.id)).toBe(false)
    }
  })
})
