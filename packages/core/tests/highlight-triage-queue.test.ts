/**
 * The highlight triage queue (spec 18.03, ANN-006).
 *
 * The cases are the ones that would lose a person's place: a duplicate id shown twice, an empty highlight
 * in front of them, a skip counted as a decision, and going back.
 */
import { describe, it, expect } from 'vitest'
import {
  MAX_TRIAGE_QUEUE,
  applyDecision,
  buildTriageQueue,
  currentItem,
  isFinished,
  keyToAction,
  stepBack,
  triageProgress,
} from '../src/reading/triage-queue'

const item = (id: number, text = `highlight ${id}`) => ({ id, text, sourceTitle: null })

describe('buildTriageQueue', () => {
  it('keeps the order it was given', () => {
    expect(buildTriageQueue([item(3), item(1), item(2)]).map((i) => i.id)).toEqual([3, 1, 2])
  })

  it('drops a duplicate id, because the same highlight is one decision', () => {
    expect(buildTriageQueue([item(1), item(2), item(1)]).map((i) => i.id)).toEqual([1, 2])
  })

  it('drops a highlight with no text: there is nothing to decide about', () => {
    expect(buildTriageQueue([item(1, '  '), item(2)]).map((i) => i.id)).toEqual([2])
  })

  it('caps the sitting', () => {
    const many = Array.from({ length: MAX_TRIAGE_QUEUE + 10 }, (_, i) => item(i + 1))
    expect(buildTriageQueue(many)).toHaveLength(MAX_TRIAGE_QUEUE)
  })

  it('drops an id that is not a whole number', () => {
    expect(buildTriageQueue([{ id: 0, text: 'x' }, item(2)]).map((i) => i.id)).toEqual([2])
  })
})

describe('currentItem and isFinished', () => {
  it('shows the item at the index, and nothing past the end', () => {
    const queue = buildTriageQueue([item(1), item(2)])
    expect(currentItem(queue, 0)?.id).toBe(1)
    expect(currentItem(queue, 2)).toBeNull()
    expect(isFinished(queue, 2)).toBe(true)
    expect(isFinished(queue, 1)).toBe(false)
  })
})

describe('applyDecision', () => {
  const queue = buildTriageQueue([item(1), item(2), item(3)])

  it('counts a keep as a decision and moves on', () => {
    expect(applyDecision(queue, 0, 0, 'keep')).toEqual({ index: 1, decided: 1 })
  })

  it('counts a discard as a decision', () => {
    expect(applyDecision(queue, 1, 1, 'discard')).toEqual({ index: 2, decided: 2 })
  })

  it('does not count a skip, because the person chose not to decide', () => {
    expect(applyDecision(queue, 0, 0, 'skip')).toEqual({ index: 1, decided: 0 })
  })

  it('stops at the end of the queue rather than running past it', () => {
    expect(applyDecision(queue, 2, 2, 'keep')).toEqual({ index: 3, decided: 3 })
    expect(applyDecision(queue, 3, 3, 'keep')).toEqual({ index: 3, decided: 4 })
  })
})

describe('triageProgress', () => {
  it('reports position, remaining and a percentage from decisions', () => {
    const queue = buildTriageQueue([item(1), item(2), item(3), item(4)])
    expect(triageProgress(queue, 1, 1)).toEqual({
      position: 2,
      total: 4,
      remaining: 3,
      percent: 25,
    })
  })

  it('is empty and calm for an empty queue', () => {
    expect(triageProgress([], 0, 0)).toEqual({ position: 0, total: 0, remaining: 0, percent: 0 })
  })

  it('never claims more than everything is decided', () => {
    const queue = buildTriageQueue([item(1), item(2)])
    expect(triageProgress(queue, 5, 9).percent).toBe(100)
  })
})

describe('stepBack', () => {
  it('goes back one, and stops at the first', () => {
    const queue = buildTriageQueue([item(1), item(2)])
    expect(stepBack(queue, 2)).toBe(1)
    expect(stepBack(queue, 0)).toBe(0)
  })
})

describe('keyToAction', () => {
  it('maps one letter per decision, in either case', () => {
    expect(keyToAction('k')).toBe('keep')
    expect(keyToAction('K')).toBe('keep')
    expect(keyToAction('d')).toBe('discard')
    expect(keyToAction('s')).toBe('skip')
  })

  it('maps backspace and the left arrow to back', () => {
    expect(keyToAction('Backspace')).toBe('back')
    expect(keyToAction('ArrowLeft')).toBe('back')
  })

  it('ignores every other key, so typing in a note is not a decision', () => {
    expect(keyToAction('a')).toBeNull()
    expect(keyToAction('Enter')).toBeNull()
  })
})
