/** Learner placement rules (spec 20.7, LMS-081): the draw, the placement, the retake, the order. */
import { describe, expect, it } from 'vitest'
import {
  PLACEMENT_MAX_ITEMS,
  PLACEMENT_RETAKE_DAYS,
  eligiblePlacementItems,
  examEligible,
  placeLearner,
  placeOutline,
  placementCompletedEvent,
  placementMinutes,
  placementRetake,
  publicPlacementItem,
  scheduleOrder,
  selectPlacementItems,
  type BankItem,
  type CourseOutline,
} from '../src/courses'

const UNITS = ['basics', 'loops', 'functions', 'recursion']
const DAY = 86_400_000

function item(key: string, unit: string | null, over: Record<string, unknown> = {}): BankItem {
  return {
    key,
    position: Number(key.replace(/\D/g, '')) || 0,
    exercise: {
      type: 'mcq',
      prompt: `Question ${key}`,
      options: ['a', 'b', 'c'],
      answer: 1,
      explanation: 'because',
      hint: 'think',
      ...(unit ? { placementUnit: unit } : {}),
      ...over,
    },
  }
}

describe('which items join the check', () => {
  it('takes only items tagged with a unit this course has, of a type that can be graded', () => {
    const items = [
      item('q-001', 'basics'),
      item('q-002', null),
      item('q-003', 'unknown-unit'),
      item('q-004', 'loops', { type: 'code' }),
      item('q-005', 'loops', { type: 'truefalse' }),
    ]
    expect(eligiblePlacementItems(items, UNITS).map((i) => i.key)).toEqual(['q-001', 'q-005'])
  })

  it('keeps placement items out of the graded exam of the same course (rule 7)', () => {
    const items = [item('q-001', 'basics'), item('q-002', null)]
    expect(examEligible(items).map((i) => i.key)).toEqual(['q-002'])
  })
})

describe('the draw', () => {
  const many = UNITS.flatMap((u, ui) =>
    Array.from({ length: 6 }, (_, n) => item(`q-${ui * 10 + n + 1}`, u)),
  )

  it('is at most 15 items and stated as under 10 minutes (rule 2)', () => {
    const drawn = selectPlacementItems(many, UNITS)
    expect(drawn.length).toBe(PLACEMENT_MAX_ITEMS)
    expect(placementMinutes(drawn.length)).toBeLessThan(10)
    expect(selectPlacementItems(many, UNITS, 99).length).toBe(PLACEMENT_MAX_ITEMS)
  })

  it('touches every unit before it takes a second item from one, and reads in course order', () => {
    const drawn = selectPlacementItems(many, UNITS, 4)
    expect(drawn.map((i) => i.exercise.placementUnit)).toEqual(UNITS)
  })

  it('draws the same items on every call', () => {
    expect(selectPlacementItems(many, UNITS).map((i) => i.key)).toEqual(
      selectPlacementItems([...many].reverse(), UNITS).map((i) => i.key),
    )
  })

  it('draws fewer when the bank has fewer, and nothing when it has none', () => {
    expect(selectPlacementItems([item('q-001', 'loops')], UNITS)).toHaveLength(1)
    expect(selectPlacementItems([], UNITS)).toEqual([])
  })
})

describe('what the learner is shown', () => {
  it('carries the prompt and the options and none of the answer, explanation or hint', () => {
    const shown = publicPlacementItem(item('q-001', 'basics'))!
    expect(shown).toEqual({
      key: 'q-001',
      type: 'mcq',
      prompt: 'Question q-001',
      options: ['a', 'b', 'c'],
    })
    expect(JSON.stringify(shown)).not.toMatch(/answer|because|think|placementUnit/)
  })

  it('shows a true or false item with no options and no answer', () => {
    const shown = publicPlacementItem(item('q-002', 'basics', { type: 'truefalse', answer: true }))!
    expect(shown.options).toEqual([])
    expect(shown).not.toHaveProperty('answer')
  })

  it('shows nothing for a type it cannot grade', () => {
    expect(publicPlacementItem(item('q-003', 'basics', { type: 'code' }))).toBeNull()
  })
})

