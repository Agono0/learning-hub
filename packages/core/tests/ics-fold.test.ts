/**
 * The one folding rule (RFC 5545 section 3.1), as octets rather than characters: an Arabic title
 * folds at a different place than an English one of the same character count, and no line may carry
 * more than 75 UTF-8 bytes, because a client that refuses an over-length line refuses the file.
 */
import { describe, expect, it } from 'vitest'
import { icsFoldLine, toICS } from '../src/ics'
import { buildPlanIcs } from '../src/planner/ics'

const bytes = (s: string) => new TextEncoder().encode(s).length
const unfold = (folded: string) =>
  folded
    .split('\r\n')
    .map((l, i) => (i === 0 ? l : l.replace(/^ /, '')))
    .join('')
const parts = (folded: string) => folded.split('\r\n')

describe('icsFoldLine', () => {
  it('leaves a line at or under 75 octets alone', () => {
    const line = `SUMMARY:${'a'.repeat(67)}`
    expect(bytes(line)).toBe(75)
    expect(icsFoldLine(line)).toBe(line)
    const over = `SUMMARY:${'a'.repeat(68)}`
    expect(parts(icsFoldLine(over))).toHaveLength(2)
  })

  it('folds Arabic by octets, not by characters', () => {
    // Each Arabic letter is two octets. 60 of them plus the prefix is 68 characters but 128 octets,
    // so a character-counted fold would leave this on one 68-character line: a malformed file.
    const arabic = 'م'.repeat(60)
    const line = `SUMMARY:${arabic}`
    expect([...line].length).toBeLessThan(75)
    expect(bytes(line)).toBeGreaterThan(75)
    const folded = icsFoldLine(line)
    const lines = parts(folded)
    expect(lines.length).toBeGreaterThan(1)
    for (const l of lines) expect(bytes(l)).toBeLessThanOrEqual(75)
    expect(unfold(folded)).toBe(line)
  })

  it('never splits a code point, and keeps every continuation within 74 octets plus its space', () => {
    const mixed = `SUMMARY:مراجعة الإحصاء ${'x'.repeat(40)} ${'م'.repeat(30)} — chapter 3`
    const lines = parts(icsFoldLine(mixed))
    for (const l of lines) expect(bytes(l)).toBeLessThanOrEqual(75)
    for (const l of lines) expect(Buffer.from(l, 'utf8').toString('utf8')).toBe(l)
    expect(unfold(lines.join('\r\n'))).toBe(mixed)
  })

  it('restores an original space that lands next to a fold', () => {
    const line = `SUMMARY:${'word '.repeat(30)}end`
    const folded = icsFoldLine(line)
    expect(parts(folded).length).toBeGreaterThan(1)
    expect(unfold(folded)).toBe(line)
  })

  it('writes every line of a calendar with an Arabic title at 75 octets or less', () => {
    const ics = toICS(
      [
        {
          date: '2026-12-07',
          title: `مراجعة الإحصاء ${'ب'.repeat(40)}`,
          description: 'ع'.repeat(60),
        },
      ],
      'Learning HUB',
    )
    const lines = ics.split('\r\n').filter(Boolean)
    expect(lines.length).toBeGreaterThan(6)
    for (const l of lines) expect(bytes(l)).toBeLessThanOrEqual(75)
    expect(ics).toContain('BEGIN:VCALENDAR')
  })

  it('the plan writer uses the same rule, so an Arabic block title folds by octets too', () => {
    const built = buildPlanIcs({
      items: [
        {
          id: 'b1',
          kind: 'block',
          title: `مراجعة الإحصاء ${'ب'.repeat(40)}`,
          day: '2026-12-07',
          startMinute: 540,
          minutes: 60,
        },
      ],
      zone: 'Africa/Cairo',
      now: new Date('2026-12-05T10:00:00Z'),
    })
    expect(built.ok).toBe(true)
    if (!built.ok) return
    for (const l of built.text.split('\r\n')) expect(bytes(l)).toBeLessThanOrEqual(75)
  })
})
