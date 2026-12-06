import { describe, expect, it } from 'vitest'
import {
  interpolate,
  interpolateValues,
  missingPropertyNotice,
  type InterpolationContext,
} from '../src/databases/interpolation'

/** DBS-078: placeholders resolve once, at application, into plain content. */

const context: InterpolationContext = {
  properties: { Amount: '12.50', Course: 'Math', notes: 'none' },
  // 2026-10-31 23:30 UTC is 2026-11-01 01:30 in Cairo.
  now: Date.parse('2026-10-31T23:30:00Z'),
  timeZone: 'Africa/Cairo',
  locale: 'en',
  me: 'Ahmed',
  parent: { Term: 'Autumn' },
}

describe('DBS-078 interpolation', () => {
  it('resolves a property placeholder', () => {
    expect(interpolate('Amount due: {Amount}', context).text).toBe('Amount due: 12.50')
  })

  it('resolves {today} and {now} in the applying user time zone', () => {
    expect(interpolate('{today}', context).text).toBe('2026-11-01')
    expect(interpolate('{now}', context).text).toContain('2026')
    expect(interpolate('{now}', { ...context, locale: 'ar' }).text).not.toBe(
      interpolate('{now}', context).text,
    )
  })

  it('resolves {me} to the applying user display name', () => {
    expect(interpolate('Prepared by {me}', context).text).toBe('Prepared by Ahmed')
  })

  it('resolves a parent property from a relation context', () => {
    expect(interpolate('{parent.Term} term', context).text).toBe('Autumn term')
    expect(interpolate('{parent.Term}', { ...context, parent: undefined }).missing).toEqual([
      'Term',
    ])
  })

  it('leaves an unknown placeholder exactly as typed', () => {
    const result = interpolate('Use {braces} freely', context)
    expect(result.text).toBe('Use {braces} freely')
    expect(result.missing).toEqual(['braces'])
  })

  it('keeps a missing property placeholder as typed and flags it once', () => {
    const result = interpolate('{Gone} and {Gone} again', context)
    expect(result.text).toBe('{Gone} and {Gone} again')
    expect(result.missing).toEqual(['Gone'])
  })

  it('matches a property name case-insensitively', () => {
    expect(interpolate('{amount}', context).text).toBe('12.50')
  })

  it('interpolates a whole value map and leaves non-text values alone', () => {
    const result = interpolateValues({ a: '{Amount}', b: 7, c: '{me}', d: null }, context)
    expect(result.values).toEqual({ a: '12.50', b: 7, c: 'Ahmed', d: null })
    expect(result.missing).toEqual([])
  })

  it('builds the one-time notice naming the missing property', () => {
    expect(missingPropertyNotice([], { one: 'x {name}', many: 'x {names}' })).toBeNull()
    expect(
      missingPropertyNotice(['Due'], { one: 'No property named {name}', many: 'Missing {names}' }),
    ).toBe('No property named Due')
    expect(
      missingPropertyNotice(['Due', 'Term'], {
        one: 'No property named {name}',
        many: 'Missing {names}',
      }),
    ).toBe('Missing Due, Term')
  })

  it('runs once: an interpolated value is not re-interpolated', () => {
    const once = interpolateValues(
      { a: '{notes}' },
      { ...context, properties: { notes: '{Amount}' } },
    )
    expect(once.values.a).toBe('{Amount}')
  })
})