describe('placing the learner at a unit (rule 3)', () => {
  const ans = (unit: string, scores: number[]) => scores.map((score) => ({ unit, score }))

  it('places at the first unit that was not shown', () => {
    const out = placeLearner(UNITS, [
      ...ans('basics', [1, 1]),
      ...ans('loops', [1, 0]),
      ...ans('functions', [0, 0]),
    ])!
    expect(out.placedUnit).toBe('loops')
    expect(out.rightCount).toBe(3)
    expect(out.itemCount).toBe(6)
  })

  it('places at the first unit when the first is not shown', () => {
    expect(placeLearner(UNITS, ans('basics', [0, 0, 1]))!.placedUnit).toBe('basics')
  })

  it('places after the last tested unit when every tested unit was shown', () => {
    expect(placeLearner(UNITS, [...ans('basics', [1]), ...ans('loops', [1, 1])])!.placedUnit).toBe(
      'functions',
    )
  })

  it('stays on the last unit when nothing follows it', () => {
    expect(placeLearner(UNITS, ans('recursion', [1, 1]))!.placedUnit).toBe('recursion')
  })

  it('skips a unit the check had no items for and does not count it as shown or failed', () => {
    const out = placeLearner(UNITS, [...ans('basics', [1]), ...ans('functions', [0])])!
    expect(out.placedUnit).toBe('functions')
    expect(out.perUnit.map((u) => u.unit)).toEqual(['basics', 'functions'])
  })

  it('counts an item right only at full score', () => {
    expect(placeLearner(UNITS, ans('basics', [0.5, 0.75]))!.rightCount).toBe(0)
  })

  it('places nobody on an empty submission', () => {
    expect(placeLearner(UNITS, [])).toBeNull()
    expect(placeLearner([], ans('basics', [1]))).toBeNull()
  })

  it('carries no mark: the outcome has counts and a unit and nothing else', () => {
    const out = placeLearner(UNITS, ans('basics', [1, 0]))!
    expect(Object.keys(out).sort()).toEqual(['itemCount', 'perUnit', 'placedUnit', 'rightCount'])
  })
})

describe('the retake (rule 5)', () => {
  it('is open before any check', () => {
    expect(placementRetake(null, 1_000)).toEqual({ allowed: true, opensAt: null })
  })

  it('opens exactly 7 days after the latest check', () => {
    const at = 5 * DAY
    expect(PLACEMENT_RETAKE_DAYS).toBe(7)
    expect(placementRetake(at, at + 7 * DAY - 1)).toEqual({ allowed: false, opensAt: at + 7 * DAY })
    expect(placementRetake(at, at + 7 * DAY)).toEqual({ allowed: true, opensAt: null })
  })
})

describe('what the plan schedules first (rule 6)', () => {
  it('starts at the placed unit and keeps every unit once', () => {
    expect(scheduleOrder(UNITS, 'functions')).toEqual(['functions', 'recursion', 'basics', 'loops'])
  })

  it('leaves the course order alone for a first-unit placement, no placement or an unknown unit', () => {
    expect(scheduleOrder(UNITS, 'basics')).toEqual(UNITS)
    expect(scheduleOrder(UNITS, null)).toEqual(UNITS)
    expect(scheduleOrder(UNITS, 'gone')).toEqual(UNITS)
  })
})

describe('the outline the plan reads (rule 6)', () => {
  const mod = (id: number, position: number) => ({
    id,
    position,
    title: `Unit ${id}`,
    lessonCount: 1,
    cardCount: 0,
    estMinutes: 20,
    lessons: [
      {
        id: id * 10,
        position,
        title: `Lesson ${id}`,
        type: 'concept',
        objective: null,
        estMinutes: 20,
        cardCount: 0,
        locked: false,
        status: 'not_started' as const,
      },
    ],
  })
  const outline: CourseOutline = {
    title: 'C',
    moduleCount: 4,
    lessonCount: 4,
    cardCount: 0,
    estMinutes: 80,
    modules: [mod(1, 1), mod(2, 2), mod(3, 3), mod(4, 4)],
  }

  it('puts the placed module first, then the later ones, then the earlier ones', () => {
    const out = placeOutline(outline, 3)
    expect(out.modules.map((m) => m.id)).toEqual([3, 4, 1, 2])
  })

  it('drops and locks nothing, and keeps every lesson at its own course position', () => {
    const out = placeOutline(outline, 3)
    expect(out.modules.flatMap((m) => m.lessons.map((l) => l.id)).sort()).toEqual([10, 20, 30, 40])
    expect(out.modules.flatMap((m) => m.lessons.map((l) => l.locked))).toEqual([
      false,
      false,
      false,
      false,
    ])
    expect(out.modules[0]!.lessons[0]!.position).toBe(3)
    expect(outline.modules.map((m) => m.id)).toEqual([1, 2, 3, 4])
  })

  it('leaves the outline alone with no placement, a first-module placement or an unknown module', () => {
    expect(placeOutline(outline, null)).toBe(outline)
    expect(placeOutline(outline, 1)).toBe(outline)
    expect(placeOutline(outline, 99)).toBe(outline)
  })
})

describe('the event a finished check emits', () => {
  it('carries the course and two counts and nothing else', () => {
    const event = placementCompletedEvent({
      courseId: 7,
      correctCount: 3,
      itemCount: 5,
      at: 1_800_000_000_000,
    })
    expect(event.name).toBe('placement.check.completed')
    expect(event.fields).toEqual({ courseId: '7', correctCount: 3, itemCount: 5 })
    expect(event.at).toBe('2027-01-15T08:00:00.000Z')
  })

  it('has a name the event registry accepts', () => {
    expect(
      placementCompletedEvent({ courseId: 1, correctCount: 0, itemCount: 1, at: 0 }).name,
    ).toMatch(/^[a-z][a-z0-9]*(\.[a-z][a-z0-9-]*){2}$/)
  })
})
