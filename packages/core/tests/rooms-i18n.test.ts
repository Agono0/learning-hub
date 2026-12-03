/**
 * The room's strings in both languages, with numbers in them.
 *
 * A count that reaches a translator as a pre-formatted string is the bug this guards: the number
 * has to arrive as a number so the catalog's placeholder is filled, and the sentence has to come
 * back with no placeholder left in it. Every count here is a placeholder for that reason.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

describe('room strings carry their numbers', () => {
  it('fills every count in English', () => {
    expect(en('rooms.host.capacityValue', { filled: 3, capacity: 5 })).toBe('3 of 5 seats taken')
    expect(en('rooms.queue.position', { position: 2, waiting: 4 })).toBe('Position 2 of 4')
    expect(en('rooms.queue.offer', { seconds: 60 })).toBe(
      'A seat is free for you and is held for 60 seconds.',
    )
    expect(en('rooms.host.capacityHint', { min: 2, max: 50 })).toBe(
      'Between 2 and 50 seats. A join past the seats waits for one instead of being dropped.',
    )
  })

  it('fills every count in Arabic and leaves no placeholder behind', () => {
    const cases: [string, Record<string, number>][] = [
      ['rooms.host.capacityValue', { filled: 3, capacity: 5 }],
      ['rooms.queue.position', { position: 2, waiting: 4 }],
      ['rooms.queue.offer', { seconds: 60 }],
      ['rooms.host.capacityHint', { min: 2, max: 50 }],
      ['rooms.queue.you', { position: 1, waiting: 3 }],
    ]
    for (const [key, params] of cases) {
      const said = ar(key, params)
      expect(said, key).not.toContain('{')
      for (const value of Object.values(params)) {
        expect(said, `${key} is missing ${value}`).toContain(String(value))
      }
      expect(said, key).not.toBe(en(key, params))
    }
  })

  it('says the room refusals in Arabic without an English placeholder or a Latin sentence', () => {
    for (const key of [
      'rooms.host.refusedFull',
      'rooms.host.refusedRemoved',
      'rooms.queue.refused',
      'rooms.frame.failed',
      'rooms.chat.muted',
      'rooms.queue.admit',
    ]) {
      const said = ar(key)
      expect(said, key).toMatch(/[\u0600-\u06FF]/)
      expect(said, key).not.toContain('{')
      expect(said, key).not.toBe(en(key))
    }
  })
})
