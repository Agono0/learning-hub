import { describe, expect, it } from 'vitest'

import {
  EVENT_NAME_PATTERN,
  EVENT_REGISTRY,
  FREE_TEXT_FIELD_NAMES,
  normalizeName,
  recordEvent,
  registryProblems,
} from '../src/observability/events'

const AT = '2026-12-01T12:00:00.000Z'

describe('REL-2301 an event has a name, a time and a shape', () => {
  it('follows the name pattern for every registered event', () => {
    for (const entry of EVENT_REGISTRY) expect(EVENT_NAME_PATTERN.test(entry.name)).toBe(true)
    expect(registryProblems()).toEqual([])
  })

  it('refuses two names that differ only by case or punctuation', () => {
    expect(normalizeName('review.card.graded')).toBe(normalizeName('Review-Card.Graded'))
    const problems = registryProblems([
      { name: 'review.card.graded', fields: [], meaning: 'one' },
      { name: 'review.card.graded', fields: [], meaning: 'two' },
    ])
    expect(problems.map((problem) => problem.problem)).toContain('name-collision')
  })

  it('refuses a name that is not in the pattern', () => {
    expect(
      registryProblems([{ name: 'ReviewCardGraded', fields: [], meaning: 'x' }])[0]!.problem,
    ).toBe('bad-name')
  })

  it('carries exactly the fields its entry lists', () => {
    const event = recordEvent({
      name: 'notification.delivery.decided',
      at: AT,
      fields: { deliveryId: 'd1', reason: 'quiet-hours', channel: 'push' },
    })
    expect(event.at).toBe(AT)
    expect(Object.keys(event.fields).sort()).toEqual(['channel', 'deliveryId', 'reason'])
  })

  it('refuses an extra field, a missing field and an unregistered name', () => {
    expect(() =>
      recordEvent({
        name: 'notification.delivery.decided',
        at: AT,
        fields: { deliveryId: 'd1', reason: 'quiet-hours', channel: 'push', extra: 1 },
      }),
    ).toThrow()
    expect(() =>
      recordEvent({ name: 'notification.delivery.decided', at: AT, fields: { deliveryId: 'd1' } }),
    ).toThrow()
    expect(() => recordEvent({ name: 'nothing.here.recorded', at: AT, fields: {} })).toThrow()
  })

  it('records no content and no personal identifier', () => {
    const event = recordEvent({
      name: 'search.results.counted',
      at: AT,
      fields: { filters: 'deck:biology', resultCount: 12 },
    })
    const serialized = JSON.stringify(event)
    expect(serialized).not.toContain('photosynthesis')
    expect(serialized).not.toContain('@')
  })

  it('refuses a free-text field name unless it is a count', () => {
    const problems = registryProblems([
      {
        name: 'note.body.saved',
        fields: [{ name: 'body', kind: 'enum' }],
        meaning: 'x',
      },
    ])
    expect(problems.map((problem) => problem.problem)).toContain('free-text-field')
    expect(FREE_TEXT_FIELD_NAMES).toContain('body')
  })
})
