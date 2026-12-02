/** Banks shared between courses (LMS-210): pins, the pre-save reach list, awarded marks, removal. */
import { describe, expect, it } from 'vitest'
import {
  changesMarks,
  itemAtVersion,
  itemEditDecision,
  itemRemovalDecision,
  liveAttempts,
  markFields,
  nextItemKey,
  nextVersion,
  pinState,
  reachList,
  type BankItem,
  type CoursePin,
} from '../src/courses/question-bank'

const mcq = (answer: number, prompt = 'Which one?') => ({
  type: 'mcq',
  prompt,
  options: ['a', 'b', 'c'],
  answer,
  explanation: 'because',
})

const pin = (
  courseId: string,
  title: string,
  pinnedVersion: number,
  attempts: number,
): CoursePin => ({
  courseId,
  courseTitle: title,
  pinnedVersion,
  attempts,
})

describe('versions and keys', () => {
  it('moves a version forward by one, never back', () => {
    expect(nextVersion(1)).toBe(2)
    expect(nextVersion(7)).toBe(8)
    expect(nextVersion(0)).toBe(2)
  })

  it('hands out the next free key and never reuses one', () => {
    expect(nextItemKey([])).toBe('q-001')
    expect(nextItemKey(['q-001', 'q-002'])).toBe('q-003')
    // A key freed by an archived item stays taken: a pin may still hold that item under it.
    expect(nextItemKey(['q-001', 'q-003'])).toBe('q-004')
  })
})

describe('what an edit touches', () => {
  it('counts wording as wording and everything else as a mark', () => {
    expect(changesMarks(mcq(1), { ...mcq(1), prompt: 'Pick one', explanation: 'new' })).toBe(false)
    expect(changesMarks(mcq(1), { ...mcq(1), hint: 'think' })).toBe(false)
    expect(changesMarks(mcq(1), mcq(2))).toBe(true)
    expect(changesMarks(mcq(1), { ...mcq(1), options: ['a', 'b', 'd'] })).toBe(true)
  })

  it('reads the mark fields in a stable order', () => {
    expect(Object.keys(markFields(mcq(1)))).toEqual(['answer', 'options', 'type'])
  })
})

describe('the pre-save reach list', () => {
  it('says which courses are current and which are behind, with their live attempts', () => {
    const lines = reachList(
      [pin('2', 'Zeta', 3, 4), pin('1', 'Alpha', 4, 0), pin('3', 'Beta', 2, 9)],
      4,
    )
    expect(lines.map((l) => l.courseTitle)).toEqual(['Alpha', 'Beta', 'Zeta'])
    expect(lines.map((l) => l.state)).toEqual(['current', 'behind', 'behind'])
    expect(liveAttempts(lines)).toBe(13)
  })

  it('treats a pin ahead of the bank as current, never behind', () => {
    expect(pinState(5, 4)).toBe('current')
    expect(pinState(4, 4)).toBe('current')
    expect(pinState(3, 4)).toBe('behind')
  })
})

describe('an edit against awarded marks (rule 3)', () => {
  it('is refused when a course already graded attempts from what it pinned', () => {
    const decision = itemEditDecision({
      before: mcq(1),
      after: mcq(2),
      pins: [pin('1', 'Alpha', 3, 5), pin('2', 'Beta', 3, 0)],
      bankVersion: 4,
    })
    expect(decision.refusal).toEqual({
      code: 'marks_awarded',
      courses: [{ courseId: '1', courseTitle: 'Alpha', attempts: 5 }],
    })
    expect(decision.reach).toHaveLength(2)
  })

  it('is allowed when the change is wording only, even with attempts taken', () => {
    const decision = itemEditDecision({
      before: mcq(1),
      after: { ...mcq(1), prompt: 'Which is right?' },
      pins: [pin('1', 'Alpha', 3, 5)],
      bankVersion: 4,
    })
    expect(decision.refusal).toBeNull()
    expect(decision.changesMarks).toBe(false)
  })

  it('is allowed when no course has taken an attempt yet', () => {
    const decision = itemEditDecision({
      before: mcq(1),
      after: mcq(3),
      pins: [pin('1', 'Alpha', 3, 0)],
      bankVersion: 4,
    })
    expect(decision.refusal).toBeNull()
    expect(decision.changesMarks).toBe(true)
  })
})

describe('removing an item (rule 5)', () => {
  const item = (key: string): BankItem => ({ key, exercise: mcq(1), position: 0 })

  it('is refused while a pinned snapshot still holds it, and lists those courses', () => {
    const decision = itemRemovalDecision(
      [
        { courseId: '1', courseTitle: 'Alpha', snapshot: [item('q-001')] },
        { courseId: '2', courseTitle: 'Beta', snapshot: [item('q-002')] },
      ],
      'q-001',
    )
    expect(decision.refusal).toEqual({
      code: 'referenced',
      courses: [{ courseId: '1', courseTitle: 'Alpha' }],
    })
  })

  it('is allowed when no pin holds it', () => {
    const decision = itemRemovalDecision(
      [{ courseId: '2', courseTitle: 'Beta', snapshot: [item('q-002')] }],
      'q-001',
    )
    expect(decision.refusal).toBeNull()
  })
})

describe('a pinned snapshot', () => {
  it('returns the item as that version held it, or null when it never had it', () => {
    const snapshot = [{ key: 'q-001', exercise: mcq(1), position: 0 }]
    expect(itemAtVersion(snapshot, 'q-001')?.exercise.answer).toBe(1)
    expect(itemAtVersion(snapshot, 'q-009')).toBeNull()
  })
})
